#!/usr/bin/env python3
"""PACS: validate selected Ollama manifest and pull one exact model; no inference."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import sys
import tempfile
import urllib.request

VOL = Path('/Volumes/SSD')
STORE = VOL / 'AI-Workspace/models'
BASELINE = 'qwen3.5:4b'
BASELINE_DIGEST = '7f3251fa6878a78a606bcb3c074283306e5ad2ea411a7774a9dd98a4bc7f2d13'
TAG = 'mimo-v2.6:9b-q4_K_M'
PREFIX = 'cc58eacf0e3e'
LIST_TYPE = 'application/vnd.ollama.manifest.list.v2+json'
MANIFEST_TYPE = 'application/vnd.docker.distribution.manifest.v2+json'
SUPPORTED_SERVER_VERSIONS = frozenset(('0.40.19', '0.40.21'))


def require(ok, reason):
    if not ok:
        raise RuntimeError(reason)


def validate_server_version(version):
    require(isinstance(version, str) and version in SUPPORTED_SERVER_VERSIONS,
            f'unsupported Ollama server version: {version!r}')
    return version


def digest_hex(value):
    require(isinstance(value, str), 'missing digest')
    value = value.removeprefix('sha256:')
    require(re.fullmatch('[0-9a-f]{64}', value), 'invalid digest')
    return value


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def inside(store, path):
    require(path.resolve().is_relative_to(store.resolve()), 'path outside store')
    require(path.is_file(), 'file missing: ' + str(path.relative_to(store)))
    return path


def read_manifest(store, path):
    path = inside(store, path)
    require(0 < path.stat().st_size <= 4 * 1024 * 1024, 'invalid manifest size')
    raw = path.read_bytes()
    obj = json.loads(raw)
    require(isinstance(obj, dict) and obj.get('schemaVersion') == 2, 'invalid manifest schema')
    return raw, obj


def blob(store, digest):
    return store / 'blobs' / ('sha256-' + digest_hex(digest))


def verify_manifest(store, model):
    name = model['name']
    require(name in (BASELINE, TAG), 'unexpected model name')
    family, tag = name.split(':')
    digest = digest_hex(model['digest'])
    v2 = store / 'manifests-v2/ollama.com/library' / family / tag
    legacy = store / 'manifests/registry.ollama.ai/library' / family / tag
    named = v2 if v2.exists() or v2.is_symlink() else legacy
    raw, obj = read_manifest(store, named)
    mode = 'v2-direct' if named == v2 else 'legacy-direct'
    if obj.get('mediaType') == LIST_TYPE:
        entries = obj.get('manifests')
        require(isinstance(entries, list) and entries, 'invalid manifest list')
        require(all(isinstance(e, dict) for e in entries), 'invalid descriptor')
        selected = [e for e in entries if digest_hex(e.get('digest')) == digest]
        require(len(selected) == 1, 'API digest not uniquely linked by named index')
        raw, obj = read_manifest(store, blob(store, digest))
        entry = selected[0]
        if 'size' in entry:
            require(type(entry['size']) is int and entry['size'] == len(raw), 'selected descriptor size mismatch')
        mode = 'v2-selected-blob'
    require(sha(raw) == digest, 'selected manifest digest mismatch')
    require(obj.get('mediaType') == MANIFEST_TYPE, 'unexpected selected manifest type')
    layers = obj.get('layers')
    require(isinstance(layers, list) and layers, 'missing layers')
    refs = [obj.get('config'), *layers]
    for ref in refs:
        require(isinstance(ref, dict), 'invalid layer/config reference')
        size = ref.get('size')
        require(type(size) is int and size >= 0, 'invalid layer/config size')
        path = inside(store, blob(store, ref.get('digest')))
        require(path.stat().st_size == size, 'layer/config size mismatch')
    print(f'MANIFEST_OK {name} mode={mode} digest={digest} refs={len(refs)}')
    return digest


def cmd(*args):
    r = subprocess.run(args, capture_output=True, text=True, timeout=15)
    require(r.returncode == 0, 'command failed: ' + args[0])
    return r.stdout.strip()


opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def api(path):
    with opener.open('http://127.0.0.1:11434' + path, timeout=5) as r:
        return json.load(r)


def model_by_name(name):
    rows = [m for m in api('/api/tags')['models'] if m['name'] == name]
    require(len(rows) <= 1, 'duplicate model name')
    return rows[0] if rows else None


def preflight():
    require(sys.platform == 'darwin', 'macOS required')
    require(os.path.ismount(VOL) and STORE.is_dir() and STORE.resolve() == STORE, 'external store unavailable')
    require(os.access(STORE, os.W_OK), 'store not writable')
    require(shutil.disk_usage(VOL).free >= 110 * 2**30, 'external free below 110 GiB')
    require(shutil.disk_usage('/System/Volumes/Data').free >= 20 * 2**30, 'internal free below 20 GiB')
    pids = set(cmd('lsof', '-nP', '-tiTCP:11434', '-sTCP:LISTEN').split())
    require(len(pids) == 1, 'unexpected Ollama listener')
    pid = next(iter(pids))
    listener = cmd('lsof', '-nP', '-a', '-p', pid, '-iTCP:11434', '-sTCP:LISTEN', '-Fn')
    require({x[1:] for x in listener.splitlines() if x.startswith('n')} == {'127.0.0.1:11434'}, 'not loopback-only')
    env = cmd('ps', 'eww', '-p', pid, '-o', 'command=')
    require(re.search(r'(?:^|\s)OLLAMA_MODELS=' + re.escape(str(STORE)) + r'(?:\s|$)', env), 'model store mismatch')
    server_version = validate_server_version(api('/api/version').get('version'))
    cfg = Path.home() / '.ollama/server.json'
    require(json.loads(cfg.read_text()).get('disable_ollama_cloud') is True, 'cloud configuration not disabled')
    log = Path.home() / '.ollama/logs/server.log'
    with log.open('rb') as f:
        f.seek(max(0, log.stat().st_size - 1048576))
        policy = [x for x in f.read().decode(errors='replace').splitlines() if 'Ollama cloud disabled:' in x]
    require(policy and re.search(r'Ollama cloud disabled: true(?:"|\s|$)', policy[-1]), 'latest cloud log not true')
    require(api('/api/ps').get('models') == [], 'Ollama not idle')
    mlx = subprocess.run(['lsof', '-nP', '-tiTCP:18861', '-sTCP:LISTEN'], capture_output=True, text=True, timeout=5)
    require(mlx.returncode == 1 and not mlx.stdout.strip() and not mlx.stderr.strip(), 'MLX port not confirmed idle')
    guard = Path.home() / 'Downloads/pacs_g6_4_dsh_t1_guarded_v2.py'
    require(sha(guard.read_bytes()) == '701a32b70d28954128b3dc92883cb26fb7773c202bd2d3592b34f03a8c1cf11d', 'resource guard fingerprint mismatch')
    g = runpy.run_path(guard, run_name='pacs_download_preflight')
    state = g['swap_state']()
    g['swap_gate'](state, preflight=True)
    pct, throttled = g['pressure_state']()
    require(30 <= pct <= 100 and throttled == 0, 'memory pressure gate failed')
    print('RESOURCE_PREFLIGHT=PASS', 'swap=', state, 'pressure=', pct, 'throttled=', throttled)
    old = model_by_name(BASELINE)
    require(old is not None and verify_manifest(STORE, old) == BASELINE_DIGEST, '4B baseline identity changed')
    print('PREFLIGHT=PASS', 'PID=', pid, 'API=' + server_version, 'CLOUD_POLICY=PASS')
    return pid


def self_test():
    for version in ('0.40.19', '0.40.21'):
        require(validate_server_version(version) == version, 'supported version rejected')
    for version in ('0.40.20', None):
        try:
            validate_server_version(version)
        except RuntimeError:
            pass
        else:
            raise RuntimeError('unreviewed version accepted: ' + repr(version))
    print('VERSION_POLICY_SELF_TEST=4/4 PASS')
    with tempfile.TemporaryDirectory() as tmp:
        store = Path(tmp)
        (store / 'blobs').mkdir()
        def put(raw):
            d = sha(raw)
            blob(store, d).write_bytes(raw)
            return {'digest': 'sha256:' + d, 'size': len(raw)}
        ref = put(b'fixture')
        raw = json.dumps({'schemaVersion': 2, 'mediaType': MANIFEST_TYPE, 'config': ref, 'layers': [ref]}).encode()
        selected = put(raw)
        model = {'name': BASELINE, 'digest': selected['digest']}
        legacy = store / 'manifests/registry.ollama.ai/library/qwen3.5/4b'
        legacy.parent.mkdir(parents=True)
        legacy.write_bytes(raw)
        v2 = store / 'manifests-v2/ollama.com/library/qwen3.5/4b'
        v2.parent.mkdir(parents=True)
        def index(entry):
            v2.write_text(json.dumps({'schemaVersion': 2, 'mediaType': LIST_TYPE, 'manifests': [entry]}))
        def fails(label, fn):
            try:
                fn()
            except RuntimeError:
                print('TEST_PASS', label)
            else:
                raise RuntimeError('test unexpectedly passed: ' + label)
        require(verify_manifest(store, model) == sha(raw), 'legacy test failed')
        v2.write_bytes(raw)
        require(verify_manifest(store, model) == sha(raw), 'direct test failed')
        index({'digest': selected['digest'], 'runner': 'mlx', 'format': 'safetensors'})
        require(verify_manifest(store, model) == sha(raw), 'index without size test failed')
        index(selected)
        require(verify_manifest(store, model) == sha(raw), 'index with size test failed')
        index({'digest': 'sha256:' + '0'*64})
        fails('unlinked digest', lambda: verify_manifest(store, model))
        index(dict(selected, size=1))
        fails('descriptor size mismatch', lambda: verify_manifest(store, model))
        index({'digest': selected['digest']})
        path = blob(store, selected['digest'])
        path.write_bytes(raw + b' ')
        fails('manifest digest mismatch', lambda: verify_manifest(store, model))
        path.write_bytes(raw)
        blob(store, ref['digest']).write_bytes(b'x')
        fails('layer size mismatch', lambda: verify_manifest(store, model))
        blob(store, ref['digest']).unlink()
        fails('missing layer', lambda: verify_manifest(store, model))
    print('MANIFEST_SELF_TEST=9/9 PASS')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--self-test', action='store_true')
    mode.add_argument('--pull', action='store_true')
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    pid = preflight()
    if not args.pull:
        print('DRY_RUN=PASS; no download, no inference')
        return
    env = os.environ.copy()
    env.update(OLLAMA_HOST='127.0.0.1:11434', NO_PROXY='127.0.0.1,localhost', no_proxy='127.0.0.1,localhost')
    if model_by_name(TAG) is None:
        print('PULL_START', TAG, flush=True)
        subprocess.run(['/usr/local/bin/ollama', 'pull', TAG], env=env, check=True)
    else:
        print('MODEL_ALREADY_PRESENT; no pull')
    model = model_by_name(TAG)
    require(model is not None, 'MiMo tag missing after pull')
    digest = verify_manifest(STORE, model)
    print('FULL_DIGEST=', digest, 'SIZE_BYTES=', model.get('size'), 'DETAILS=', json.dumps(model.get('details', {})))
    require(digest.startswith(PREFIX), 'published digest prefix differs; preserve downloaded files and investigate')
    details = model.get('details', {})
    require(str(details.get('quantization_level', '')).upper() == 'Q4_K_M', 'unexpected quantization')
    require(details.get('format') == 'gguf', 'unexpected model format')
    require(preflight() == pid, 'Ollama process changed during download')
    print('MIMO_DOWNLOAD=PASS; INFERENCE=NOT_ATTEMPTED')


if __name__ == '__main__':
    try:
        main()
    except (Exception, KeyboardInterrupt) as exc:
        print('BLOCKED:', str(exc), file=sys.stderr)
        sys.exit(1)
