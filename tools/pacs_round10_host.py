"""Explicit, ephemeral native test. The observer reads files after CLI exit."""
import hashlib
from pathlib import Path
import subprocess
import sys
import tempfile
from pacs_round9_host import run, require


def verify_dialogue(record):
    rows=record['transcript']
    require([x['received'] for x in rows]==[
        'waiting-model','query','revising','saved','answer','saved','paused','saved','stopping','closed'])
    require([x['state'] for x in rows]==[
        'saved','saved','saved','saved','interrupted','saved','paused','saved',
        'stopped-with-effects','stopped-with-effects'])
    require(rows[0]['slot']==rows[1]['slot'] and rows[0]['rev']==rows[1]['rev'])
    require('v1' in rows[1]['response'] and '4736' in rows[4]['response'])
    require([x['slot']['busy'] for x in rows]==[True,True,True,True,False,True,False,True,False,False])
    require(rows[5]['resumed']==rows[7]['resumed']==2 and rows[-1]['rev']==rows[-2]['rev'])
    for i,x in enumerate(rows):
        require(x['files']==record['result']['saved'][:1 if i<2 else 2])
        require(x['focus'] and x['next'] and x['response'] and x['receipt'])
        require(x['delivery']=='confirmed' and x['notifications']==x['delivered'])
        require(x['noSend']==(i>=3) and not x['noWrite'])
    require(record['tree']==dict(children=['aborted','aborted'],job='killed',deniedChildWrites=2,directDenied=2))
    require([x['result'] for x in record['settlements']]==['stopping']*3+['stopped-with-effects'])
    require(record['stale']==1 and [x['saved'] for x in record['effects']]==[True,True])
    print('PASS plain text, native checkpoint, delegation, concurrent tools, job and direct denial')


def lab(root, stop, idle):
    pid, records, out = run(root, ['pacs-round10-host.mjs','pacs-round10.mjs','pacs-dialogue.mjs',
                                   'pacs-dialogue-lab.mjs'],
                            stop, idle, tree=not idle)
    if idle:
        require('idle ready' in out and 'idle end' in out)
        return
    require('PASS native versions' in out and [r['source'] for r in records]==['wx','desktop','conversation'])
    for r in records:
        require(r['host']==pid and r['tools']==2)
        dialog=r['source']=='conversation'
        if dialog:
            verify_dialogue(r)
        else:
            require(r['proof']==['aborted','aborted'])
        base=Path(r['dir']).resolve()/'store'
        require(base.parent.parent==root/'private/work')
        for step in range(2):
            files=sorted((base/'versions').iterdir())
            require(len(files)==2)
            for i, f in enumerate(files):
                require(f.name==r['id']+'-v'+str(i+1) and f.is_file() and not f.is_symlink())
                expected=('周报' if dialog else '进度草稿')+'\n1. 接口已核验\n2. '+['草稿完成','待核对'][i]
                require(f.read_text()==expected)
                if dialog:
                    require(r['documents'][i]['body']==expected)
                require(r['result']['saved'][i]==dict(version=i+1,sha=hashlib.sha256(f.read_bytes()).hexdigest()))
            if not step:
                require(not stop.exists())
                subprocess.run(['node',Path(__file__).with_name('pacs-round10-recover.mjs'),base,r['id'],
                                'confirmed' if dialog else 'check'],
                               check=True,timeout=5)
    print('PASS external readback before and after restart')


if __name__=='__main__':
    require(len(sys.argv)==3 and sys.argv[1] in ['--isolated','--idle'])
    with tempfile.TemporaryDirectory(prefix='pacs-host-') as folder:
        lab(Path(folder).resolve(),Path(sys.argv[2]).absolute(),sys.argv[1]=='--idle')
