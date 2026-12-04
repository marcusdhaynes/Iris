"""Fail-closed publication guard. No deployment or repository mutation occurs here."""
import os
import random
import re
import subprocess
import sys
import time
import unittest
from unittest.mock import Mock, patch

SHA = re.compile(r'[0-9a-f]{40}')
TRANSIENT = re.compile(r'HTTP (?:408|429|500|502|503|504)\b|rate limit|temporarily unavailable|temporary failure|connection (?:reset|refused|timed out)|i/o timeout|TLS handshake timeout|no such host|network is unreachable|unexpected EOF', re.I)


class Rejected(RuntimeError):
    pass


class Transient(RuntimeError):
    pass


def fetch_head(repo):
    try:
        result = subprocess.run(['gh', 'api', f'repos/{repo}/git/ref/heads/main', '--jq', '.object.sha'], capture_output=True, text=True, timeout=15, check=False)
    except subprocess.TimeoutExpired as exc:
        raise Transient('GitHub head lookup timed out') from exc
    if result.returncode:
        # Never print raw CLI stderr: it might contain credentials or sensitive URLs.
        if TRANSIENT.search(result.stderr):
            raise Transient('Transient GitHub head lookup failure')
        raise Rejected('GitHub head lookup failed permanently or was unclassified')
    head = result.stdout.strip()
    if not SHA.fullmatch(head):
        raise Rejected('GitHub returned an invalid head SHA')
    return head


def qualify(ref, sha, lookup, sleep=time.sleep, jitter=random.random):
    if ref != 'refs/heads/main' or not SHA.fullmatch(sha):
        raise Rejected('Only a valid main revision may publish')
    for attempt in range(3):
        try:
            head = lookup()
        except Transient:
            if attempt == 2:
                raise Rejected('GitHub head lookup exhausted three attempts') from None
            print(f'Transient head lookup failure; retry {attempt + 1}/2', file=sys.stderr)
            sleep(2 ** attempt + jitter())
            continue
        if not isinstance(head, str) or not SHA.fullmatch(head):
            raise Rejected('Invalid current main SHA')
        if head != sha:
            raise Rejected('Qualified revision is no longer the current main revision')
        return head
    raise Rejected('Unreachable qualification state')


class PublicationTests(unittest.TestCase):
    def setUp(self):
        self.sha = 'a' * 40
        self.other = 'b' * 40
        self.sleep = Mock()

    def run_guard(self, lookup, ref='refs/heads/main', sha=None):
        return qualify(ref, self.sha if sha is None else sha, lookup, self.sleep, lambda: 0.25)

    def test_current(self):
        lookup = Mock(return_value=self.sha)
        self.assertEqual(self.run_guard(lookup), self.sha)
        lookup.assert_called_once_with()
        self.sleep.assert_not_called()

    def test_stale(self):
        lookup = Mock(return_value=self.other)
        with self.assertRaises(Rejected):
            self.run_guard(lookup)
        lookup.assert_called_once_with()
        self.sleep.assert_not_called()

    def test_wrong_ref(self):
        lookup = Mock()
        with self.assertRaises(Rejected):
            self.run_guard(lookup, ref='refs/heads/feature')
        lookup.assert_not_called()

    def test_invalid_revision(self):
        lookup = Mock()
        with self.assertRaises(Rejected):
            self.run_guard(lookup, sha='bad')
        lookup.assert_not_called()

    def test_malformed_head(self):
        lookup = Mock(return_value='bad')
        with self.assertRaises(Rejected):
            self.run_guard(lookup)
        lookup.assert_called_once_with()

    def test_transient_then_success(self):
        lookup = Mock(side_effect=[Transient(), Transient(), self.sha])
        self.assertEqual(self.run_guard(lookup), self.sha)
        self.assertEqual(lookup.call_count, 3)
        self.assertEqual([c.args[0] for c in self.sleep.call_args_list], [1.25, 2.25])

    def test_exhaustion(self):
        lookup = Mock(side_effect=Transient())
        with self.assertRaises(Rejected):
            self.run_guard(lookup)
        self.assertEqual(lookup.call_count, 3)
        self.assertEqual(self.sleep.call_count, 2)

    def test_permission_error_not_retried(self):
        lookup = Mock(side_effect=Rejected('permission denied'))
        with self.assertRaises(Rejected):
            self.run_guard(lookup)
        lookup.assert_called_once_with()
        self.sleep.assert_not_called()

    def test_head_changes_during_retry(self):
        lookup = Mock(side_effect=[Transient(), self.other])
        with self.assertRaises(Rejected):
            self.run_guard(lookup)
        self.assertEqual(lookup.call_count, 2)


    def test_cli_success(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 0, self.sha + '\n', '')) as run:
            self.assertEqual(fetch_head('owner/repo'), self.sha)
            self.assertEqual(run.call_args.kwargs['timeout'], 15)

    def test_cli_rate_limit(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 1, '', 'HTTP 403: API rate limit exceeded')):
            with self.assertRaises(Transient):
                fetch_head('owner/repo')

    def test_cli_permission_denied(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 1, '', 'HTTP 403: Resource not accessible')):
            with self.assertRaises(Rejected):
                fetch_head('owner/repo')

    def test_cli_timeout(self):
        with patch('subprocess.run', side_effect=subprocess.TimeoutExpired('gh', 15)):
            with self.assertRaises(Transient):
                fetch_head('owner/repo')

    def test_cli_malformed_head(self):
        with patch('subprocess.run', return_value=subprocess.CompletedProcess([], 0, 'invalid', '')):
            with self.assertRaises(Rejected):
                fetch_head('owner/repo')


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        try:
            head = qualify(os.environ['GITHUB_REF'], os.environ['GITHUB_SHA'], lambda: fetch_head(os.environ['GITHUB_REPOSITORY']))
        except (Rejected, KeyError, OSError) as exc:
            raise SystemExit(f'Publication rejected: {exc}') from None
        print(f'Publication guard verified current main revision {head}')
    else:
        raise SystemExit('Usage: check_publication.py [--self-test]')
