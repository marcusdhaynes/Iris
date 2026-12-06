"""Bounded Pages download; never retry a deterministic archive failure."""
import hashlib
import io
import socket
import ssl
import urllib.error
import urllib.parse
import urllib.request
import zipfile
import os
from pathlib import Path
import random
import re
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

from check_artifact import Rejected, Transient, fetch, qualify as qualify_metadata
from verify_pages import tracked_files, verify


MAX_ARCHIVE = 100 * 1024 * 1024
MAX_TAR = 200 * 1024 * 1024


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def signed_url(value):
    try:
        u = urllib.parse.urlsplit(value)
        valid = u.scheme == 'https' and bool(u.hostname) and u.port in (None, 443) and u.username is None and u.password is None
    except (ValueError, TypeError):
        valid = False
    if not valid:
        raise Rejected('Invalid artifact storage redirect')
    return value


def fetch_zip(repo, artifact, token):
    # Download by the verified immutable artifact ID, not by workflow status or name.
    # Never forward the GitHub token to the signed storage URL.
    opener = urllib.request.build_opener(NoRedirect())
    url = f"https://api.github.com/repos/{repo}/actions/artifacts/{artifact['id']}/zip"
    storage = False
    headers = {'User-Agent': 'Iris-CI-artifact-verifier', 'Accept': 'application/vnd.github+json',
               'X-GitHub-Api-Version': '2022-11-28', 'Authorization': 'Bearer ' + token}
    for _ in range(5):
        try:
            request = urllib.request.Request(url, headers=headers)
            with opener.open(request, timeout=20) as response:
                if response.status != 200:
                    raise Rejected(f'Unexpected artifact response HTTP {response.status}')
                expected_size = artifact['size_in_bytes']
                if expected_size > MAX_ARCHIVE:
                    raise Rejected('Artifact exceeds download budget')
                data = response.read(expected_size + 1)
                if len(data) != expected_size:
                    raise Rejected('Downloaded artifact ZIP size mismatch')
                return data
        except urllib.error.HTTPError as exc:
            code = exc.code
            if code in (301, 302, 303, 307, 308):
                url = signed_url(exc.headers.get('Location', ''))
                storage = True
                headers = {'User-Agent': 'Iris-CI-artifact-verifier', 'Accept': 'application/octet-stream'}
                exc.close()
                continue
            exc.close()
            if code in (408, 429, 500, 502, 503, 504) or code == 404 or (storage and code == 403):
                raise Transient(f'Artifact {"storage" if storage else "API"} HTTP {code}') from None
            raise Rejected(f'Artifact {"storage" if storage else "API"} HTTP {code}') from None
        except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError, ssl.SSLError):
            raise Transient('Artifact network or TLS request failed') from None
    raise Rejected('Artifact redirect limit exceeded')


def unpack_verified(data, artifact, directory):
    if len(data) != artifact['size_in_bytes'] or len(data) > MAX_ARCHIVE:
        raise Rejected('Downloaded artifact ZIP size mismatch')
    if 'sha256:' + hashlib.sha256(data).hexdigest() != artifact['digest']:
        raise Rejected('Downloaded artifact ZIP digest mismatch')
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as bundle:
            members = bundle.infolist()
            if len(members) != 1 or members[0].filename != 'artifact.tar' or members[0].is_dir():
                raise Rejected('Unexpected Pages ZIP entries')
            member = members[0]
            if member.file_size <= 0 or member.file_size > MAX_TAR or ((member.external_attr >> 16) & 0o170000) not in (0, 0o100000):
                raise Rejected('Invalid Pages tar entry')
            archive = directory / 'artifact.tar'
            with bundle.open(member) as source, archive.open('xb') as target:
                total = 0
                while chunk := source.read(65536):
                    total += len(chunk)
                    if total > member.file_size or total > MAX_TAR:
                        raise Rejected('Pages tar exceeds declared size')
                    target.write(chunk)
            if total != member.file_size:
                raise Rejected('Pages tar size mismatch')
    except (zipfile.BadZipFile, RuntimeError, NotImplementedError) as exc:
        if isinstance(exc, Rejected):
            raise
        raise Rejected('Invalid downloaded Pages ZIP') from None
    return archive


