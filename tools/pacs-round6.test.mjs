import test from 'node:test';
import assert from 'node:assert/strict';
import { TaskControls, BranchProgress, route, recover, recommendRelease } from './pacs-round5-isolated.mjs';

const base = { actor:'owner', session:'s', task:'t', turn:'1', version:'v1',
  complete:true, evidence:'ref', rev:0 };
const initial = { ...base, status:'running', activeIds:['t'], children:[] };
const writer = (s=initial) => new TaskControls(s, x => x === '/stop');
const msg = (event,text,rev=0) => ({ ...base, event,text,rev,kind:'message',ownerVerified:true });
const pause = msg('p','暂停当前工作');
const stop = msg('c','终止工作',1);
const receipt = (request,result,rev) => ({ ...msg('r'+request,'',rev),kind:'receipt',
  request,result,confirmed:true,settled:['t'] });
test('stop supersedes pending pause and ignores its late receipt',()=>{
  const w=writer();
  w.receive(pause);
  assert.equal(w.receive(stop).state,'stop-requested');
  assert.equal(w.receive(receipt('p','paused',2)).state,'unconfirmed');
  assert.equal(w.receive(receipt('c','cancelled',2)).state,'cancelled');
  assert.equal(w.receive(stop).state,'duplicate');
  assert.notEqual(route(w,msg('next','继续',3),()=> 'dispatched'),'dispatched');
});
test('snapshot retains pending and duplicate identity',()=>{
  const w=writer();
  w.receive(pause);
  const v=writer(JSON.parse(JSON.stringify(w.snapshot)));
  assert.equal(route(v,msg('next','继续',1),()=> 'dispatched').state,'pending');
  assert.equal(v.receive(pause).state,'duplicate');
});
test('changing turns does not reset same branch progress',()=>{
  const b=new BranchProgress({budget:4,limit:3,crossTurn:true});
  const states=Array.from({length:6},(_,i)=>b.observe({...base,turn:String(i),rev:i,
    event:String(i),branch:'b',objective:'o',target:'t',action:'read',result:'r',
    params:{filters:[],cursor:'1',query:'q'},position:0,newFacts:[]}).state);
  assert.deepEqual(states.slice(3),Array(3).fill('budget-stop'));
});

import { LabLedger } from './pacs-round6.mjs';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

