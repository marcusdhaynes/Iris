"""Reject CI toolchain drift before installing or running qualification dependencies."""
import json
from pathlib import Path
import re
import subprocess
import sys
import unittest
from unittest.mock import patch


def validate(manifest, lock, node, npm):
    expected = manifest['engines']
    root = lock['packages']['']
    for name in ('node', 'npm'):
        if not re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', expected[name]):
            raise ValueError(f'Non-exact {name} version in CI manifest')
        if root['engines'][name] != expected[name]:
            raise ValueError(f'{name} manifest/lock mismatch')
    if node != 'v' + expected['node'] or npm != expected['npm']:
        raise ValueError(f'CI runtime mismatch: node {node}, npm {npm}; expected node v{expected["node"]}, npm {expected["npm"]}')
    return expected


def read_version(command):
    return subprocess.check_output([command, '--version'], text=True, timeout=10).strip()


def check(root):
    manifest = json.loads((root / 'package.json').read_text())
    lock = json.loads((root / 'package-lock.json').read_text())
    node, npm = read_version('node'), read_version('npm')
    validate(manifest, lock, node, npm)
    print(f'CI toolchain verified: node {node}; npm {npm}')


class Tests(unittest.TestCase):
    def setUp(self):
        self.manifest = {'engines': {'node': '22.23.5', 'npm': '10.9.9'}}
        self.lock = {'packages': {'': {'engines': dict(self.manifest['engines'])}}}

    def test_exact(self):
        self.assertEqual(validate(self.manifest, self.lock, 'v22.23.5', '10.9.9'), self.manifest['engines'])

    def test_node_drift(self):
        with self.assertRaises(ValueError):
            validate(self.manifest, self.lock, 'v22.16.0', '10.9.9')

    def test_npm_drift(self):
        with self.assertRaises(ValueError):
            validate(self.manifest, self.lock, 'v22.23.5', '10.9.2')

    def test_lock_drift(self):
        self.lock['packages']['']['engines']['npm'] = '10.9.2'
        with self.assertRaises(ValueError):
            validate(self.manifest, self.lock, 'v22.23.5', '10.9.9')

    def test_range(self):
        self.manifest['engines']['node'] = '^22.23.5'
        self.lock['packages']['']['engines']['node'] = '^22.23.5'
        with self.assertRaises(ValueError):
            validate(self.manifest, self.lock, 'v22.23.5', '10.9.9')

    def test_version_command_timeout(self):
        with patch('subprocess.check_output', side_effect=subprocess.TimeoutExpired('node', 10)):
            with self.assertRaises(subprocess.TimeoutExpired):
                read_version('node')


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        try:
            check(Path(__file__).resolve().parent)
        except (ValueError, KeyError, TypeError, OSError, subprocess.SubprocessError) as exc:
            raise SystemExit(f'CI toolchain rejected: {exc}') from None
    else:
        raise SystemExit('Usage: check_toolchain.py [--self-test]')
