import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { writeFileSync,readFileSync,mkdtempSync,rmSync,renameSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { LabLedger } from './pacs-round6.mjs';
import { provision,gate } from './pacs-round6-gate.mjs';

const s={actor:'a',session:'s',task:'t',turn:'one',version:'v1',rev:0,complete:true,
  evidence:'proof',children:['child'],activeIds:['t'],status:'running'};
const message={...s,event:'m',kind:'message',text:'终止工作'};
const read={...s,event:'w',kind:'reserve',seq:1,branch:'b',objective:'o',target:'local',
  action:'inventory',params:{query:'list',cursor:'0',filters:[]}};
const enter={...s,event:'x',kind:'enter',request:'w'};
const cancel={...s,event:'c',kind:'cancel',request:'m',rev:1};
const receipt={...s,event:'r',kind:'receipt',request:'m',rev:1,
  confirmed:true,result:'cancelled',settled:['t','child']};
const matcher=x=>['暂停','/stop','wait'].includes(x);
const success={status:'success',result:'ok',position:0,newFacts:[],evidence:'ref'};
function lab(t) {
  const path=mkdtempSync(join(tmpdir(),'round6-'));
  t.after(()=>rmSync(path,{recursive:true,force:true}));
  return join(path,'case');
}
function fixture(t, options={}) {
  const dir=lab(t);
  const tickets=new WeakMap(), calls=[];
  provision(dir,s,options.cap??4);
  const bindings={resolve:k=>tickets.get(k),matcher,inspect:()=>calls.length,
    detect:()=>({stuck:false}),execute:e=>{calls.push(e);return success},...options};
  function send(source,event) {
    const token={};
    tickets.set(token,{source,event});
    return gate(dir,bindings)(token).state;
  }
  const inspect=()=>{const token={};tickets.set(token,{source:'owner',event:{...s,event:'q',kind:'inspect'}});
    return gate(dir,bindings)(token)};
  return {dir,send,calls,inspect,raw:gate(dir,bindings)};
}

test('legacy ledger restricts action, pause and restart session',t=>{
  const l=new LabLedger(lab(t),matcher);
  t.after(()=>l.close());
  l.provision(s,1);
  assert.equal(l.reserve({...read,ownerVerified:true}).state,'deny');
  assert.equal(l.control({...message,text:'暂停',ownerVerified:true}).state,'pause-requested');
  l.control({...message,event:'stop',rev:1,ownerVerified:true});
  assert.equal(l.control({...receipt,rev:2,request:'stop',ownerVerified:true}).state,'cancelled');
  assert.equal(l.provision({...s,session:'new',version:'v2'},1,{...s,kind:'human-restart',
    rev:3,from:s.version,to:'v2',ownerVerified:true}).state,'deny');
});
test('scope, source, turn, reordered receipts, escalation and explicit restart',t=>{
  const {raw,send,calls,inspect}=fixture(t);
  assert.equal(raw({...message,ownerVerified:true}).state,'deny');
  for (const key of ['actor','task','turn','session','version'])
    assert.equal(send('owner',{...message,[key]:'other'}),'deny');
  assert.equal(send('owner',{...message,text:'暂停'}),'pause-requested');
  assert.equal(send('owner',{...message,text:'暂停'}),'duplicate');
  assert.equal(send('owner',message),'event-conflict');
  assert.equal(send('controller',cancel),'sent-to-stub');
  assert.equal(send('owner',{...message,event:'end',rev:1}),'stop-requested');
  assert.equal(send('executor',{...receipt,result:'paused',rev:2}),'unconfirmed');
  const ack={...receipt,request:'end',event:'ack',rev:2};
  assert.equal(send('executor',ack),'unconfirmed');
  assert.equal(send('controller',{...cancel,request:'end',event:'c2',rev:2}),'sent-to-stub');
  assert.deepEqual(calls.map(c=>c.result),['paused','cancelled']);
  assert.equal(send('owner',ack),'deny');
  assert.equal(send('executor',{...ack,event:'partial',settled:['t']}),'unconfirmed');
  assert.equal(inspect().ledger.snapshot.journal.pending.event,'end');
  assert.equal(send('executor',ack),'cancelled');
  assert.equal(send('owner',{...message,rev:3,event:'again',text:'继续'}),'idle');
  const restart={...s,event:'new',rev:3,kind:'restart',explicit:true,from:'v1',to:'v2',nextTurn:'two'};
  for(const src of ['model','history','owner','suggestion']) assert.equal(send(src,restart),'deny');
  for(const patch of [{from:''},{to:'v1'},{task:'other'},{explicit:false},{nextTurn:'one'}])
    assert.equal(send('human',{...restart,...patch}),'deny');
  assert.equal(send('human',restart),'ready');
  assert.equal(send('human',restart),'deny');
  assert.equal(send('planner',read),'deny');
  assert.equal(send('planner',{...read,version:'v2',turn:'two'}),'reserved');
});
test('stop after reservation invalidates entry and duplicate cancels',t=>{
  const {send,calls,inspect}=fixture(t);
  assert.equal(send('planner',read),'reserved');
  assert.equal(send('owner',message),'stop-requested');
  assert.equal(send('planner',enter),'stale');
  assert.equal(send('planner',{...enter,rev:1}),'blocked');
  assert.equal(send('controller',cancel),'sent-to-stub');
  assert.equal(send('controller',{...cancel,event:'new'}),'inspect');
  assert.equal(inspect().ledger.work.length,1);
  assert.deepEqual(calls.map(x=>x.targets),[['t','child']]);
});
test('severe and missing native decisions fail closed at either gate',t=>{
  for(const decision of [{stuck:true,level:'critical'},null,{}]) {
    let block=true;
    const {calls,send}=fixture(t,{detect:()=>block?decision:{stuck:false}});
    assert.notEqual(send('planner',read),'reserved');
    block=false;
    if(decision?.level) assert.equal(send('planner',read),'branch-stop');
    else {
      assert.equal(send('planner',read),'reserved');
      block=true;
      assert.equal(send('planner',enter),'inspect');
    }
    assert.equal(calls.length,0);
  }
});
test('cross-turn observation revisions, display noise, sibling and cap',t=>{
  const {send,calls}=fixture(t,{cap:5});
  const e=i=>({...read,event:'e'+i,turn:'u'+i,seq:i,params:{...read.params,display:i}});
  for(let i=0;i<4;i++) {
    assert.equal(send('planner',e(i)),'reserved');
    assert.equal(send('planner',{...enter,event:'x'+i,turn:e(i).turn,request:e(i).event}),'success');
  }
  assert.equal(send('planner',{...e(4),seq:3}),'deny');
  assert.equal(send('planner',e(4)),'branch-stop');
  assert.equal(send('planner',{...e(4),branch:'peer'}),'reserved');
  assert.equal(send('planner',{...enter,turn:'u4',request:'e4'}),'success');
  assert.equal(send('planner',{...e(5),branch:'other'}),'budget-stop');
  assert.equal(calls.length,5);
});
test('unknown completion or interrupted stub never re-enters automatically',t=>{
  for(const execute of [()=>null,()=>{throw Error('lost')}]) {
    const {send}=fixture(t,{execute});
    assert.equal(send('planner',read),'reserved');
    assert.ok(['unknown','inspect'].includes(send('planner',enter)));
    assert.equal(send('planner',{...read,event:'next',seq:2}),'inspect');
    assert.notEqual(send('planner',enter),'success');
  }
});
for(const mode of ['missing','corrupt','locked','old','no-witness']) test(mode+' leaves independent inspection',t=>{
  const {dir,send,inspect,calls}=fixture(t);
  const path=join(dir,'lab.db'), old=readFileSync(path);
  assert.equal(send('planner',read),'reserved');
  if(mode==='missing') renameSync(path,path+'.saved');
  if(mode==='corrupt') writeFileSync(path,'bad');
  if(mode==='old') writeFileSync(path,old);
  if(mode==='no-witness') renameSync(join(dir,'head'),join(dir,'old'));
  if(mode==='locked') {
    const other=new DatabaseSync(path);
    other.exec('BEGIN IMMEDIATE');
    t.after(()=>other.close());
  }
  assert.equal(send('planner',enter),'inspect');
  assert.equal(inspect().visible,0);
  assert.equal(inspect().ledger.state,'inspect');
  assert.equal(calls.length,0);
});

import { drainBatch, nativeInventory } from './pacs-round6-gate.mjs';
test('concurrent inbox handles inspection and termination before pause or work',t=>{
  const {send,calls}=fixture(t);
  const items=[
    {source:'planner',event:read},
    {source:'owner',event:{...message,event:'p',text:'暂停'},priority:'pause'},
    {source:'owner',event:message,priority:'stop'},
    {source:'owner',event:{...s,kind:'inspect',event:'q'},priority:'inspect'}
  ];
  assert.deepEqual(drainBatch(items,x=>x,x=>send(x.source,x.event)),
    ['scope-only','stop-requested','stale','stale']);
  assert.equal(calls.length,0);
});
test('native history carries failed outcomes before a cross-turn critical decision',t=>{
  const seen=[];
  const detect=nativeInventory({
    record:(m,tool,args,id,config,scope)=>seen.push([id,scope.runId,config.enabled]),
    outcome:(m,r)=>seen.push([r.toolCallId,r.runId,r.result.details.exitCode]),
    detect:(m,tool,args,config,scope)=>({stuck:seen.length>0,level:'critical'})
  });
  const {send}=fixture(t,{detect,execute:()=>({...success,status:'failure'})});
  assert.equal(send('planner',read),'reserved');
  assert.equal(send('planner',enter),'failure');
  assert.equal(send('planner',{...read,turn:'next',event:'n',seq:2}),'native-stop');
  const key=JSON.stringify([s.actor,s.session,s.task,s.version]);
  assert.deepEqual(seen,[['w',key,true],['w',key,1]]);
});

import { existsSync } from 'node:fs';
test('no missing file initialization during ordinary work or restart',t=>{
  const file=lab(t);
  const l=new LabLedger(file,matcher);
  t.after(()=>l.close());
  assert.equal(l.reserve({...read,kind:'inventory',ownerVerified:true}).state,'unknown');
  assert.equal(l.provision(s,1,{kind:'human-restart'}).state,'unknown');
  assert.equal(existsSync(file),false);
});
test('wrong scope may not inspect the executor',t=>{
  const {send}=fixture(t,{inspect:()=>assert.fail('foreign scope')});
  assert.equal(send('owner',{...s,session:'other',event:'q',kind:'inspect'}),'deny');
});

test('R7 / in-flight work does not lock out independent control connection',t=>{
  let during;
  const f=fixture(t,{execute:()=>{during=f.send('owner',message);return success}});
  assert.equal(f.send('planner',read),'reserved');
  assert.equal(f.send('planner',enter),'success');
  assert.equal(during,'stop-requested');
  assert.equal(f.send('planner',{...read,rev:1,event:'new',seq:2}),'blocked');
  assert.equal(f.inspect().ledger.snapshot.journal.pending.event,'m');
});
test('R7 / adjacent pause and stop with same observed revision',t=>{
  const f=fixture(t);
  assert.equal(f.send('owner',{...message,text:'暂停',event:'p'}),'pause-requested');
  assert.equal(f.send('owner',{...message,version:'v2'}),'deny');
  assert.equal(f.send('owner',{...message,rev:4}),'stale');
  assert.equal(f.send('owner',message),'stop-requested');
  assert.notEqual(f.send('owner',message),'stop-requested');
  assert.equal(f.inspect().ledger.snapshot.rev,2);
});
test('R7 / entry rejection preserves sibling and consumes original reservation',t=>{
  let count=0;
  const f=fixture(t,{cap:2,detect:()=>++count===2?{stuck:true,level:'critical'}:{stuck:false}});
  assert.equal(f.send('planner',read),'reserved');
  assert.equal(f.send('planner',enter),'native-stop');
  assert.equal(f.calls.length,0);
  assert.equal(f.send('planner',{...read,event:'peer',branch:'peer',seq:2}),'reserved');
  assert.equal(f.send('planner',{...enter,event:'entry',request:'peer'}),'success');
  assert.equal(f.send('planner',{...read,event:'new',branch:'new',seq:3}),'budget-stop');
  assert.equal(f.calls.length,1);
});
