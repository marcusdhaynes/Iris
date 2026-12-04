"""Conservative optional stress scheduling. Never authorize production publication."""
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

DOCS = frozenset('docs/' + name + '.md' for name in (
    'CICD_APPLICATION_DEFECTS', 'CICD_AUDIT', 'CICD_COMPLETION',
    'CICD_RECOVERY', 'CICD_REHEARSAL', 'CICD_SECURITY_AUDIT',
    'CICD_STRESS', 'CICD_TEST_COVERAGE'))
SHA = re.compile(r'[0-9a-f]{40}')


def git(*args, cwd=None):
    return subprocess.check_output(['git', *args], cwd=cwd, stderr=subprocess.DEVNULL, timeout=15)


def classify(before, after, *, event='push', forced=False, cwd=None):
    if event != 'push' or forced or not all(isinstance(x, str) and SHA.fullmatch(x) and x != '0'*40 for x in (before, after)):
        return 'full'
    try:
        for rev in (before, after):
            if git('rev-parse', '--verify', rev + '^{commit}', cwd=cwd).decode().strip() != rev:
                return 'full'
        raw = git('diff', '--no-ext-diff', '--no-renames', '--name-status', '-z', before, after, '--', cwd=cwd)
        fields = raw.split(b'\0')
        if not raw or fields[-1] != b'' or len(fields) % 2 != 1:
            return 'full'
        for status, path in zip(fields[:-1:2], fields[1:-1:2]):
            name = path.decode('utf-8')
            if status != b'M' or name not in DOCS:
                return 'full'
            for rev in (before, after):
                entry = git('ls-tree', '-z', rev, '--', name, cwd=cwd)
                if not entry.startswith(b'100644 blob ') or not entry.endswith(b'\t' + path + b'\0'):
                    return 'full'
        return 'docs-only'
    except (OSError, subprocess.SubprocessError, UnicodeError, ValueError):
        return 'full'


class Tests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        git('init', '-q', cwd=self.root)
        git('config', 'user.name', 'CI fixture', cwd=self.root)
        git('config', 'user.email', 'ci@example.invalid', cwd=self.root)
        self.doc = self.root / 'docs/CICD_COMPLETION.md'
        self.doc.parent.mkdir()
        self.doc.write_text('baseline')
        self.base = self.commit()

    def commit(self):
        git('add', '-A', cwd=self.root)
        git('commit', '-qm', 'fixture', cwd=self.root)
        return git('rev-parse', 'HEAD', cwd=self.root).decode().strip()

    def check(self, head, expected, **kw):
        self.assertEqual(classify(self.base, head, cwd=self.root, **kw), expected)

    def test_docs(self):
        self.doc.write_text('updated')
        self.check(self.commit(), 'docs-only')

    def test_shared_changes(self):
        for name in ('web/index.html', 'tests/package-lock.json', '.github/workflows/pages.yml', 'docs/unknown.md'):
            p = self.root / name
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text('changed')
        self.check(self.commit(), 'full')

    def test_delete(self):
        self.doc.unlink()
        self.check(self.commit(), 'full')

    def test_symlink(self):
        self.doc.unlink()
        self.doc.symlink_to('other')
        self.check(self.commit(), 'full')

    def test_rename(self):
        self.doc.rename(self.doc.with_name('CICD_AUDIT.md'))
        self.check(self.commit(), 'full')

    def test_new_doc(self):
        self.doc.with_name('CICD_AUDIT.md').write_text('new')
        self.check(self.commit(), 'full')

    def test_manual_forced_empty_missing(self):
        self.doc.write_text('updated')
        head = self.commit()
        self.check(head, 'full', event='workflow_dispatch')
        self.check(head, 'full', forced=True)
        self.check(self.base, 'full')
        self.assertEqual(classify('0'*40, head, cwd=self.root), 'full')
        self.assertEqual(classify('f'*40, head, cwd=self.root), 'full')


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif not sys.argv[1:]:
        print(classify(os.getenv('CI_BEFORE'), os.getenv('CI_AFTER'), event=os.getenv('CI_EVENT', ''), forced=os.getenv('CI_FORCED', '') != 'false'))
    else:
        raise SystemExit('Usage: classify_changes.py [--self-test]')
