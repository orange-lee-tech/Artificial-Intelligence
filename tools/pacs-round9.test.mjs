// B+ regressions. Only isolated host, synthetic identities, local SQLite.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {cpSync, mkdtempSync, renameSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {provision, receiver, inspect, localStop} from './pacs-round8.mjs';

const wx={channel:'wx',account:'bot',sender:'owner',conversation:'chat'};
const ref={project:'p',session:'s',task:'a',generation:1,turn:'t'};
const write={action:'w',target:'a',op:'write',value:'v'};
const read=(action,page=0)=>({action,page,target:'a',op:'read',value:'brief'});
const approval={...write,id:'q',expires:Date.now()+60000};
function setup(t,extra={}) {
  const root=mkdtempSync(join(tmpdir(),'pacs9-'));
  const dir=join(root,'demo');
  const host=provision(dir,[{...ref,model:'fixture',children:['b'],routes:[wx],
    budget:6,allowed:['read','write','publish'],...extra}],()=>true);
  t.after(()=>{host.close();rmSync(root,{recursive:true,force:true});});
  const send=receiver(dir,()=>wx);
  let i=0;
  function say(text) {
    const message=String(++i);
    return send(wx,send.cursor(wx),message,[{...wx,target:ref,message,text}]).receipts[0].decision;
  }
  const run=a=>{const token=host.reserve(ref,a);return token?host.execute(token):'denied';};
  return {dir,root,host,run,say,status:()=>inspect(dir,ref)};
}

for (const external of [true,false]) test('R1 joint rollback, stop via '+(external?'child process':'same process'),t=>{
  const {dir,root,host,status}=setup(t);
  const permit=host.reserve(ref,write);
  assert.ok(permit);
  cpSync(dir,join(root,'old'),{recursive:true});
  if (external) {
    const result=spawnSync(process.execPath,[fileURLToPath(new URL('./pacs-round8.mjs',import.meta.url)),
      'stop',dir,JSON.stringify(ref),'id'],{encoding:'utf8',timeout:4000});
    assert.equal(result.status,0,result.stderr);
    assert.equal(JSON.parse(result.stdout).decision,'stop-accepted');
  } else {
    assert.equal(localStop(dir,ref,'id').decision,'stop-accepted');
    assert.equal(status().sealed,true);
  }
  renameSync(dir,join(root,'removed'));
  cpSync(join(root,'old'),dir,{recursive:true});
  assert.equal(status().sealed,false); // restored SQL view is deliberately stale
  assert.equal(host.execute(permit),'blocked');
  assert.equal(host.reserve(ref,{...write,action:'new'}),null);
  assert.deepEqual(status().effects,[]);
});

for(const text of ['/reject q','/revoke q','更正：只读，不要写入文件。','改一下目标']) {
  for(const phase of ['before','reserved','committed']) test('R2 '+phase+' '+text,t=>{
    const {host,say,run,status}=setup(t,{approval});
    assert.equal(say('/approve q'),'answer-recorded');
    const token=phase==='before'?null:host.reserve(ref,write);
    if(phase==='committed') assert.equal(host.execute(token),'success');
    assert.equal(say(text),text.startsWith('/')?'approval-revoked':'review-required');
    if(phase==='reserved') assert.equal(host.execute(token),'blocked');
    assert.equal(run(write),'denied');
    assert.equal(say('/approve q'),'expired-or-unbound');
    assert.deepEqual(status().effects,phase==='committed'?['w']:[]);
    assert.equal(run(read('safe')),'success');
  });
}
test('R2 status preserves approval and claim, explicit denial stays denied',t=>{
  const a=setup(t,{approval});
  a.say('/approve q');
  const token=a.host.reserve(ref,write);
  assert.equal(a.say('/status'),'inspect');
  assert.equal(a.host.execute(token),'success');
  const b=setup(t,{approval});
  assert.equal(b.say('/reject q'),'approval-denied');
  assert.equal(b.say('/approve q'),'expired-or-unbound');
  assert.equal(b.run(write),'denied');
});

const goal={actions:['r','w','check'],before:'brief',after:'v',version:1};
test('R3 whole task requires independent current readback and exact versions',t=>{
  const {host,run,status}=setup(t);
  assert.equal(run(read('r')),'success');
  assert.equal(run(write),'success');
  assert.equal(host.verify(ref,write),'unverified');
  assert.equal(host.verifyTask(ref,goal),'unverified');
  assert.equal(run(read('check')),'success');
  for(const change of [{before:'other'},{after:'wrong'},{version:2},{actions:['check','w','r']}])
    assert.equal(host.verifyTask(ref,{...goal,...change}),'unverified');
  assert.equal(host.verifyTask(ref,goal),'VERIFIED');
  assert.deepEqual(status().observations.map(r=>[r.version,r.body]),[[1,'brief'],[2,'v']]);
  assert.equal(status().actions.every(x=>x.checked===1),true);
});
test('R3 unresolved work disallows verification',t=>{
  const {host,run}=setup(t);
  for(const a of [read('r'),write,read('check')]) assert.equal(run(a),'success');
  assert.ok(host.reserve(ref,{...write,action:'pending'}));
  assert.equal(host.verifyTask(ref,goal),'unverified');
});
test('R4 repeated success stops before budget, page and sibling progress separately',t=>{
  const {run,host}=setup(t,{pages:['first','second']});
  const a=host.reserve(ref,read('r')),b=host.reserve(ref,read('b'));
  assert.equal(host.execute(a),'success');
  assert.equal(host.execute(b),'blocked');
  assert.equal(run(read('same')),'denied');
  assert.equal(run(read('page',1)),'success');
  assert.equal(run({...read('sibling'),target:'b'}),'success');
});
test('R4 trusted polling interval only, still bounded',t=>{
  const {run}=setup(t,{pollMs:60000,budget:2});
  assert.equal(run(read('first')),'success');
  assert.equal(run({...read('fake'),pollMs:1}),'denied');
  const later=setup(t,{pollMs:1,budget:2});
  assert.equal(later.run(read('first')),'success');
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,5);
  assert.equal(later.run(read('poll')),'success');
  assert.equal(later.run(read('last')),'denied');
});
test('R1 pause escalation and duplicate stop seal only one generation',t=>{
  const {say,status}=setup(t);
  assert.equal(say('/pause'),'pause-accepted');
  assert.equal(say('/stop'),'stop-accepted');
  assert.equal(say('/stop'),'stop-duplicate');
  assert.equal(status().sealed,true);
});

test('R1 database-only replacement permanently freezes new writes',t=>{
  const {dir,host,status}=setup(t);
  const ticket=host.reserve(ref,write);
  const file=join(dir,'intake');
  renameSync(file,file+'.original');
  cpSync(file+'.original',file);
  assert.equal(host.execute(ticket),'blocked');
  renameSync(file+'.original',file);
  assert.equal(host.reserve(ref,{...write,action:'later'}),null);
  assert.deepEqual(status().effects,[]);
});

test('R2 unrecognized revocation target holds the bound task pending clarification',t=>{
  const {say,host,run,status}=setup(t,{approval});
  say('/approve q');
  const token=host.reserve(ref,write);
  assert.equal(say('/revoke other'),'review-required');
  assert.equal(host.execute(token),'blocked');
  assert.equal(run({...write,action:'new'}),'denied');
  assert.deepEqual(status().effects,[]);
});
