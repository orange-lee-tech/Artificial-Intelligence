"""Explicit, ephemeral native test. The observer reads files after CLI exit."""
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
from pacs_round9_host import run, require


def lab(root, stop, idle):
    pid, records, out = run(root, ['pacs-round10-host.mjs','pacs-round10.mjs'], stop, idle)
    if idle:
        require('idle ready' in out and 'idle end' in out)
        return
    require('PASS native versions' in out and [r['source'] for r in records]==['wx','desktop'])
    for r in records:
        require(r['host']==pid and r['tools']==2 and r['proof']==['aborted','aborted'])
        base=Path(r['dir']).resolve()/'store'
        require(base.parent.parent==root/'private/work')
        for step in range(2):
            files=sorted((base/'versions').iterdir())
            require(len(files)==2)
            for i, f in enumerate(files):
                require(f.name==r['id']+'-v'+str(i+1) and f.is_file() and not f.is_symlink())
                expected='进度草稿\n1. 接口已核验\n2. '+['草稿完成','待核对'][i]
                require(f.read_text()==expected)
                require(r['result']['saved'][i]==dict(version=i+1,sha=hashlib.sha256(f.read_bytes()).hexdigest()))
            if not step:
                require(not stop.exists())
                subprocess.run(['node',Path(__file__).with_name('pacs-round10-recover.mjs'),base,r['id']],
                               check=True,timeout=5)
    print('PASS external readback before and after restart')


if __name__=='__main__':
    require(len(sys.argv)==3 and sys.argv[1] in ['--isolated','--idle'])
    with tempfile.TemporaryDirectory(prefix='pacs-host-') as folder:
        lab(Path(folder).resolve(),Path(sys.argv[2]).absolute(),sys.argv[1]=='--idle')
