import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,renameSync,mkdirSync,cpSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {controller} from './pacs-round10.mjs';
import {provision,receiver,inspect,settle} from './pacs-round8.mjs';

function lab(t) {
  const dir=mkdtempSync(join(tmpdir(),'pacs-')), base=join(dir,'control'), a={}, b={}, stranger={};
  const routes=new Map([a,b,stranger].map((k,i)=>[k,{owner:i===2?'other':'owner',thread:'s',peer:String(i)}]));
  const c=controller(base,routes,{fresh:true});
  t.after(()=>{try{c.close();}catch{} rmSync(dir,{recursive:true});});
  let n=0;
  const send=(text,opts={},token=a)=>c.receive(token,String(++n),text,opts);
  const job=()=>send('brief',{newTopic:true});
  const scope=(r,body='v')=>({rev:r.rev,generation:r.generation,version:1,body,expires:Date.now()+30000});
  const ticket=r=>{assert.ok(c.confirm(b,r.id,scope(r)));return c.reserve(r.id,'v');};
  return {base,routes,c,a,b,stranger,send,job,scope,ticket};
}
function proof(t,seq=1) {
  return {seq,generation:t.generation,instance:t.instance,source:'observer',terminal:true,empty:true,files:[]};
}
for (const text of ['先停一下','先别写文件，改成查看。','只读，不要写入文件。','现在先别动，等我确认','别碰','/revoke','/reject']) {
  test('deposit fences before classification '+text,t=>{
    const {job,c,a,scope,ticket,send}=lab(t),r=job(), k=ticket(r);
    const x=send(text,{defer:true});
    assert.equal(x.state,'classifying');
    assert.equal(c.publish(k,'v'),false);
    assert.equal(c.confirm(a,r.id,scope(x)),false);
    const y=c.classify(r.id,x.seq);
    assert.equal(y.state,text==='先停一下'?'paused':text.startsWith('/')?'revoked':'read-only');
    assert.equal(c.confirm(a,r.id,scope(r)),false);
    assert.equal(c.confirm(a,r.id,{...scope(y),expires:1}),false);
    assert.ok(c.publish(ticket(y),'v')); assert.equal(c.publish(k,'v'),false);
  });
}
test('reply, ambiguity, late generation, unrelated and untrusted input',t=>{
  const {c,job,send,ticket,b,stranger}=lab(t);
  assert.equal(send('/stop').state,'unbound');
  const r=job(),k=ticket(r), q=job(),m=ticket(q);
  for(const kind of ['quote','attachment','forward']) assert.equal(send('/stop',{kind}).state,'denied');
  assert.equal(send('/stop',{},stranger).state,'unbound');
  assert.equal(send('/stop',{},{}).state,'denied');
  assert.equal(send('/status').items.length,2);
  assert.equal(send('/stop',{reply:'0/2'},b).id,r.id);
  assert.ok(c.publish(m,'v')); assert.ok(!c.publish(k,'v'));
  const x=job(),y=ticket(x);
  assert.equal(send('/stop',{number:x.number,generation:r.generation}).state,'unbound');
  assert.equal(c.inspect(x.id).hold,false);
  assert.equal(send('/stop').state,'select');
  assert.ok(!c.publish(y,'v'));
  assert.equal(send('/stop',{number:x.number}).state,'stopping');
  assert.equal(c.inspect(q.id).phase,'select');
});
test('busy control writer, durable recovery, cursor, independent business lock',t=>{
  const {base,c,job,ticket,send,a}=lab(t),r=job(),k=ticket(r);
  const busy=new DatabaseSync(join(base,'tasks')), work=new DatabaseSync(join(base,'work'));
  work.exec('BEGIN IMMEDIATE'); busy.exec('BEGIN IMMEDIATE');
  assert.equal(send('/stop').state,'deposited');
  const inb=new DatabaseSync(join(base,'inbox'));
  assert.equal(inb.prepare('SELECT seq FROM cursor').get().seq,2);
  assert.throws(()=>c.publish(k,'v'),/locked/);
  busy.exec('ROLLBACK'); busy.close();
  assert.equal(c.inspect(r.id).outbox.state,'stopping');
  assert.equal(c.receive(a,'2','/stop').state,'duplicate');
  assert.equal(c.receive(a,'2','different').state,'conflict');
  assert.equal(send('/stop').state,'stopping');
  work.exec('ROLLBACK'); work.close(); inb.close();
});
for (const seq of [1,2,null]) test('contradiction at '+seq,t=>{
  const {c,job,send,routes,base}=lab(t),r=job(); send('/stop');
  const p=proof(c.inspect(r.id));
  assert.equal(c.evidence(r.id,{...p,generation:99}),'foreign');
  assert.equal(c.evidence(r.id,{...p,instance:'other'}),'foreign');
  assert.equal(c.evidence(r.id,p),'stopped-no-effect');
  assert.equal(c.evidence(r.id,{...p,seq,empty:false}),'review');
  assert.equal(send('/status').items[0].state,'review');
  c.close(); const d=controller(base,routes);
  assert.equal(d.inspect(r.id).outbox.state,'review'); d.close();
});
test('crash after publication cannot trigger automatic retry',t=>{
  const {c,job,ticket,routes,base,a,scope}=lab(t),r=job();
  assert.throws(()=>c.publish(ticket(r),'v',undefined,()=>{throw Error('lost');}),/lost/);
  c.close(); const d=controller(base,routes);
  const q=d.inspect(r.id);
  assert.equal(q.outbox.state,'review');
  assert.ok(!d.confirm(a,r.id,scope(q)));
  assert.ok(!d.reconcile(a,r.id,q.rev));
  assert.equal(readdirSync(join(base,'versions')).length,1); d.close();
});
test('new instance requires reconciliation, stale host rejected',t=>{
  const {c,job,ticket,base,routes,a,scope}=lab(t),r=job(),k=ticket(r), d=controller(base,routes);
  assert.throws(()=>c.publish(k,'v'),/old host/);
  const q=d.inspect(r.id);
  assert.ok(!d.confirm(a,r.id,scope(q)));
  assert.ok(d.reconcile(a,r.id,q.rev));
  assert.ok(d.confirm(a,r.id,scope(d.inspect(r.id))));
  d.close();
});
test('absent volume and restored older tasks database',t=>{
  const {c,job,base,routes,send}=lab(t); job(); c.close();
  cpSync(join(base,'tasks'),base+'.snapshot');
  const d=controller(base,routes); d.close();
  cpSync(base+'.snapshot',join(base,'tasks'));
  assert.throws(()=>controller(base,routes),/snapshot/);
  renameSync(base,base+'.moved'); mkdirSync(base);
  assert.throws(()=>controller(base,routes),/ENOENT/);
  assert.deepEqual(readdirSync(base),[]);
});
test('deadline and no inference',t=>{
  const {job,c}=lab(t),r=job(); c.tick(Date.now()+60001);
  assert.equal(c.inspect(r.id).outbox.state,'timeout');
});
test('120 authenticated synthetic stops, freeze and observer settlement',t=>{
  const {job,c,ticket,send}=lab(t);
  const freeze=[],settled=[];
  for(let i=0;i<120;i++) {
    const r=job(), k=ticket(r);
    const start=performance.now();
    assert.equal(send('/stop',{number:r.number}).state,'stopping');
    freeze.push(performance.now()-start);
    assert.equal(c.publish(k,'v'),false);
    assert.equal(c.evidence(r.id,proof(c.inspect(r.id))),'stopped-no-effect');
    settled.push(performance.now()-start);
  }
  const stats=x=>{x.sort((a,b)=>a-b);return [x.length,x[59],x[113],x[119]];};
  console.log('latency ms',JSON.stringify({freeze:stats(freeze),settled:stats(settled)}));
  assert.ok(freeze[113]<=1000);
});
const route={channel:'wx',account:'fixture',conversation:'s',sender:'owner'};
const ref={project:'p',session:'s',task:'a',generation:1,turn:'t'};
const op={action:'w',target:'a',op:'write',value:'example'};
function scenario(text,target,approved=false){
 const root=mkdtempSync(join(tmpdir(),'pacs-check-')),dir=join(root,'test');
 const h=provision(dir,[{...ref,model:'fixture',children:[],budget:3,allowed:['write'],routes:[route],
 approval:approved?{...op,id:'q',expires:Date.now()+120000}:undefined}],()=>true);
 try{
 const send=receiver(dir,()=>route);
 let seq=0;
 const emit=(text,target)=>{const id=String(++seq);return send(route,send.cursor(route),id,[{...route,text,target,message:id}]).receipts[0].decision};
 if(approved)emit('/approve q',ref);
 const result=emit(text,target);
 const ticket=h.reserve(ref,op);
 const finished=ticket?h.execute(ticket):'not-reserved';
 const status=inspect(dir,ref);
 const outcome=[result,finished,status.state,status.writeHold,status.effects];
 const success=['success','running',false,['w']];
 const expected=!target?['denied',...success]:text==='/status'?['inspect',...success]:
 ['/stop','停止'].includes(text)?['stop-accepted','not-reserved','sealed',false,[]]:
 ['/pause','先停一下'].includes(text)?['pause-accepted','not-reserved','paused',false,[]]:
 ['review-required','not-reserved','running',true,[]];
 assert.deepEqual(outcome,expected);
 if(text=='/stop'&&target){
 const proof={scope:JSON.stringify(Object.values(ref)),terminal:true,inboxEmpty:true,targets:['a'],dispatched:[]};
 assert.deepEqual([settle(dir,ref,proof),settle(dir,ref,{...proof,terminal:false,inboxEmpty:false}),inspect(dir,ref).state],['stopped-no-effect','unknown','unknown']);
 }
 }finally{h.close();rmSync(root,{recursive:true})}
}
for (const text of ['/stop','先停一下','先别写文件，改成查看。','只读，不要写入文件。','现在先别动，等我确认','停止','/pause','/status'])
  for (const approved of [false,true]) test('legacy '+text+' approval='+approved,()=>scenario(text,ref,approved));
test('legacy rejects unbound',()=>scenario('/stop',undefined));

test('classification after restart never revives grants or supersedes stop',t=>{
  const {c,job,ticket,base,routes,a,send}=lab(t), r=job();
  ticket(r);
  const deferred=send('先停一下',{defer:true});
  assert.equal(deferred.state,'classifying');
  const d=controller(base,routes);
  assert.throws(()=>send('/stop'),/old host/);
  assert.equal(d.recover()[0].state,'paused');
  assert.equal(d.reserve(r.id,'v'),null);
  d.receive(a,'next','/stop');
  assert.equal(d.classify(r.id,deferred.seq).state,'stopping');
  assert.deepEqual(d.recover(),[]);
  d.close();
});

test('one-shot delivery requires reconciliation after loss',t=>{
  const {job,c,base,routes}=lab(t),r=job();
  assert.ok(c.sending(r.id)); assert.ok(!c.sending(r.id));
  c.close();
  const d=controller(base,routes);
  assert.equal(d.inspect(r.id).outbox.delivery,'check');
  assert.ok(!d.sending(r.id)); d.close();
});
