"""Verify qualified public bytes; retry bounded propagation and transient failures."""
import concurrent.futures
import hashlib
import os
import pathlib
import random
import re
import ssl
import subprocess
import sys
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
from unittest.mock import Mock, patch

TRANSIENT_HTTP = {404, 408, 429, 500, 502, 503, 504}


def targets_for(files, sha):
    if 'index.html' not in files:
        raise ValueError('Missing published index.html')
    targets = {urllib.parse.quote(name, safe='/'): body for name, body in files.items()}
    targets[''] = files['index.html']
    targets['?build=' + sha] = files['index.html']
    versioned = re.compile(r'(?<![\w./-])(?:\./)?([\w./-]+\?v=[\w.-]+)')
    for name, body in files.items():
        if pathlib.Path(name).suffix in {'.html', '.css', '.js', '.mjs'}:
            for match in versioned.findall(body.decode('utf-8')):
                asset = match.split('?', 1)[0]
                if asset in files:
                    targets[match] = files[asset]
    return targets


def verify(base, item, *, opener=urllib.request.urlopen, sleep=time.sleep, jitter=random.random):
    url, expected = item
    digest = hashlib.sha256(expected).hexdigest()
    failure = ''
    for attempt in range(4):
        try:
            request = urllib.request.Request(base + url, headers={'Cache-Control': 'no-cache', 'Accept-Encoding': 'identity'})
            with opener(request, timeout=10) as response:
                actual = response.read()
            if actual == expected:
                return url or '/', digest
            failure = 'byte mismatch: ' + hashlib.sha256(actual).hexdigest()
        except urllib.error.HTTPError as exc:
            failure = str(exc)
            if exc.code not in TRANSIENT_HTTP:
                break
        except urllib.error.URLError as exc:
            failure = str(exc)
            if isinstance(exc.reason, (ssl.SSLCertVerificationError, ssl.CertificateError)):
                break
        except ssl.SSLCertVerificationError as exc:
            failure = str(exc)
            break
        except (OSError, TimeoutError) as exc:
            failure = str(exc)
        if attempt < 3:
            sleep(2 ** attempt + jitter())
    raise RuntimeError(f'{url or "/"}: {failure}; expected sha256 {digest}')


def main():
    root = pathlib.Path('web')
    base = os.environ['PAGE_URL'].rstrip('/') + '/'
    sha = os.environ['GITHUB_SHA']
    tracked = subprocess.check_output(['git', 'ls-files', '-z', '--', 'web']).decode().split('\0')
    files = {}
    for name in filter(None, tracked):
        path = pathlib.Path(name)
        rel = path.relative_to(root)
        if any(part.startswith('.') for part in rel.parts):
            continue
        if not path.is_file() or path.is_symlink():
            raise SystemExit(f'Unexpected non-regular publication input: {path}')
        files[rel.as_posix()] = path.read_bytes()
    targets = targets_for(files, sha)
    failures = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futures = [pool.submit(verify, base, item) for item in targets.items()]
        for future in concurrent.futures.as_completed(futures):
            try:
                url, digest = future.result()
                print(f'Verified {url}: sha256 {digest}', flush=True)
            except Exception as exc:
                failures.append(str(exc))
    if failures:
        raise SystemExit('Publication verification failed:\n' + '\n'.join(failures))
    print(f'Verified {len(files)} published files and {len(targets)} URLs at {base} for {sha}')


class VerificationTests(unittest.TestCase):
    def check(self, sequence, success, calls, waits, message=None):
        opener = Mock(side_effect=sequence)
        sleep = Mock()
        args = ('https://example.invalid/', ('index.html', b'expected'))
        options = dict(opener=opener, sleep=sleep, jitter=lambda: 0.25)
        if success:
            self.assertEqual(verify(*args, **options), ('index.html', hashlib.sha256(b'expected').hexdigest()))
        else:
            with self.assertRaisesRegex(RuntimeError, message or 'expected sha256'):
                verify(*args, **options)
        self.assertEqual(opener.call_count, calls)
        self.assertEqual([call.args[0] for call in sleep.call_args_list], waits)
        for call in opener.call_args_list:
            self.assertEqual(call.kwargs['timeout'], 10)
            self.assertEqual(call.args[0].get_header('Cache-control'), 'no-cache')

    @staticmethod
    def response(body=b'expected'):
        response = Mock()
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        response.read.return_value = body
        return response

    @staticmethod
    def http(code):
        return urllib.error.HTTPError('https://example.invalid/', code, 'fixture', {}, None)

    def test_success(self):
        self.check([self.response()], True, 1, [])

    def test_propagation(self):
        self.check([self.http(404), self.response(b'old'), self.response()], True, 3, [1.25, 2.25])

    def test_rate_limit_and_service(self):
        self.check([self.http(429), self.http(503), self.response()], True, 3, [1.25, 2.25])

    def test_network_timeout(self):
        self.check([TimeoutError('network'), urllib.error.URLError('DNS'), self.response()], True, 3, [1.25, 2.25])

    def test_permanent_http(self):
        self.check([self.http(403)], False, 1, [], '403')

    def test_certificate_failure(self):
        self.check([urllib.error.URLError(ssl.SSLCertVerificationError('certificate'))], False, 1, [], 'certificate')

    def test_exhaustion(self):
        self.check([self.http(503)] * 4, False, 4, [1.25, 2.25, 4.25], '503')

    def test_stale_bytes_exhaustion(self):
        self.check([self.response(b'old') for _ in range(4)], False, 4, [1.25, 2.25, 4.25], 'byte mismatch')

    def test_targets(self):
        files = {'index.html': b'<script src="app.mjs?v=42"></script>', 'app.mjs': b'// code', 'a b.css': b'x'}
        result = targets_for(files, 'abc')
        self.assertEqual(set(result), {'index.html', 'app.mjs', 'a%20b.css', '', '?build=abc', 'app.mjs?v=42'})
        self.assertEqual(result['app.mjs?v=42'], files['app.mjs'])
        with self.assertRaises(ValueError):
            targets_for({}, 'abc')


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    else:
        main()
