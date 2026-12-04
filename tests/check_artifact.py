"""Fail-closed check of the run-scoped Pages artifact metadata before download."""
import json
import os
import random
import re
import subprocess
import sys
import time
import unittest
from unittest.mock import Mock, patch


class Rejected(RuntimeError):
    pass


class Transient(RuntimeError):
    pass


TRANSIENT = re.compile(r'HTTP (?:408|429|500|502|503|504)\b|rate limit|temporarily unavailable|temporary failure|connection (?:reset|refused|timed out)|i/o timeout|TLS handshake timeout|no such host|network is unreachable|unexpected EOF', re.I)
DIGEST = re.compile(r'sha256:[0-9a-f]{64}')


def fetch(repo, run_id):
    if not re.fullmatch(r'[\w.-]+/[\w.-]+', repo) or not re.fullmatch(r'[1-9][0-9]*', run_id):
        raise Rejected('Invalid repository or run identifier')
    try:
        result = subprocess.run(['gh', 'api', f'repos/{repo}/actions/runs/{run_id}/artifacts?name=github-pages&per_page=100'], capture_output=True, text=True, timeout=15, check=False)
    except subprocess.TimeoutExpired:
        raise Transient('Artifact metadata lookup timed out') from None
    if result.returncode:
        # Never include raw CLI stderr, which may contain sensitive URLs.
        if TRANSIENT.search(result.stderr):
            raise Transient('Transient artifact metadata API failure')
        raise Rejected('Artifact metadata API failed permanently or was unclassified')
    try:
        return json.loads(result.stdout)
    except (ValueError, TypeError):
        raise Rejected('Malformed artifact API JSON') from None


def select(payload, run_id):
    if not isinstance(payload, dict) or type(payload.get('total_count')) is not int or not isinstance(payload.get('artifacts'), list):
        raise Rejected('Malformed artifact listing')
    artifacts = payload['artifacts']
    if payload['total_count'] != len(artifacts):
        raise Rejected('Incomplete or inconsistent artifact listing')
    if not artifacts:
        raise Transient('Pages artifact not yet visible')
    if len(artifacts) != 1:
        raise Rejected('Ambiguous Pages artifact listing')
    artifact = artifacts[0]
    if not isinstance(artifact, dict) or artifact.get('name') != 'github-pages':
        raise Rejected('Unexpected artifact name')
    if artifact.get('expired') is not False:
        raise Rejected('Artifact expired or missing expiry status')
    if type(artifact.get('id')) is not int or artifact['id'] <= 0 or type(artifact.get('size_in_bytes')) is not int or artifact['size_in_bytes'] <= 0:
        raise Rejected('Invalid artifact identity or size')
    if 'workflow_run' in artifact and artifact['workflow_run'] is not None:
        associated = artifact['workflow_run']
        if not isinstance(associated, dict) or associated.get('id') != int(run_id):
            raise Rejected('Artifact is associated with a different run')
    digest = artifact.get('digest')
    if digest is None or digest == '':
        raise Transient('Artifact digest not yet visible')
    if not isinstance(digest, str) or not DIGEST.fullmatch(digest):
        raise Rejected('Invalid artifact SHA-256 digest')
    return artifact


def qualify(lookup, run_id, sleep=time.sleep, jitter=random.random):
    for attempt in range(8):
        try:
            return select(lookup(), run_id)
        except Transient as exc:
            if attempt == 7:
                raise Rejected(f'Artifact metadata exhausted eight attempts: {exc}') from None
            print(f'{exc}; retry {attempt + 1}/7', file=sys.stderr)
            sleep(min(3, 2 ** attempt) + jitter())
    raise Rejected('Unreachable artifact qualification state')


