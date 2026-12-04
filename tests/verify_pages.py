"""Verify a Pages tar against the tracked publication tree without extracting it."""
import hashlib
import io
import pathlib
import subprocess
import sys
import tarfile
import tempfile
import unittest


def tracked_files(root):
    root = pathlib.Path(root)
    names = subprocess.check_output(['git', 'ls-files', '-z', '--', str(root)]).decode().split('\0')
    expected = {}
    for name in filter(None, names):
        path = pathlib.Path(name)
        relative = path.relative_to(root)
        if any(part.startswith('.') for part in relative.parts):
            continue
        if not path.is_file() or path.is_symlink():
            raise ValueError(f'Invalid publication input: {path}')
        expected[relative.as_posix()] = path.read_bytes()
    if 'index.html' not in expected:
        raise ValueError('Missing tracked index.html')
    return expected


def verify(archive, expected):
    seen = set()
    with tarfile.open(archive, 'r:*') as bundle:
        for member in bundle:
            path = pathlib.PurePosixPath(member.name)
            if path.is_absolute() or '..' in path.parts:
                raise ValueError(f'Unsafe archive path: {member.name}')
            name = path.as_posix()
            if member.isdir():
                continue
            if not member.isfile() or name in seen or name not in expected:
                raise ValueError(f'Unexpected archive entry: {member.name}')
            seen.add(name)
            if member.size != len(expected[name]):
                raise ValueError(f'Size mismatch: {name}')
            with bundle.extractfile(member) as stream:
                if stream.read() != expected[name]:
                    raise ValueError(f'Content mismatch: {name}')
    if seen != set(expected):
        raise ValueError(f'Missing files: {sorted(set(expected) - seen)}')
    manifest = ''.join(f'{hashlib.sha256(expected[n]).hexdigest()}  {n}\n' for n in sorted(expected))
    print(f'Verified {len(seen)} archive files; manifest sha256={hashlib.sha256(manifest.encode()).hexdigest()}')


class ArtifactTests(unittest.TestCase):
    def check(self, entries, expected, valid):
        with tempfile.TemporaryDirectory() as directory:
            archive = pathlib.Path(directory) / 'artifact.tar'
            with tarfile.open(archive, 'w') as bundle:
                for name, data in entries:
                    member = tarfile.TarInfo(name)
                    if data is None:
                        member.type = tarfile.SYMTYPE
                        member.linkname = 'index.html'
                        bundle.addfile(member)
                    else:
                        member.size = len(data)
                        bundle.addfile(member, io.BytesIO(data))
            if valid:
                verify(archive, expected)
            else:
                with self.assertRaises(ValueError):
                    verify(archive, expected)

    def test_valid(self):
        self.check([('./index.html', b'ok')], {'index.html': b'ok'}, True)

    def test_corruption(self):
        self.check([('index.html', b'no')], {'index.html': b'ok'}, False)

    def test_missing(self):
        self.check([], {'index.html': b'ok'}, False)

    def test_unexpected(self):
        self.check([('index.html', b'ok'), ('extra', b'x')], {'index.html': b'ok'}, False)

    def test_duplicate(self):
        self.check([('index.html', b'ok'), ('./index.html', b'ok')], {'index.html': b'ok'}, False)

    def test_traversal(self):
        self.check([('../index.html', b'ok')], {'index.html': b'ok'}, False)

    def test_absolute(self):
        self.check([('/index.html', b'ok')], {'index.html': b'ok'}, False)

    def test_symlink(self):
        self.check([('index.html', None)], {'index.html': b'ok'}, False)


if __name__ == '__main__':
    if sys.argv[1:] == ['--self-test']:
        unittest.main(argv=[sys.argv[0]])
    elif len(sys.argv) == 3:
        verify(sys.argv[1], tracked_files(sys.argv[2]))
    else:
        raise SystemExit('Usage: verify_pages.py --self-test | ARCHIVE WEB_ROOT')
