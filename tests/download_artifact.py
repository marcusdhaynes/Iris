"""Bounded Pages download; never retry a deterministic archive failure."""
import hashlib
import os
from pathlib import Path
import random
import subprocess
import sys
import tempfile
import time
import unittest
from unittest.mock import Mock, patch

from check_artifact import Rejected, Transient, TRANSIENT
from verify_pages import tracked_files, verify


def download(repo, run_id, directory):
    try:
        result = subprocess.run(['gh', 'run', 'download', run_id, '--repo', repo, '--name', 'github-pages', '--dir', str(directory)], capture_output=True, text=True, timeout=35, check=False)
    except subprocess.TimeoutExpired:
        raise Transient('Artifact download timed out') from None
    if result.returncode:
        if TRANSIENT.search(result.stderr):
            raise Transient('Transient artifact download failure')
        raise Rejected('Artifact download failed permanently or was unclassified')
    archive = directory / 'artifact.tar'
    if not archive.is_file() or archive.is_symlink():
        raise Rejected('Downloaded artifact.tar is missing or not a regular file')
    return archive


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

    def test_cli_success(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp)
            (path / 'artifact.tar').write_bytes(b'fixture')
            with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 0, '', '')) as run:
                self.assertEqual(download('owner/repo', '42', path), path / 'artifact.tar')
                self.assertEqual(run.call_args.kwargs['timeout'], 35)

    def test_cli_missing_archive(self):
        with tempfile.TemporaryDirectory() as temp, patch('subprocess.run', return_value=subprocess.CompletedProcess([], 0, '', '')):
            with self.assertRaises(Rejected):
                download('owner/repo', '42', Path(temp))

    def test_cli_transient(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 1, '', 'HTTP 503')):
            with self.assertRaises(Transient):
                download('owner/repo', '42', Path('.'))

    def test_cli_permanent(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 1, '', 'HTTP 403: Resource not accessible')):
            with self.assertRaises(Rejected):
                download('owner/repo', '42', Path('.'))

    def test_cli_timeout(self):
        with patch('subprocess.run', side_effect=subprocess.TimeoutExpired('gh', 35)):
            with self.assertRaises(Transient):
                download('owner/repo', '42', Path('.'))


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
