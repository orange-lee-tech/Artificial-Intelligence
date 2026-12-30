"""Explicit local reproduction only. Private macOS CLI host with no native tools or providers."""
import json
from pathlib import Path
import plistlib
import re
import shutil
import subprocess
import sys
import tempfile

APP = Path('/Applications/DeepSeek Harness.app/Contents')
POLICY = """(version 1)
(allow default)
(deny network*)
(deny process-fork)
(deny file-read-data (require-all
 (require-any (subpath "/Users") (subpath "/Volumes") (subpath "/private/var/folders")
              (subpath "/Library/Keychains") (subpath (param "ROOT")))
 (require-not (subpath (param "HOME")))))
(deny file-write* (require-all (require-not (subpath (param "HOME"))) (require-not (literal "/dev/null"))))
(deny mach-lookup (global-name "com.apple.securityd") (global-name "com.apple.securityd.xpc")
 (global-name "com.apple.coreservices.launchservicesd") (global-name "com.apple.appleeventsd"))
(allow file-read* file-write* (subpath (param "HOME")) (literal "/dev/null"))
"""
PROBE = """
const fs=require('node:fs'),sp=require('node:child_process'),net=require('node:net'),assert=require('node:assert/strict');
assert.throws(()=>fs.readFileSync(process.argv[1]),e=>e.code==='EPERM'||e.code==='EACCES');
assert.equal(sp.spawnSync('/usr/bin/true').error.code,'EPERM');
const s=net.createServer();
s.on('error',e=>{assert.equal(e.code,'EPERM');console.log('isolated')});
s.listen(0,'127.0.0.1',()=>{s.close();throw Error('unexpected socket')});
"""


def require(ok):
    if not ok:
        raise RuntimeError('Isolation or host proof missing')


def run(root):
    require(sys.platform=='darwin' and
            plistlib.loads((APP/'Info.plist').read_bytes())['CFBundleShortVersionString']=='0.2.2-rc.5')
    home=root/'private'
    profile=home/'.dsh/profiles/pacs-lab'
    for folder in [profile,home/'tmp',home/'work']:
        folder.mkdir(parents=True)
    env=dict(HOME=str(home),DSH_HOME=str(home/'.dsh'),TMPDIR=str(home/'tmp')+'/',
             PATH='/usr/bin:/bin:/usr/sbin:/sbin',LANG='en_US.UTF-8',USER='fixture',LOGNAME='fixture',
             XDG_CONFIG_HOME=str(home/'config'),XDG_CACHE_HOME=str(home/'cache'),
             CFFIXED_USER_HOME=str(home),ELECTRON_RUN_AS_NODE='1',DSH_TELEMETRY='0',PACS_ISOLATED_LAB='9')
    cli=[str(APP/'Resources/app.asar/dsh/node_modules/@deepseek-ai/dsh-desktop-host/lib/cli.js'),
         '--profile','pacs-lab']
    command=['/usr/bin/sandbox-exec','-D','ROOT='+str(root),'-D','HOME='+str(home),'-p',POLICY,
             str(APP/'MacOS/DeepSeek Harness'),'--expose-internals']

    def trial(args):
        with subprocess.Popen(command+args,cwd=home/'work',env=env,stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT,stdin=subprocess.DEVNULL,text=True) as child:
            try:
                out=child.communicate(timeout=15)[0]
            except subprocess.TimeoutExpired:
                # Direct, unreaped test child only.
                child.terminate()
                child.communicate(timeout=8)
                raise
            require(child.returncode==0 and 'did not activate' not in out)
            return child.pid,out

    decoy=root/'probe'
    decoy.write_text('fixture')
    require(trial(['-e',PROBE,str(decoy)])[1].strip()=='isolated')
    package=dict(name='pacs-lab',version='1.0.0',private=True,type='module',dsh=dict(profile=dict(bundles=[])))
    (profile/'package.json').write_text(json.dumps(package))
    names=['session-projection','llm','session','system-prompt','tools','tool-executor-native','agent','agent-loop']
    rows=[dict(id=k,name='@deepseek-ai/dsh-'+k) for k in names]
    rows[3]['config']=dict(includeRuntimeContext=False,includeHarnessIdentity=False,personaPrefix='Fixture only.')
    rows[-1]['config']=dict(agents=[])
    rows.append(dict(id='lab',name='./lab.mjs'))
    (profile/'cordis.patch.yml').write_text(json.dumps([dict(insert=rows)]))
    for name in ['pacs-round9-host.mjs','pacs-round8.mjs','pacs-round5.mjs']:
        shutil.copyfile(Path(__file__).with_name(name),profile/('lab.mjs' if name== 'pacs-round9-host.mjs' else name))
    dump=trial(cli+['--dump-config'])[1]
    require(re.findall(r'^- id: (.+)$',dump,re.M)==names+['lab'])
    require(re.findall(r"^  name: '([^']+)'$",dump,re.M)==[row['name'] for row in rows[:-1]])
    require((profile/'lab.mjs').as_uri() in dump)
    pid,out=trial(cli)
    results=[json.loads(line) for line in out.splitlines() if line.startswith('{"host":')]
    require([r['host'] for r in results]==[pid,pid] and 'PASS native shared host' in out)
    require([r['state'] for r in results]==['stopped-no-effect','stopped-with-effects'])
    print(out)


if __name__=='__main__':
    require(sys.argv[1:]==['--isolated'])
    with tempfile.TemporaryDirectory(prefix='pacs-host-') as folder:
        run(Path(folder).resolve())
