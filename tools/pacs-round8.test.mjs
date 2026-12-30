import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, cpSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { provision, receiver, pollOnce, boundHost, artifact, inspect, settle, localStop, requestCancel, reconcile } from './pacs-round8.mjs';

const cli = fileURLToPath(new URL('./pacs-round8.mjs',import.meta.url));
const wx = {channel:'wx',account:'bot',sender:'owner',conversation:'chat'};
const desk = {...wx,channel:'desktop'};
const A = {project:'one',session:'s',task:'A',generation:1,turn:'turn'};
const B = {...A,session:'b',task:'B'};
const next = {...A,generation:2};
const scope = r => JSON.stringify([r.project,r.session,r.task,r.generation,r.turn]);
const proof = (r, dispatched=[['w','success']]) => ({dispatched,scope:scope(r),terminal:true,inboxEmpty:true,targets:[r.task,'child']});
const msg = (message,text,target=A) => ({message,text,target,sender:wx.sender,conversation:wx.conversation});
const write = (action='w',target='A') => ({op:'write',target,value:'v',action});
function fixture(t, overrides={}) {
  const root = mkdtempSync(join(tmpdir(),'pacs8-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const dir = join(root,'lab');
  const plans = [A,B,next].map(ref=>({...ref,model:'baseline',children:['child'],routes:[wx,desk],
    budget:6,allowed:['write','read','external'],...overrides,approval:ref===A?overrides.approval:undefined}));
  let safe=true;
  const host = provision(dir,plans,()=>safe);
  t.after(host.close);
  const tickets = new Map([[wx,wx],[desk,desk]]);
  const connect = () => receiver(dir,t=>tickets.get(t));
  const send = connect();
  const status = (r=A)=>inspect(dir,r);
  return {dir,root,send,status,host,plans,connect,trip:()=>{safe=false;}};
}

test('same batch seals queued work, preserves note, scopes dedup and records both revisions',t=>{
  const {send,host,status,connect}=fixture(t);
  const batch=[msg('1','第3页改成第4页'),msg('2','暂停'),msg('3','终止工作'),msg('4','late')];
  const first=send(wx,'','opaque',batch);
  assert.deepEqual(first.receipts.map(r=>r.decision),['note','pause-accepted','stop-accepted','sealed']);
  assert.deepEqual(first.receipts.map(r=>[r.observed,r.applied]),[[0,1],[0,2],[0,3],[0,3]]);
  const reopen=connect();
  assert.deepEqual(reopen(wx,'opaque','lower',[batch[2]]).receipts[0],first.receipts[2]);
  assert.equal(reopen(wx,'','opaque',batch).cursor,'lower');
  assert.equal(reopen(wx,'lower','last',[msg('3','edited')]).receipts[0].decision,'conflict');
  assert.equal(status().events.length,4);
  assert.equal(status().events[0].body,batch[0].text);
  assert.equal(host.reserve(A,write()),null);
  assert.equal(host.reserve(A,write('late','child')),null);
  assert.equal(host.execute(host.reserve(next,write())),'success');
  assert.equal(host.execute(host.reserve(B,write('w','B'))),'success');
});

test('cursor commit and whole batch roll back together, lost acknowledgement and stale poll',t=>{
  const {dir,send,status}=fixture(t);
  const db=new DatabaseSync(join(dir,'intake'));
  db.exec("CREATE TRIGGER fail BEFORE UPDATE ON streams BEGIN SELECT RAISE(ABORT,'fault'); END");
  const batch=[msg('x','note'),msg('s','/stop')];
  assert.throws(()=>send(wx,'','c',batch),/fault/);
  assert.equal(status().state,'running');
  assert.equal(status().events.length,0);
  db.exec('DROP TRIGGER fail');
  db.close();
  send(wx,'','c',batch);
  assert.deepEqual(send(wx,'','c',batch).receipts.map(x=>x.seq),[1,2]);
  assert.throws(()=>send(wx,'','other',[]),/stale/);
  assert.throws(()=>send(wx,'','c',[]),/conflict/);
  assert.equal(send(wx,'c','empty',[]).cursor,'empty');
});

test('unauthenticated transport, forged sender, ambiguous text and unbound generation',t=>{
  const {send,status}=fixture(t);
  assert.throws(()=>send({...wx},'','1',[]));
  const entries=[{...msg('1','/stop'),sender:'stranger'},msg('2','/stop',{...A,project:'other'}),
    msg('3','/stop',{...A,turn:'other'}),msg('','/stop'),msg('4','“停止”'),msg('5','不要停止'),
    msg('6','/model cloud'),msg('7','/status')];
  assert.deepEqual(send(wx,'','1',entries).receipts.map(x=>x.decision),
    ['denied','denied','denied','denied','clarify','clarify','clarify','inspect']);
  assert.equal(status().state,'running');
  assert.equal(status().model,'baseline');
});

test('both directions use one task record and isolate identical transport IDs',t=>{
  const {send,status,host}=fixture(t);
  for(const [start,end,r] of [[wx,desk,A],[desk,wx,B]]) {
    const prev=r===A?'':'1', cursor=r===A?'1':'2';
    send(start,prev,cursor,[msg(cursor,'work',r)]);
    assert.equal(host.execute(host.reserve(r,write('once',r.task))),'success');
    send(end,prev,cursor,[msg(cursor,'/stop',r)]);
    assert.equal(status(r).events.length,2);
    assert.deepEqual(status(r).effects,['once']);
    assert.equal(status(r).dispatched,1);
  }
});

test('ordinary event loop synchronously blocked with business writer held, separate local CLI accepts',t=>{
  const {dir,host,status}=fixture(t);
  const permit=host.reserve(A,write());
  const db=new DatabaseSync(join(dir,'business'));
  db.exec('BEGIN IMMEDIATE');
  const result=spawnSync(process.execPath,[cli,'stop',dir,JSON.stringify(A),'local-1'],{encoding:'utf8',timeout:4000});
  assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(result.stdout).decision,'stop-accepted');
  assert.equal(status().state,'sealed');
  db.exec('ROLLBACK'); db.close();
  assert.equal(host.execute(permit),'blocked');
  assert.equal(status().dispatched,0);
  assert.equal(settle(dir,A,proof(A,[])),'stopped-no-effect');
});

test('intake lock failure never acknowledges a cursor, retry after unlock',t=>{
  const {dir,send}=fixture(t);
  const lock=new DatabaseSync(join(dir,'intake'));
  lock.exec('BEGIN IMMEDIATE');
  const retry=()=>send(wx,'','c',[msg('s','/stop')]);
  assert.equal(retry().state,'received');
  lock.exec('ROLLBACK'); lock.close();
  assert.equal(inspect(dir,A).awaitingIntake,true);
  assert.equal(receiver(dir,()=>wx).recover(wx)[0].receipts[0].decision,'stop-accepted');
  assert.equal(retry().receipts[0].decision,'stop-accepted');
});

test('accepted is not terminal, child or inbox pending, stale generation cannot cancel replacement',t=>{
  const {dir,send,host,status}=fixture(t);
  assert.equal(host.execute(host.reserve(A,write())),'success');
  send(wx,'','c',[msg('s','/stop')]);
  const calls=[];
  const live={current:scope(A),cancelIfCurrent(k){
    if(this.current!==k) return false;
    calls.push(k); return true;
  }};
  assert.equal(requestCancel(dir,A,live),'stopping');
  live.current=scope(next);
  assert.equal(requestCancel(dir,A,live),'unconfirmed');
  assert.deepEqual(calls,[scope(A)]);
  for(const p of [{accepted:true},proof(next),{...proof(A),targets:['A']},{...proof(A),inboxEmpty:false}])
    assert.equal(settle(dir,A,p),'stopping');
  assert.equal(status().state,'sealed');
  assert.equal(settle(dir,A,proof(A)),'stopped-with-effects');
  assert.equal(status().state,'stopped-with-effects');
});

test('unknown effect blocks replay, late confirmed effect changes truthful settlement',t=>{
  const {dir,host,status}=fixture(t);
  const held=host.reserve(A,write('held'));
  assert.equal(host.execute(host.reserve(A,{...write(),op:'external'})),'unknown');
  assert.equal(host.execute(held),'blocked');
  assert.equal(host.reserve(A,write('new-id')),null);
  localStop(dir,A,'s');
  assert.equal(settle(dir,A,proof(A)),'unknown');
  assert.equal(reconcile(dir,A,'w',{scope:scope(next),action:'w',result:'success'}),'unconfirmed');
  assert.equal(status().unknown,1);
  assert.equal(reconcile(dir,A,'w',{scope:scope(A),action:'w',result:'success'}),'success');
  assert.equal(settle(dir,A,proof(A)),'stopped-with-effects');
  assert.deepEqual(status().effects,['w']);
  assert.equal(status().dispatched,1);
});

test('approval must match live question, never reopens after stop',t=>{
  const {send,host}=fixture(t,{approval:{...write(),id:'q',expires:Date.now()+60000}});
  assert.equal(host.reserve(A,write()),null);
  const answer=send(wx,'','a',[msg('1','/approve wrong'),msg('2','/approve q')]);
  assert.deepEqual(answer.receipts.map(x=>x.decision),['expired-or-unbound','answer-recorded']);
  assert.equal(host.reserve(A,write('different')),null);
  assert.equal(host.reserve(A,{...write(),value:'other'}),null);
  const permit=host.reserve(A,write());
  send(wx,'a','b',[msg('3','/stop'),msg('4','/approve q')]);
  assert.equal(host.execute(permit),'blocked');
  assert.equal(host.reserve(A,write('replay')),null);
});

test('expired question and changed human constraints revoke outstanding claims',t=>{
  const {send,host}=fixture(t,{approval:{...write(),id:'q',expires:1}});
  const read=host.reserve(A,{...write('r'),op:'read'});
  assert.equal(send(wx,'','a',[msg('1','/approve q'),msg('2','correction')]).receipts[0].decision,'expired-or-unbound');
  assert.equal(host.execute(read),'blocked');
  assert.equal(host.reserve(A,write()),null);
});

test('no permission expansion, no progress loop and resource veto at execution',t=>{
  const {host,plans,trip,status}=fixture(t,{allowed:['read']});
  plans[0].allowed.push('write');
  assert.equal(host.reserve(A,write()),null);
  const read=(a,target='A')=>host.reserve(A,{...write(a,target),op:'read',resourceOK:true});
  for(const a of ['1','2']) assert.equal(host.execute(read(a)),'failure');
  assert.equal(read('3'),null);
  const child=read('4','child');
  trip();
  assert.equal(host.execute(child),'blocked');
  assert.equal(status().failure,2);
  assert.equal(status().dispatched,2);
});

test('readback required before VERIFIED, already-ended distinguished',t=>{
  const {dir,host}=fixture(t);
  const permit=host.reserve(A,write());
  assert.equal(host.verify(A,write()),'unverified');
  assert.equal(host.execute(permit),'success');
  assert.equal(host.execute(permit),'denied');
  assert.equal(host.verify(A,{...write(),value:'wrong'}),'unverified');
  assert.equal(host.verify(A,write()),'VERIFIED');
  assert.equal(localStop(dir,A,'s').decision,'already-ended');
});

test('joint snapshot rollback cannot mint a fresh permit or replay a consumed ticket',t=>{
  const {dir,root,host,plans}=fixture(t);
  const permit=host.reserve(A,write());
  const copy=join(root,'copy');
  cpSync(dir,copy,{recursive:true});
  assert.equal(host.execute(permit),'success');
  rmSync(dir,{recursive:true});
  cpSync(copy,dir,{recursive:true});
  assert.equal(host.execute(permit),'denied');
  assert.equal(host.reserve(A,write()),null);
  assert.throws(()=>provision(dir,plans,()=>true),/EEXIST/);
  assert.equal(inspect(dir,A).actions[0].result,'reserved');
  assert.equal(host.reserve(A,write('new-id')),null);
  localStop(dir,A,'s');
  assert.equal(settle(dir,A,proof(A)),'unknown');
});

test('poll receives supplement, answer and stop before blocked work or attachment returns',async t=>{
  const {send,status,host}=fixture(t,{approval:{...write(),id:'q',expires:Date.now()+30000}});
  const wait=Promise.withResolvers();
  let done=false;
  const work=wait.promise.then(()=>{done=true;});
  const batches=[[msg('job','work')],[msg('note','第4页'),msg('a','/approve q')],[msg('s','/stop')]];
  const fetch=async cursor=>{
    const i=Number(cursor);
    return {next:String(i+1),batch:batches[i]};
  };
  await pollOnce(send,wx,fetch);
  await pollOnce(send,wx,fetch);
  const held=host.reserve(A,write());
  assert.ok(held);
  await pollOnce(send,wx,fetch);
  assert.equal(done,false);
  assert.equal(host.execute(held),'blocked');
  assert.deepEqual(status().events.map(x=>x.decision),['note','note','answer-recorded','stop-accepted']);
  wait.resolve();
  await work;
});

test('busy intake preserves first observation, freezes that generation, recovers before next poll',async t=>{
  const {dir,send,connect,host,status}=fixture(t);
  const held=host.reserve(A,write());
  const lock=new DatabaseSync(join(dir,'intake'));
  lock.exec('BEGIN IMMEDIATE');
  assert.equal(send(wx,'','1',[msg('s','/stop')]).state,'received');
  lock.exec('ROLLBACK'); lock.close();
  assert.equal(send.cursor(wx),'');
  assert.equal(host.reserve(A,write('late')),null);
  assert.equal(host.execute(held),'blocked');
  assert.equal(host.execute(host.reserve(B,write('b','B'))),'success');
  send(desk,'','1',[msg('d','暂停')]);
  assert.throws(()=>send(wx,'','2',[]),/recover/);
  await pollOnce(connect(),wx,()=>assert.fail('must recover before polling'));
  const stop=status().events.at(-1);
  assert.equal(stop.observed,0);
  assert.equal(stop.applied,2);
  assert.equal(status().state,'sealed');
});

test('local fallback persists even if admission is locked, no native cancel on shared session',t=>{
  const {dir,status}=fixture(t);
  const lock=new DatabaseSync(join(dir,'intake'));
  lock.exec('BEGIN IMMEDIATE');
  assert.equal(localStop(dir,A,'stop').state,'received');
  lock.exec('ROLLBACK'); lock.close();
  assert.equal(localStop(dir,A,'stop').decision,'stop-accepted');
  assert.equal(status().events.length,1);
  let live={ref:A,exclusive:false,agent:'old'};
  const calls=[];
  const host=boundHost(()=>live,agent=>{calls.push(agent);return {accepted:true};});
  assert.equal(requestCancel(dir,A,host),'unconfirmed');
  live.exclusive=true;
  assert.equal(requestCancel(dir,A,host),'stopping');
  assert.equal(requestCancel(dir,A,host),'unconfirmed');
  live={ref:next,exclusive:true,agent:'new'};
  assert.equal(requestCancel(dir,A,host),'unconfirmed');
  assert.deepEqual(calls,['old']);
});

test('pre-reserving a batch does not bypass the no-progress limit',t=>{
  const {host}=fixture(t);
  const permits=[1,2,3].map(n=>host.reserve(A,{...write(String(n)),op:'read'}));
  assert.deepEqual(permits.map(x=>host.execute(x)),['failure','failure','blocked']);
});

test('fixed private file requires independent byte readback, no overwrite on collision',t=>{
  const {dir,host,status}=fixture(t,{allowed:['publish']});
  const op={...write(),op:'publish'};
  const file=artifact(dir,A,'w');
  assert.equal(host.execute(host.reserve(A,op)),'success');
  const saved=readFileSync(file);
  writeFileSync(file,'changed');
  assert.equal(host.verify(A,op),'unverified');
  writeFileSync(file,saved);
  assert.equal(host.verify(A,op),'VERIFIED');
  const old=artifact(dir,B,'w');
  writeFileSync(old,'existing');
  assert.equal(host.execute(host.reserve(B,{...op,target:'B'})),'unknown');
  assert.equal(readFileSync(old,'utf8'),'existing');
  assert.equal(status(B).unknown,1);
  assert.equal(host.reserve(B,{...op,action:'retry',target:'B'}),null);
});

test('stop between staging and publication leaves no artifact',t=>{
  const root=mkdtempSync(join(tmpdir(),'r8-file-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const dir=join(root,'fixture');
  let calls=0;
  const host=provision(dir,[{...A,children:[],routes:[wx],budget:2,allowed:['publish'],model:'test'}],()=>{
    if(++calls===2) localStop(dir,A,'late');
    return true;
  });
  const token=host.reserve(A,{...write(),op:'publish'});
  assert.equal(host.execute(token),'blocked');
  assert.equal(existsSync(artifact(dir,A,'w')),false);
  assert.equal(inspect(dir,A).dispatched,0);
});

test('post-link SQL abort preserves uncertainty and prevents replay',t=>{
  const {dir,host,status}=fixture(t,{allowed:['publish']});
  const db=new DatabaseSync(join(dir,'business'));
  db.exec("CREATE TRIGGER fault BEFORE INSERT ON effects BEGIN SELECT RAISE(ABORT,'after link'); END");
  db.close();
  const token=host.reserve(A,{...write(),op:'publish'});
  assert.throws(()=>host.execute(token),/after link/);
  assert.equal(readFileSync(artifact(dir,A,'w'),'utf8'),'v');
  assert.equal(host.execute(token),'denied');
  assert.equal(status().unknown,1);
  localStop(dir,A,'s');
  assert.equal(settle(dir,A,proof(A)),'unknown');
});

test('a late correction invalidates stale verification even with matching bytes',t=>{
  const {send,host}=fixture(t);
  assert.equal(host.execute(host.reserve(A,write())),'success');
  send(wx,'','one',[msg('1','请改成第四页')]);
  assert.equal(host.verify(A,write()),'unverified');
});

test('a missing store never bootstraps new authority',t=>{
  const {dir,host}=fixture(t);
  rmSync(join(dir,'mail'));
  assert.throws(()=>host.reserve(A,write()),/ENOENT/);
  assert.equal(existsSync(join(dir,'mail')),false);
});
