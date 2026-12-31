"""Private, single-publication JSON records for offline PACS verification."""
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import re
import stat
from uuid import uuid4


def _key(value):
    if not re.fullmatch(r'[a-z0-9][a-z0-9_.-]{0,95}', value):
        raise ValueError('invalid record key')
    return value


@contextmanager
def _folder(root, batch, purpose, create):
    if purpose not in ('model', 'repository', 'recovery'):
        raise ValueError('unknown purpose')
    # Pin each component so a pre-existing symlink cannot redirect a write.
    flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
    fd = os.open(root, flags)
    try:
        for part in (_key(batch), purpose, None):
            meta = os.fstat(fd)
            if meta.st_uid != os.getuid() or meta.st_mode & 0o077:
                raise PermissionError('private directory required')
            if part is None:
                yield fd
                break
            if create:
                try:
                    os.mkdir(part, 0o700, dir_fd=fd)
                except FileExistsError:
                    pass
            old, fd = fd, os.open(part, flags, dir_fd=fd)
            os.close(old)
    finally:
        os.close(fd)


def _pack(batch, purpose, name, data):
    body = dict(batch=batch, purpose=purpose, name=name, data=data)
    options = dict(ensure_ascii=False, sort_keys=True, allow_nan=False)
    body['sha256'] = hashlib.sha256(json.dumps(body, **options).encode()).hexdigest()
    return (json.dumps(body, **options) + '\n').encode()


def _read(folder, name):
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    with os.fdopen(os.open(name, flags, dir_fd=folder), 'rb') as f:
        meta = os.fstat(f.fileno())
        if not stat.S_ISREG(meta.st_mode) or meta.st_uid != os.getuid() or meta.st_mode & 0o077:
            raise PermissionError('private file required')
        return f.read()


def record(root, batch, purpose, name, data):
    """Publish once under an existing private root. Return the verified path."""
    leaf = _key(name) + '.json'
    raw = _pack(batch, purpose, name, data)
    with _folder(root, batch, purpose, True) as folder:
        tmp = '.' + uuid4().hex
        fd = os.open(tmp, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600, dir_fd=folder)
        try:
            with os.fdopen(fd, 'wb') as f:
                f.write(raw)
                f.flush()
                os.fsync(f.fileno())
            # link never replaces a destination, even if a competing writer won.
            os.link(tmp, leaf, src_dir_fd=folder, dst_dir_fd=folder)
            if _read(folder, leaf) != raw:
                raise IOError('record readback mismatch')
        finally:
            os.unlink(tmp, dir_fd=folder)
    return Path(root) / batch / purpose / leaf


def read_record(root, batch, purpose, name):
    """Check identity and accidental corruption. A digest cannot prove authorship."""
    leaf = _key(name) + '.json'
    with _folder(root, batch, purpose, False) as folder:
        raw = _read(folder, leaf)
    data = json.loads(raw)['data']
    if _pack(batch, purpose, name, data) != raw:
        raise ValueError('record mismatch')
    return data


def index_recovery(root, batch, name, source, source_batch, note):
    """Index a reconstructed record, without treating it as a new observation."""
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    with os.fdopen(os.open(source, flags), 'rb') as f:
        before = os.fstat(f.fileno())
        if not stat.S_ISREG(before.st_mode):
            raise ValueError('expected a regular file')
        digest = hashlib.sha256(f.read()).hexdigest()
        after = os.fstat(f.fileno())
        if before.st_mtime_ns != after.st_mtime_ns or before.st_size != after.st_size:
            raise IOError('source changed during read')
    return record(root, batch, 'recovery', name, dict(
        provenance='recovered', note=note, source_batch=_key(source_batch),
        source_name=Path(source).name, sha256=digest, size=before.st_size,
        mode=stat.S_IMODE(before.st_mode), mtime_ns=before.st_mtime_ns))