function lab(t) {
  const dir=mkdtempSync(join(tmpdir(),'pacs-r6-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return join(dir,'test.db');
}
function open(t,path=lab(t)) {
  const db=new LabLedger(path,x=>x==='/stop');
  t.after(()=>db.close());
  return db;
}
const call = (i,rev=0) => ({...msg('call'+i,'',rev),turn:String(i),kind:'inventory'});
test('another process sees pending pause and can escalate once',t=>{
  const path=lab(t);
  const db=new LabLedger(path,()=>false);
  db.provision(initial,4);
  db.control(pause);
  db.close();
  const child=spawnSync(process.execPath,['--input-type=module','-e',`
    import {LabLedger} from '${new URL('./pacs-round6.mjs',import.meta.url).href}';
    const db=new LabLedger(${JSON.stringify(path)},()=>false);
    console.log(db.reserve(${JSON.stringify(call(2,1))}).state,
      db.control(${JSON.stringify(stop)}).state);
    db.close();`],{encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  assert.equal(child.stdout.trim(),'blocked stop-requested');
  const v=open(t,path);
  assert.equal(v.control(stop).state,'duplicate');
  assert.equal(v.control(receipt('p','paused',1)).state,'stale');
  assert.equal(v.reserve(call(3,2)).state,'blocked');
  assert.equal(v.control(receipt('c','cancelled',2)).state,'cancelled');
});
test('only explicit verified restart opens fresh generation',t=>{
  const db=open(t);
  db.provision(initial,1);
  db.control({...stop,rev:0});
  db.control(receipt('c','cancelled',1));
  assert.equal(db.reserve(call(1,2)).state,'blocked');
  const next={...initial,version:'v2'};
  const human={...base,kind:'human-restart',ownerVerified:true,from:'v1',to:'v2',rev:2};
  for (const r of [undefined,{...human,ownerVerified:false},{...human,rev:1},{...human,to:'v3'}])
    assert.equal(db.provision(next,1,r).state,'deny');
  assert.equal(db.provision(next,1,human).state,'ready');
  assert.equal(db.reserve(call(2)).state,'unknown');
  assert.equal(db.reserve({...call(2),version:'v2'}).state,'reserved');
});
test('four reservations across turns and branches, two connections share final slot',t=>{
  const path=lab(t), a=open(t,path), b=open(t,path);
  a.provision(initial,4);
  assert.equal(b.reserve({...call(1),ownerVerified:false}).state,'deny');
  assert.equal(b.reserve({...call(1),session:'other'}).state,'unknown');
  for(let i=1;i<=6;i++) {
    const r=(i%2?a:b).reserve({...call(i),branch:String(i)});
    assert.equal(r.state,i<=4?'reserved':'budget-stop');
  }
  assert.equal(a.reserve(call(1)).state,'duplicate');
  assert.equal(b.control(pause).state,'pause-requested');
  assert.equal(a.control(stop).state,'stop-requested');
});
test('missing child receipt keeps dispatch blocked',t=>{
  const db=open(t);
  db.provision({...initial,children:['worker']},1);
  db.control({...stop,rev:0});
  assert.equal(db.control(receipt('c','cancelled',1)).state,'unconfirmed');
  assert.equal(db.reserve(call(1,1)).state,'blocked');
});
test('no implicit recreation when ledger is empty',t=>{
  const db=open(t);
  assert.equal(db.reserve(call(1)).state,'unknown');
  assert.equal(db.control(pause).state,'unknown');
});
test('C / disk roundtrip preserves goal, unresolved evidence and full pair references',t=>{
  const path=lab(t);
  const pairs=Array.from({length:12},(_,i)=>({tool:'read',args:'x',call:String(i),
    replyTo:String(i),result:'same'.repeat(500),evidence:'ref'+i,unresolved:i===11}));
  const req={profile:'wechat',goal:'inventory',permissions:['read'],unresolved:['pending'],
    required:[],prompt:'question',tools:'schema',pairs,complete:true};
  const result=recover(req,c=>({profile:c.profile,complete:true,budget:10000,
    meter:'fixture-bytes',pressure:Buffer.byteLength(JSON.stringify(c))}),draft=>{
      writeFileSync(path,JSON.stringify(draft));
      return JSON.parse(readFileSync(path,'utf8'));
    });
  assert.equal(result.state,'eligible');
  const restored=JSON.parse(readFileSync(path,'utf8'));
  for(const k of ['goal','permissions','unresolved']) assert.deepEqual(restored[k],req[k]);
  assert.deepEqual(restored.pairs.at(-1),pairs.at(-1));
  for(const p of pairs) assert.ok(JSON.stringify(restored).includes('"'+p.evidence+'"'));
});
test('D / pending control blocks release suggestion under simulated lock',t=>{
  const db=open(t);
  db.provision(initial,1);
  const idle={boundary:true,complete:true,load:'m',owner:'o',generation:1,pending:0,jobs:0,
    idle:true,ownsLoad:true,slotCount:1,userWaiting:false,pressureNormal:true,at:10,validUntil:12,batchDue:true};
  assert.equal(recommendRelease(idle,{now:()=>11,withLock:check=>{
    db.control(pause);
    const status=db.control(msg('s','查看后台任务',1));
    assert.equal(status.pending,'p');
    return check({...idle,pending:1},true);
  }}),'withdraw');
});

import { DatabaseSync } from 'node:sqlite';
import { Worker } from 'node:worker_threads';
test('two independent writers released together reserve one remaining slot',async t=>{
  const path=lab(t);
  open(t,path).provision(initial,1);
  const barrier=new SharedArrayBuffer(4);
  const gate=new Int32Array(barrier);
  const code=`
    import { parentPort,workerData } from 'node:worker_threads';
    import { LabLedger } from '${new URL('./pacs-round6.mjs',import.meta.url).href}';
    const db=new LabLedger(workerData.path,()=>false);
    const gate=new Int32Array(workerData.barrier);
    Atomics.add(gate,0,1);
    Atomics.notify(gate,0);
    if (Atomics.wait(gate,0,1,5000)==='timed-out') throw Error('peer timeout');
    const result=db.reserve(workerData.event);
    db.close();
    parentPort.postMessage(result.state);`;
  const results=await Promise.all([1,2].map(i=>new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent(code)),
      {workerData:{path,barrier,event:call(i)}});
    worker.once('error',reject);
    worker.once('message',resolve);
  })));
  assert.equal(Atomics.load(gate,0),2);
  assert.deepEqual(results.sort(),['budget-stop','reserved']);
});
test('corrupt saved body fails closed before reservation',t=>{
  const path=lab(t), db=open(t,path);
  db.provision(initial,4);
  db.control(pause);
  const editor=new DatabaseSync(path);
  editor.exec("UPDATE generations SET body=replace(body,'paused','broken')");
  editor.close();
  assert.throws(()=>db.reserve(call(2,1)),/Checkpoint mismatch/);
});