def download(repo, run_id, directory):
    token = os.environ.get('GH_TOKEN') or os.environ.get('GITHUB_TOKEN')
    if not token:
        raise Rejected('Missing artifact API authorization')
    artifact_id = os.environ.get('PAGES_ARTIFACT_ID', '')
    if not re.fullmatch(r'[1-9][0-9]*', artifact_id):
        raise Rejected('Upload action did not supply a valid artifact ID')
    name = os.environ.get('PAGES_ARTIFACT_NAME', 'github-pages')
    artifact = qualify_metadata(lambda: fetch(repo, run_id, artifact_id, name=name), run_id, artifact_id=artifact_id, name=name)
    return unpack_verified(fetch_zip(repo, artifact, token), artifact, directory)


def qualify(repo, run_id, expected, *, retrieve=download, validate=verify, sleep=time.sleep, jitter=random.random):
    for attempt in range(3):
        with tempfile.TemporaryDirectory(prefix='iris-pages-download-') as temp:
            try:
                archive = retrieve(repo, run_id, Path(temp))
            except Transient as exc:
                if attempt == 2:
                    raise Rejected('Artifact download exhausted three attempts') from None
                print(f'{exc}; retry {attempt + 1}/2', file=sys.stderr)
            else:
                # Verification is deliberately outside the retry classification.
                validate(archive, expected)
                return hashlib.sha256(archive.read_bytes()).hexdigest()
        sleep(2 ** attempt + jitter())
    raise Rejected('Unreachable download qualification state')


