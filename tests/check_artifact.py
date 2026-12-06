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
ARTIFACT_NAME = re.compile(r'github-pages(?:-[1-9][0-9]*-[1-9][0-9]*)?')
DIGEST = re.compile(r'sha256:[0-9a-f]{64}')


def fetch(repo, run_id, artifact_id=None, *, name="github-pages"):
    if not re.fullmatch(r'[\w.-]+/[\w.-]+', repo) or not re.fullmatch(r'[1-9][0-9]*', run_id):
        raise Rejected('Invalid repository or run identifier')
    if artifact_id is not None and not re.fullmatch(r'[1-9][0-9]*', artifact_id):
        raise Rejected('Invalid uploaded artifact identifier')
    if not ARTIFACT_NAME.fullmatch(name):
        raise Rejected('Invalid Pages artifact name')
    endpoint = f'repos/{repo}/actions/artifacts/{artifact_id}' if artifact_id else f'repos/{repo}/actions/runs/{run_id}/artifacts?name={name}&per_page=100'
    try:
        result = subprocess.run(['gh', 'api', endpoint], capture_output=True, text=True, timeout=15, check=False)
    except subprocess.TimeoutExpired:
        raise Transient('Artifact metadata lookup timed out') from None
    if result.returncode:
        # Never include raw CLI stderr, which may contain sensitive URLs.
        if TRANSIENT.search(result.stderr) or (artifact_id and re.search(r'HTTP 404\b', result.stderr)):
            raise Transient('Transient artifact metadata API failure')
        raise Rejected('Artifact metadata API failed permanently or was unclassified')
    try:
        payload = json.loads(result.stdout)
        return {'total_count': 1, 'artifacts': [payload]} if artifact_id else payload
    except (ValueError, TypeError):
        raise Rejected('Malformed artifact API JSON') from None


def select(payload, run_id, artifact_id=None, *, name="github-pages"):
    if not isinstance(payload, dict) or type(payload.get('total_count')) is not int or not isinstance(payload.get('artifacts'), list):
        raise Rejected('Malformed artifact listing')
    artifacts = payload['artifacts']
    if payload['total_count'] != len(artifacts):
        if not artifact_id and payload['total_count'] >= 0 and len(artifacts) <= 1 and payload['total_count'] <= 100:
            raise Transient('Artifact listing is not yet consistent')
        raise Rejected('Incomplete or inconsistent artifact listing')
    if not artifacts:
        raise Transient('Pages artifact not yet visible')
    if len(artifacts) != 1:
        raise Rejected('Ambiguous Pages artifact listing')
    artifact = artifacts[0]
    if not isinstance(artifact, dict) or artifact.get('name') != name:
        raise Rejected('Unexpected artifact name')
    if artifact.get('expired') is not False:
        raise Rejected('Artifact expired or missing expiry status')
    if type(artifact.get('id')) is not int or artifact['id'] <= 0 or type(artifact.get('size_in_bytes')) is not int or artifact['size_in_bytes'] <= 0:
        raise Rejected('Invalid artifact identity or size')
    if artifact_id and artifact['id'] != int(artifact_id):
        raise Rejected('Artifact differs from upload action output')
    if artifact_id and artifact.get('workflow_run') is None:
        raise Transient('Artifact run association not yet visible')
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


def qualify(lookup, run_id, sleep=time.sleep, jitter=random.random, *, artifact_id=None, name="github-pages"):
    for attempt in range(8):
        try:
            return select(lookup(), run_id, artifact_id, name=name)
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
        lookup = Mock(side_effect=[{'total_count': 2, 'artifacts': [self.artifact]}, self.listing(self.artifact)])
        self.assertEqual(self.guard(lookup), self.artifact)
        self.sleep.assert_called_once_with(1.25)

    def test_upload_identity(self):
        self.assertEqual(qualify(lambda: self.listing(self.artifact), '42', self.sleep, artifact_id='123'), self.artifact)
        with self.assertRaisesRegex(Rejected, 'differs from upload'):
            qualify(lambda: self.listing(self.artifact), '42', self.sleep, artifact_id='124')
        self.sleep.assert_not_called()

    def test_upload_run_binding(self):
        lookup = Mock(side_effect=[self.listing(dict(self.artifact, workflow_run=None)), self.listing(self.artifact)])
        self.assertEqual(qualify(lookup, '42', self.sleep, artifact_id='123'), self.artifact)
        with self.assertRaisesRegex(Rejected, 'different run'):
            qualify(lambda: self.listing(dict(self.artifact, workflow_run={'id': 43})), '42', self.sleep, artifact_id='123')

    def test_direct_metadata_endpoint(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 0, json.dumps(self.artifact), '')) as run:
            self.assertEqual(fetch('owner/repo', '42', '123'), self.listing(self.artifact))
            self.assertEqual(run.call_args.args[0], ['gh', 'api', 'repos/owner/repo/actions/artifacts/123'])
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 1, '', 'HTTP 404: Not Found')):
            with self.assertRaises(Transient):
                fetch('owner/repo', '42', '123')

    def test_attempt_name_index_converges_to_uploaded_id(self):
        name = 'github-pages-42-2'
        new = dict(self.artifact, name=name)
        lookup = Mock(side_effect=[self.listing(), self.listing(new)])
        self.assertEqual(qualify(lookup, '42', self.sleep, artifact_id='123', name=name), new)
        self.sleep.assert_called_once()
        with self.assertRaisesRegex(Rejected, 'differs from upload'):
            qualify(lambda: self.listing(new), '42', self.sleep, artifact_id='124', name=name)
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 0, json.dumps(self.listing(new)), '')) as run:
            fetch('owner/repo', '42', name=name)
            self.assertIn(f'?name={name}', run.call_args.args[0][-1])

    def test_listing_inconsistency_exhausts(self):
        with self.assertRaisesRegex(Rejected, 'eight attempts'):
            self.guard(Mock(return_value={'total_count': 2, 'artifacts': [self.artifact]}))
        self.assertEqual(self.sleep.call_count, 7)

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
            artifact_id = os.environ['PAGES_ARTIFACT_ID']
            if not re.fullmatch(r'[1-9][0-9]*', artifact_id):
                raise Rejected('Upload action did not supply a valid artifact ID')
            name = os.environ.get('PAGES_ARTIFACT_NAME', 'github-pages')
            artifact = qualify(lambda: fetch(repo, run_id, artifact_id, name=name), run_id, artifact_id=artifact_id, name=name)
            # Deploy Pages discovers artifacts by name. ID metadata can appear before that index.
            if name != 'github-pages':
                qualify(lambda: fetch(repo, run_id, name=name), run_id, artifact_id=artifact_id, name=name)
        except (Rejected, KeyError, OSError) as exc:
            raise SystemExit(f'Artifact qualification rejected: {exc}') from None
        print(f"Pages artifact {artifact['id']} verified: {artifact['size_in_bytes']} bytes, {artifact['digest']}")
    else:
        raise SystemExit('Usage: check_artifact.py [--self-test]')