class ArtifactTests(unittest.TestCase):
    def setUp(self):
        self.artifact = {'id': 123, 'name': 'github-pages', 'expired': False, 'size_in_bytes': 1024, 'digest': 'sha256:' + 'a' * 64, 'workflow_run': {'id': 42}}
        self.sleep = Mock()

    def listing(self, *items):
        return {'total_count': len(items), 'artifacts': list(items)}

    def guard(self, lookup):
        return qualify(lookup, '42', self.sleep, lambda: .25)

    def reject(self, payload):
        lookup = Mock(return_value=payload)
        with self.assertRaises(Rejected):
            self.guard(lookup)
        lookup.assert_called_once_with()
        self.sleep.assert_not_called()

    def test_valid(self):
        self.assertEqual(self.guard(Mock(return_value=self.listing(self.artifact))), self.artifact)

    def test_propagation(self):
        lookup = Mock(side_effect=[self.listing(), self.listing(dict(self.artifact, digest=None)), self.listing(self.artifact)])
        self.assertEqual(self.guard(lookup), self.artifact)
        self.assertEqual(lookup.call_count, 3)
        self.assertEqual([x.args[0] for x in self.sleep.call_args_list], [1.25, 2.25])

    def test_exhaustion(self):
        lookup = Mock(return_value=self.listing())
        with self.assertRaisesRegex(Rejected, 'eight attempts'):
            self.guard(lookup)
        self.assertEqual(lookup.call_count, 8)
        self.assertEqual([x.args[0] for x in self.sleep.call_args_list], [1.25, 2.25] + [3.25] * 5)

    def test_duplicate(self):
        self.reject(self.listing(self.artifact, dict(self.artifact, expired=True)))

    def test_expired(self):
        self.reject(self.listing(dict(self.artifact, expired=True)))

    def test_digest(self):
        self.reject(self.listing(dict(self.artifact, digest='sha256:bad')))

    def test_wrong_run(self):
        self.reject(self.listing(dict(self.artifact, workflow_run={'id': 43})))

    def test_bad_size(self):
        self.reject(self.listing(dict(self.artifact, size_in_bytes=0)))

    def test_wrong_name(self):
        self.reject(self.listing(dict(self.artifact, name='other')))

    def test_inconsistent_count(self):
        self.reject({'total_count': 2, 'artifacts': [self.artifact]})

    def test_malformed_listing(self):
        self.reject({'artifacts': None})

    def test_cli_success(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 0, json.dumps(self.listing(self.artifact)), '')) as run:
            self.assertEqual(fetch('owner/repo', '42'), self.listing(self.artifact))
            self.assertEqual(run.call_args.kwargs['timeout'], 15)

    def test_cli_transient(self):
        for error in ['HTTP 503', 'HTTP 403: API rate limit exceeded', 'no such host']:
            with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 1, '', error)):
                with self.assertRaises(Transient):
                    fetch('owner/repo', '42')

    def test_cli_permanent(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 1, '', 'HTTP 403: Resource not accessible')):
            with self.assertRaises(Rejected):
                fetch('owner/repo', '42')

    def test_cli_timeout(self):
        with patch('subprocess.run', side_effect=subprocess.TimeoutExpired('gh', 15)):
            with self.assertRaises(Transient):
                fetch('owner/repo', '42')

    def test_cli_malformed(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 0, '<html>', '')):
            with self.assertRaises(Rejected):
                fetch('owner/repo', '42')

    def test_transient_then_permanent(self):
        lookup = Mock(side_effect=[Transient('timeout'), Rejected('permission')])
        with self.assertRaisesRegex(Rejected, 'permission'):
            self.guard(lookup)
        self.assertEqual(lookup.call_count, 2)
        self.sleep.assert_called_once_with(1.25)


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        try:
            repo, run_id = os.environ['GITHUB_REPOSITORY'], os.environ['GITHUB_RUN_ID']
            artifact = qualify(lambda: fetch(repo, run_id), run_id)
        except (Rejected, KeyError, OSError) as exc:
            raise SystemExit(f'Artifact qualification rejected: {exc}') from None
        print(f"Pages artifact {artifact['id']} verified: {artifact['size_in_bytes']} bytes, {artifact['digest']}")
    else:
        raise SystemExit('Usage: check_artifact.py [--self-test]')
