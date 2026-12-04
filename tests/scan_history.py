"""Bounded read-only credential signature audit; never print matched bytes."""
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

RULES = {
    'private-key-header': re.compile(rb'-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----'),
    'github-token': re.compile(rb'\b(?:gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{50,})\b'),
    'aws-key-id': re.compile(rb'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b'),
    'supabase-secret': re.compile(rb'\bsb_secret_[A-Za-z0-9_-]{20,}\b'),
    'literal-jwt': re.compile(rb'\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{16,}\b'),
}
MAX_OBJECTS = 100000
MAX_BLOB = 16 * 1024 * 1024
MAX_BYTES = 256 * 1024 * 1024


def git(*args, cwd=None, data=None):
    return subprocess.run(['git', *args], cwd=cwd, input=data, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, check=True, timeout=60).stdout


def signatures(data):
    return sorted(name for name, pattern in RULES.items() if pattern.search(data))


def audit(root):
    if git('rev-parse', '--is-shallow-repository', cwd=root).strip() != b'false':
        raise ValueError('Shallow history is not eligible for audit')
    ids = sorted(set(git('rev-list', '--objects', '--all', '--no-object-names', cwd=root).splitlines()))
    if not ids or len(ids) > MAX_OBJECTS or any(not re.fullmatch(rb'[0-9a-f]{40}', x) for x in ids):
        raise ValueError('Invalid or excessive object inventory')
    listing = git('cat-file', '--batch-check', cwd=root, data=b'\n'.join(ids)+b'\n').splitlines()
    if len(listing) != len(ids):
        raise ValueError('Incomplete object inventory')
    blobs = []
    for expected, row in zip(ids, listing):
        oid, kind, size = row.split()
        if oid != expected:
            raise ValueError('Object identity mismatch')
        if kind == b'blob':
            blobs.append((oid, int(size)))
    total = sum(size for _, size in blobs)
    if total > MAX_BYTES or any(size < 0 or size > MAX_BLOB for _, size in blobs):
        raise ValueError('Audit byte budget exceeded; no partial clearance')
    findings = []
    for offset in range(0, len(blobs), 32):
        batch = blobs[offset:offset+32]
        data = git('cat-file', '--batch', cwd=root, data=b'\n'.join(oid for oid, _ in batch)+b'\n')
        pos = 0
        for oid, size in batch:
            end = data.index(b'\n', pos)
            if data[pos:end] != oid+b' blob '+str(size).encode():
                raise ValueError('Unexpected blob header')
            start = end+1
            if data[start+size:start+size+1] != b'\n':
                raise ValueError('Truncated blob')
            for rule in signatures(data[start:start+size]):
                findings.append((oid.decode(), rule))
            pos = start+size+1
        if pos != len(data):
            raise ValueError('Unexpected trailing batch data')
    return len(blobs), total, findings


class Tests(unittest.TestCase):
    def test_signatures(self):
        samples = [b'-----BEGIN '+b'PRIVATE KEY-----', b'gh'+b'p_'+b'a'*36, b'AK'+b'IA'+b'A'*16, b'sb_'+b'secret_'+b'x'*24, b'eyJ'+b'a'*12+b'.'+b'b'*12+b'.'+b'c'*20]
        for sample, rule in zip(samples, RULES):
            self.assertEqual(signatures(sample), [rule])

    def test_public_and_placeholders(self):
        self.assertEqual(signatures(b'sb_publishable_'+b'x'*30+b' ghp_example -----BEGIN PUBLIC KEY-----'), [])

    def test_deleted_history_and_deduplication(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            git('init', '-q', cwd=root)
            git('config', 'user.name', 'Audit fixture', cwd=root)
            git('config', 'user.email', 'audit@example.invalid', cwd=root)
            secret = root/'fixture.txt'
            secret.write_bytes(b'gh'+b'p_'+b'a'*36)
            (root/'copy.txt').write_bytes(secret.read_bytes())
            git('add', '.', cwd=root)
            git('commit', '-qm', 'fixture', cwd=root)
            secret.unlink()
            (root/'copy.txt').unlink()
            (root/'safe.txt').write_text('safe')
            git('add', '-A', cwd=root)
            git('commit', '-qm', 'remove fixture', cwd=root)
            count, size, findings = audit(root)
            self.assertEqual(count, 2)
            self.assertEqual(len(findings), 1)
            self.assertEqual(findings[0][1], 'github-token')
            self.assertGreater(size, 0)

    def test_shallow_rejection(self):
        from unittest.mock import patch
        with patch(__name__+'.git', return_value=b'true\n'):
            with self.assertRaisesRegex(ValueError, 'Shallow'):
                audit('.')

    def test_empty_inventory_rejection(self):
        from unittest.mock import patch
        with patch(__name__+'.git', side_effect=[b'false\n', b'']):
            with self.assertRaisesRegex(ValueError, 'inventory'):
                audit('.')


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        try:
            count, size, findings = audit('.')
        except (ValueError, OSError, subprocess.SubprocessError):
            raise SystemExit('History audit incomplete: object inventory, byte budget or Git operation failed') from None
        print(f'Audited {count} unique reachable blobs, {size} bytes; {len(findings)} candidate signatures')
        for oid, rule in findings:
            print(f'Candidate blob {oid}, rule {rule}; manual review required')
        if findings:
            raise SystemExit('Credential candidates require restricted review; no matched values printed')
    else:
        raise SystemExit('Usage: scan_history.py [--self-test]')