class DownloadTests(unittest.TestCase):
    def setUp(self):
        self.sleep = Mock()
        self.validate = Mock()
        self.expected = {'index.html': b'expected'}
        self.paths = []

    def good(self, repo, run_id, directory):
        self.paths.append(directory)
        archive = directory / 'artifact.tar'
        archive.write_bytes(b'fixture')
        return archive

    def run_guard(self, retrieve):
        return qualify('owner/repo', '42', self.expected, retrieve=retrieve, validate=self.validate, sleep=self.sleep, jitter=lambda: .25)

    def test_success(self):
        self.assertEqual(self.run_guard(self.good), hashlib.sha256(b'fixture').hexdigest())
        self.validate.assert_called_once()
        self.sleep.assert_not_called()
        self.assertFalse(self.paths[0].exists())

    def test_transient_recovery_isolated(self):
        def retrieve(repo, run_id, directory):
            if not self.paths:
                self.paths.append(directory)
                (directory / 'partial').write_bytes(b'partial')
                raise Transient('timeout')
            self.assertFalse(self.paths[0].exists())
            self.assertFalse((directory / 'partial').exists())
            return self.good(repo, run_id, directory)
        self.run_guard(retrieve)
        self.assertEqual(len(set(self.paths)), 2)
        self.sleep.assert_called_once_with(1.25)
        self.validate.assert_called_once()

    def test_exhaustion(self):
        retrieve = Mock(side_effect=Transient('network'))
        with self.assertRaisesRegex(Rejected, 'three attempts'):
            self.run_guard(retrieve)
        self.assertEqual(retrieve.call_count, 3)
        self.assertEqual([x.args[0] for x in self.sleep.call_args_list], [1.25, 2.25])
        self.validate.assert_not_called()

    def test_permanent(self):
        retrieve = Mock(side_effect=Rejected('permission'))
        with self.assertRaises(Rejected):
            self.run_guard(retrieve)
        retrieve.assert_called_once()
        self.sleep.assert_not_called()

    def test_corruption_not_retried(self):
        self.validate.side_effect = ValueError('Content mismatch')
        with self.assertRaisesRegex(ValueError, 'Content mismatch'):
            self.run_guard(self.good)
        self.assertEqual(len(self.paths), 1)
        self.sleep.assert_not_called()
        self.assertFalse(self.paths[0].exists())

    def zip_fixture(self, name='artifact.tar', data=b'fixture'):
        output = io.BytesIO()
        with zipfile.ZipFile(output, 'w') as bundle:
            bundle.writestr(name, data)
        raw = output.getvalue()
        return raw, {'id': 123, 'size_in_bytes': len(raw), 'digest': 'sha256:' + hashlib.sha256(raw).hexdigest()}

    def test_download_by_verified_id(self):
        raw, artifact = self.zip_fixture()
        with tempfile.TemporaryDirectory() as temp, patch.dict(os.environ, {'GH_TOKEN': 'test-token', 'PAGES_ARTIFACT_ID': '123'}), patch(__name__ + '.qualify_metadata', return_value=artifact), patch(__name__ + '.fetch_zip', return_value=raw) as get:
            archive = download('owner/repo', '42', Path(temp))
            self.assertEqual(archive.read_bytes(), b'fixture')
            get.assert_called_once_with('owner/repo', artifact, 'test-token')

    def test_zip_digest_mismatch(self):
        raw, artifact = self.zip_fixture()
        artifact['digest'] = 'sha256:' + '0' * 64
        with tempfile.TemporaryDirectory() as temp, self.assertRaisesRegex(Rejected, 'digest mismatch'):
            unpack_verified(raw, artifact, Path(temp))

    def test_zip_size_mismatch(self):
        raw, artifact = self.zip_fixture()
        artifact['size_in_bytes'] += 1
        with tempfile.TemporaryDirectory() as temp, self.assertRaisesRegex(Rejected, 'size mismatch'):
            unpack_verified(raw, artifact, Path(temp))

    def test_unexpected_zip_entry(self):
        raw, artifact = self.zip_fixture('../artifact.tar')
        with tempfile.TemporaryDirectory() as temp, self.assertRaisesRegex(Rejected, 'Unexpected'):
            unpack_verified(raw, artifact, Path(temp))

    def test_redirect_validation(self):
        self.assertEqual(signed_url('https://example.com/archive?sig=1'), 'https://example.com/archive?sig=1')
        for url in ['http://example.com/archive', 'https://user:secret@example.com/', 'https://example.com:81/', '']:
            with self.assertRaises(Rejected):
                signed_url(url)

    def test_redirect_does_not_forward_auth(self):
        raw, artifact = self.zip_fixture()
        redirect = urllib.error.HTTPError('https://api.github.com/test', 302, 'Found', {'Location': 'https://storage.example.com/file?sig=secret'}, None)
        response = Mock()
        response.status = 200
        response.read.return_value = raw
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        opener = Mock()
        opener.open.side_effect = [redirect, response]
        with patch('urllib.request.build_opener', return_value=opener):
            self.assertEqual(fetch_zip('owner/repo', artifact, 'token'), raw)
        first, second = [call.args[0] for call in opener.open.call_args_list]
        self.assertEqual(first.get_header('Authorization'), 'Bearer token')
        self.assertIsNone(second.get_header('Authorization'))
        self.assertTrue(first.full_url.endswith('/actions/artifacts/123/zip'))

    def test_api_error_classification(self):
        _, artifact = self.zip_fixture()
        for code, error in [(403, Rejected), (404, Transient), (503, Transient), (410, Rejected)]:
            opener = Mock()
            opener.open.side_effect = urllib.error.HTTPError('https://api.github.com/test', code, 'error', {}, None)
            with patch('urllib.request.build_opener', return_value=opener), self.assertRaises(error):
                fetch_zip('owner/repo', artifact, 'token')


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        try:
            digest = qualify(os.environ['GITHUB_REPOSITORY'], os.environ['GITHUB_RUN_ID'], tracked_files('web'))
        except (Rejected, KeyError, OSError, ValueError) as exc:
            raise SystemExit(f'Artifact download qualification rejected: {exc}') from None
        print(f'Verified downloaded Pages tar SHA-256: {digest}')
    else:
        raise SystemExit('Usage: download_artifact.py [--self-test]')
