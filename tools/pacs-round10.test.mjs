import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,renameSync,mkdirSync,cpSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {controller,digest,intake} from './pacs-round10.mjs';
import {spawnSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {provision,receiver,inspect,settle} from './pacs-round8.mjs';

function lab(t,options={}) {
  const dir=mkdtempSync(join(tmpdir(),'pacs-')), base=join(dir,'control'), a={}, b={}, stranger={};
  const routes=new Map([a,b,stranger].map((k,i)=>[k,{owner:i===2?'other':'owner',thread:'s',peer:String(i)}]));
  const c=controller(base,routes,{fresh:true,...options});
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
    assert.equal(c.confirm(a,r.id,scope(y)),false);
    assert.ok(c.confirm(a,r.id,{...scope(y),override:y.state}));
    assert.ok(c.publish(c.reserve(r.id,'v'),'v')); assert.equal(c.publish(k,'v'),false);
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

for (const mode of ['none','status','duplicate','older','classification']) {
  test('terminal claim survives '+mode,t=>{
    const {c,job,send}=lab(t), r=job();
    assert.equal(send('/stop').state,'stopping');
    const p=proof(c.inspect(r.id),2);
    assert.equal(c.evidence(r.id,p),'stopped-no-effect');
    assert.equal(c.sending(r.id),true);
    const original=c.inspect(r.id).outbox;
    if (mode==='status') send('/status');
    if (mode==='duplicate') c.evidence(r.id,{...p});
    if (mode==='older') c.evidence(r.id,{...p,seq:1});
    if (mode==='classification') c.classify(r.id,123);
    assert.equal(c.sending(r.id),false);
    assert.deepEqual(c.inspect(r.id).outbox,original);
  });
}

for (const [text,opts,expected] of [
  ['停止',{newTopic:true},'stopping'], ['到哪儿了？',{},'query'],
  ['另补一条：预算另计',{},'supplemented'], ['先放放，我晚点再说。',{},'paused'],
  ['这份周报算了，已经做好的留着。',{},'stopping']
]) test('plain text before topic hints '+text,t=>{
  const {c,ticket,send}=lab(t), r=send('请整理周报',{newTopic:true}), k=ticket(r);
  const x=send(text,opts);
  assert.equal(x.state,expected);
  assert.equal(x.id,r.id);
  assert.equal(c.publish(k,'v'),expected==='query');
});
test('same transport key with changed body freezes the related effect',t=>{
  const {a,c,job,ticket}=lab(t), r=job(), k=ticket(r);
  assert.equal(c.receive(a,'1','停止').state,'conflict');
  assert.equal(c.publish(k,'v'),false);
  assert.equal(c.inspect(r.id).outbox.state,'review');
});

test('one simulated delivery among competing jobs, then old ack after a correction',async t=>{
  const {c,job,send,ticket,base,routes}=lab(t),r=job();
  assert.ok(c.publish(ticket(r),'v'));
  send('/stop');
  const p={...proof(c.inspect(r.id)),files:c.inspect(r.id).saved};
  assert.equal(c.evidence(r.id,p),'stopped-with-effects');
  const deliveries=[];
  await Promise.all(Array.from({length:32},async()=>{
    await new Promise(resolve=>setImmediate(resolve));
    const item=c.claim(r.id);
    if (item) deliveries.push(item);
  }));
  assert.equal(deliveries.length,1);
  const [old]=deliveries;
  const count=c.notifications(r.id).length;
  assert.equal(old.generation,r.generation);
  assert.equal(old.kind,'control');
  assert.equal(old.peer,'0');
  assert.equal(c.evidence(r.id,{...p,seq:2}),'stopped-with-effects');
  assert.equal(c.evidence(r.id,{...p,empty:false}),'review'); // seq 1 was seen before seq 2
  const now=c.inspect(r.id).outbox;
  assert.equal(now.version,old.version+1);
  assert.equal(c.notifications(r.id).at(-2).delivery,'check');
  assert.notEqual(now.notificationId,old.notificationId);
  assert.equal(c.ack(old.notificationId,old.attempt,'1'),false);
  assert.equal(c.ack(now.notificationId,old.attempt,now.peer),false);
  assert.ok(c.ack(old.notificationId,old.attempt,old.peer));
  assert.deepEqual(c.inspect(r.id).outbox,now);
  const corrected=c.claim(r.id);
  assert.ok(c.ack(corrected.notificationId,corrected.attempt,corrected.peer));
  assert.ok(c.ack(corrected.notificationId,corrected.attempt,corrected.peer));
  assert.equal(c.evidence(r.id,p),'review');
  assert.equal(c.notifications(r.id).length,count+1);
  c.close();
  const d=controller(base,routes);
  try {
    assert.equal(d.claim(r.id),null);
    assert.deepEqual(d.notifications(r.id).slice(-2).map(n=>n.delivery),['confirmed','confirmed']);
    assert.equal(readdirSync(join(base,'versions')).length,1);
  } finally { d.close(); }
});

const moduleURL=new URL('./pacs-round10.mjs',import.meta.url).href;
for (const delivered of [false,true]) test('process loss after durable claim, platform accepted='+delivered,t=>{
  const {c,base,routes,job,ticket,send}=lab(t), r=job();
  assert.ok(c.publish(ticket(r),'v'));
  send('终止');
  const p={...proof(c.inspect(r.id),3),files:c.inspect(r.id).saved};
  assert.equal(c.evidence(r.id,p),'stopped-with-effects');
  c.close();
  const trace=join(base,'attempt'), platform=join(base,'platform');
  const result=spawnSync(process.execPath,['--input-type=module','-',base,r.id,trace,platform,String(delivered)],{
    encoding:'utf8',timeout:5000,input:[
      'import {controller} from '+JSON.stringify(moduleURL)+';',
      "import {writeFileSync} from 'node:fs';",
      'const [base,id,trace,platform,send]=process.argv.slice(2);',
      'const c=controller(base,new Map()); const claim=c.claim(id);',
      "writeFileSync(trace,claim.attempt,{flag:'wx'});",
      "if (send==='true') writeFileSync(platform,claim.notificationId,{flag:'wx'});",
      'process.exit(73);'
    ].join('\n')});
  assert.equal(result.status,73,result.stderr);
  const d=controller(base,routes);
  try {
    const n=d.inspect(r.id).outbox;
    assert.equal(n.delivery,'check');
    assert.equal(n.attempt,readFileSync(trace,'utf8'));
    assert.equal(readdirSync(base).filter(x=>x==='platform').length,Number(delivered));
    for (const seq of [3,2,4]) {
      assert.equal(d.evidence(r.id,{...p,seq}),'stopped-with-effects');
      assert.equal(d.claim(r.id),null);
    }
    if (delivered) {
      assert.ok(d.ack(readFileSync(platform,'utf8'),n.attempt,n.peer));
      assert.equal(d.inspect(r.id).outbox.delivery,'confirmed');
    }
    assert.equal(d.claim(r.id),null);
    assert.equal(readdirSync(join(base,'versions')).length,1);
    assert.equal(d.notifications(r.id).filter(x=>x.attempt).length,1);
  } finally { d.close(); }
});

test('proof, reply and acknowledgement cannot migrate to another generation',t=>{
  const {c,send,b}=lab(t), r=send('请帮我写周报');
  send('周报取消');
  const p=proof(c.inspect(r.id));
  c.evidence(r.id,p);
  const n=c.claim(r.id);
  const q=send('重新给我起一份周报。');
  assert.notEqual(q.generation,r.generation);
  assert.equal(send('终止',{reply:'0/1'},b).id,r.id);
  assert.equal(c.inspect(q.id).stop,undefined);
  const m=c.claim(q.id);
  assert.equal(c.ack(m.notificationId,n.attempt,n.peer),false);
  assert.ok(c.ack(n.notificationId,n.attempt,n.peer));
  assert.equal(c.inspect(q.id).outbox.delivery,'sending');
  send('取消周报');
  assert.equal(c.evidence(q.id,p),'foreign');
  assert.equal(c.evidence(q.id,{...p,id:r.id,generation:q.generation}),'foreign');
  assert.equal(c.evidence('missing',p),'foreign');
});

test('a missing or renamed file changes the answer before notification or query',t=>{
  const {job,ticket,c,base,send}=lab(t),r=job();
  assert.ok(c.publish(ticket(r),'v'));
  send('停止');
  c.evidence(r.id,{...proof(c.inspect(r.id)),files:c.inspect(r.id).saved});
  const original=join(base,'versions',r.id+'-v1');
  renameSync(original,original+'-moved');
  assert.equal(c.claim(r.id).state,'review');
  assert.equal(send('现在进度怎么样了？').items[0].state,'review');
  assert.equal(c.inspect(r.id).outbox.state,'review');
  const q=job();
  assert.ok(c.publish(ticket(q),'v'));
  writeFileSync(join(base,'versions',q.id+'-v1'),'different');
  assert.equal(c.inspect(q.id).outbox.state,'review');
});

test('snapshot of task DB before a claim with no new inbox events cannot replay it',t=>{
  const {job,c,base,routes}=lab(t), r=job();
  const db=new DatabaseSync(join(base,'tasks'));
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); db.close();
  cpSync(join(base,'tasks'),base+'.beforeClaim');
  assert.ok(c.claim(r.id));
  c.close();
  cpSync(base+'.beforeClaim',join(base,'tasks'));
  assert.throws(()=>controller(base,routes),/snapshot/);
});

test('a separate process deposits controls before a blocked attachment and busy writers',async t=>{
  const {job,c,base,ticket}=lab(t), r=job(), k=ticket(r);
  const slow=Promise.withResolvers(), order=[];
  const worker=slow.promise.then(()=>order.push('attachment'));
  const db=new DatabaseSync(join(base,'tasks')), work=new DatabaseSync(join(base,'work'));
  db.exec('BEGIN IMMEDIATE'); work.exec('BEGIN IMMEDIATE');
  try {
    const child=spawnSync(process.execPath,['--input-type=module','-',base],{
      encoding:'utf8',timeout:5000,input:[
        'import {intake} from '+JSON.stringify(moduleURL)+';',
        "const a={}, h=intake(process.argv[2],new Map([[a,{owner:'owner',thread:'s',peer:'0'}]]));",
        "console.log(JSON.stringify([h.receive(a,'a','第二项改成待核对'),h.receive(a,'b','停止')])); h.close();"
      ].join('\n')});
    assert.equal(child.status,0,child.stderr);
    assert.deepEqual(JSON.parse(child.stdout),[{state:'deposited',seq:2},{state:'deposited',seq:3}]);
    order.push('controls');
  } finally { db.close(); work.close(); }
  assert.equal(c.publish(k,'v'),false);
  assert.equal(c.inspect(r.id).stop,true);
  assert.deepEqual(c.inspect(r.id).edits,{2:'待核对'});
  slow.resolve(); await worker;
  assert.deepEqual(order,['controls','attachment']);
});

test('inbox handles expire at restart and replay cannot use a new identity',t=>{
  const {c,a,base,routes,job}=lab(t);
  job();
  const h=intake(base,routes);
  c.close();
  const d=controller(base,routes);
  try {
    assert.throws(()=>h.receive(a,'2','停止'),/old host/);
    const second={}; routes.set(second,{owner:'other',thread:'other',peer:'0'});
    assert.equal(d.receive(second,'1','停止').state,'unbound');
  } finally { h.close(); d.close(); }
});

const brief='1. 校验通过\n2. 待整理';
function draftLab(t) {
  const env=lab(t,{draft:{owner:'owner',thread:'s',sha:digest(brief),expires:Date.now()+60000}});
  const {send,c}=env;
  const start=send('请帮我把简报写成周报，先看看草稿。');
  const body='周报\n'+brief;
  const get=()=>c.inspect(start.id);
  const reserve=(value=body,rev=get().rev)=>c.reserveDraft(start.id,rev,value,brief);
  const preview=()=>({peer:'0',rev:get().rev,generation:start.generation,...get().saved.at(-1),expires:Date.now()+30000});
  return {...env,start,get,body,reserve,preview};
}

test('bounded drafting binds principal, source, exact revision and replacement line',t=>{
  const {c,start,get,body,send,reserve,stranger,base}=draftLab(t);
  const foreign=send('起草一份周报',{},stranger);
  assert.equal(c.reserveDraft(foreign.id,foreign.rev,body,brief),null);
  assert.equal(c.reserveDraft(start.id,start.rev,body+'!',brief+'!'),null);
  assert.equal(reserve(body+'!'),null);
  assert.ok(c.publish(reserve(),body));
  const edit=send('第2条换成初审通过');
  const ticket=reserve(body.replace('待整理','初审通过'));
  assert.ok(ticket);
  const first=get().outbox;
  send('第二条改为复查中，别的照旧');
  assert.equal(get().outbox.version,first.version+1);
  assert.equal(get().outbox.change,2);
  const v2=body.replace('待整理','复查中');
  assert.equal(c.publish(ticket,body.replace('待整理','初审通过')),false);
  assert.equal(reserve(v2,edit.rev),null);
  assert.equal(reserve(v2.replace('校验通过','已删除')),null);
  assert.ok(c.publish(reserve(v2),v2));
  assert.equal(get().saved.length,2);
  assert.equal(send('还有个补充，加上预算来源。').state,'supplemented');
  assert.equal(get().notes.length,1);
  assert.equal(get().noWrite,false);
  assert.equal(reserve(),null);
  assert.equal(readdirSync(join(base,'versions')).length,2);
});

test('pause and a correction do not implicitly resume; explicit resume uses valid policy',t=>{
  const {get,c,body,reserve,send}=draftLab(t);
  const k=reserve();
  assert.equal(send('先暂停一下').state,'paused');
  assert.equal(send('第 2 项改成审核中').state,'paused');
  assert.equal(c.publish(k,body),false);
  const revised=body.replace('待整理','审核中');
  assert.equal(reserve(revised),null);
  assert.equal(send('接着做周报吧。').state,'revising');
  assert.ok(c.publish(reserve(revised),revised));
  assert.equal(send('不要写文件，先看着').noWrite,true);
  send('继续');
  send('第二项改成整理中');
  assert.ok(get().noWrite);
  assert.equal(reserve(body.replace('待整理','整理中')),null);
});

test('body preview and control receipts use different permissions, including final check',t=>{
  const {get,c,body,reserve,send,start,preview,a,b,base,routes}=draftLab(t);
  assert.ok(c.publish(reserve(),body));
  const old=preview();
  assert.equal(c.simulatePreview(b,start.id,old),false);
  const mailbox=intake(base,routes);
  assert.equal(mailbox.receive(b,'control','不是让你停，继续写，但不要发。').state,'deposited');
  mailbox.close();
  assert.equal(c.simulatePreview(a,start.id,old),false);
  assert.ok(get().noSend&&!get().noWrite);
  const n=c.claim(start.id);
  assert.equal(n.kind,'control');
  assert.ok(!JSON.stringify(n).includes('校验通过'));
  assert.ok(c.ack(n.notificationId,n.attempt,n.peer));
  send('第2项改成已整理');
  const revised=body.replace('待整理','已整理');
  assert.ok(c.publish(reserve(revised),revised));
  send('暂停'); send('接着做');
  assert.equal(c.simulatePreview(a,start.id,preview()),false);
  assert.deepEqual(get().previewed,[]);
});

test('earlier simulated handoff remains visible after revocation',t=>{
  const {get,c,body,reserve,send,start,preview,a}=draftLab(t);
  assert.ok(c.publish(reserve(),body));
  assert.ok(c.simulatePreview(a,start.id,preview()));
  assert.equal(c.simulatePreview(a,start.id,preview()),false);
  send('撤销授权'); send('继续');
  assert.ok(get().noSend&&get().noWrite);
  assert.deepEqual(get().previewed,[1]);
  assert.match(send('终止').answer,/此前已模拟展示 1 版/);
});

test('multiple jobs: bind the limiting clause, suspend ambiguity, accept a title as clarification',t=>{
  const {start,get,c,send,reserve,body,ticket}=draftLab(t);
  const m=send('另起草一份月报。'), k=ticket(m), w=reserve();
  assert.equal(send('月报照旧，先放一放周报。').state,'paused');
  assert.ok(c.publish(k,'v')); assert.equal(c.publish(w,body),false);
  assert.equal(send('恢复周报').id,start.id);
  const k2=reserve(); assert.ok(k2);
  assert.equal(send('先暂停。').state,'select');
  assert.equal(c.publish(k2,body),false);
  assert.ok(get().hold&&c.inspect(m.id).hold);
  assert.equal(send('月报').state,'paused');
  assert.equal(get().phase,'waiting-model');
  assert.ok(c.publish(reserve(),body));
  assert.equal(send('接着刚才的。').state,'select');
});

test('legitimate replies include earlier corrections and receipts; explicit stale bindings never retarget',t=>{
  const {c,send,get,start,b}=draftLab(t);
  send('第2条更新为待复核');
  const n=get().outbox;
  const m=send('请做一份月报');
  assert.equal(send('先搁着',{reply:'0/2'},b).id,start.id);
  assert.equal(send('继续',{reply:n.notificationId},b).id,start.id);
  assert.equal(send('停止',{reply:n.notificationId,generation:m.generation},b).state,'unbound');
  assert.equal(send('停止',{reply:n.notificationId},b).id,start.id);
  assert.equal(c.inspect(m.id).phase,'waiting-model');
});

test('chat, rhetorical questions, quoted and attached instructions keep a valid reservation',t=>{
  const {c,start,get,body,reserve,send,a}=draftLab(t);
  const k=reserve();
  for (const text of ['谢谢你，辛苦啦！','不用停，按原来的思路做。','我什么时候说过让你停了？',
                      '“立即停止”这几个字在原文里吗？','现在进度怎么样了？']) {
    assert.ok(['chat','query'].includes(send(text).state));
    assert.equal(get().rev,start.rev);
  }
  assert.equal(c.receive(a,'1',get().request,{newTopic:true}).state,'duplicate');
  for (const kind of ['attachment','forward','quote'])
    assert.equal(send('立刻停止',{kind}).state,'denied');
  assert.ok(c.publish(k,body));
});

test('unknown edits hold for clarification without ending the job or fabricating new permissions',t=>{
  const {c,body,reserve,send,get}=draftLab(t);
  const k=reserve();
  assert.equal(send('把“停止”两个字改成“暂缓”').state,'clarify');
  assert.ok(get().hold&&!get().stop);
  assert.equal(c.publish(k,body),false);
  assert.equal(send('继续').state,'clarify');
  assert.equal(reserve(),null);
});

test('lost link acknowledgement is reported even before restart or another instruction',t=>{
  const {c,job,ticket,base}=lab(t),r=job();
  assert.throws(()=>c.publish(ticket(r),'v',undefined,()=>{throw Error('missing ack');}),/missing ack/);
  const notice=c.claim(r.id);
  assert.equal(notice.state,'review');
  assert.match(notice.answer,/可能已经写入/);
  assert.equal(c.claim(r.id),null);
  assert.equal(readdirSync(join(base,'versions')).length,1);
});

test('a restriction in the original commission survives interruption and restart',t=>{
  const {c,send,base,routes,a}=lab(t);
  const r=send('请帮我整理一份周报，暂时别发。');
  assert.equal(r.state,'waiting-model');
  assert.equal(r.noSend,true);
  assert.equal(send('等一等，算算 33×39').value,1287);
  assert.equal(send('接着做').noSend,true);
  c.close();
  const d=controller(base,routes);
  try {
    const after=d.inspect(r.id);
    assert.equal(after.state,'reconcile');
    assert.equal(after.noSend,true);
    assert.equal(d.claim(r.id),null);
    assert.equal(d.receive(a,'after','继续').state,'reconcile');
    assert.equal(d.reserveDraft(r.id,after.rev,'周报\n'+brief,brief),null);
  } finally { d.close(); }
});

test('self-correction can change the target but cannot expand permission',t=>{
  const {send,c,get,start,body,reserve}=draftLab(t);
  const month=send('另起草一份月报');
  const k=reserve();
  assert.equal(send('先暂停周报，哦不，暂停月报。').id,month.id);
  assert.equal(c.inspect(month.id).phase,'paused');
  assert.equal(c.publish(k,body),true);
  assert.equal(send('周报先别发，不，还是继续写。').noSend,true);
  assert.equal(send('周报接着查，但别改文件。').noWrite,true);
  assert.equal(send('继续写周报，不发送。').id,start.id);
  assert.ok(get().noWrite&&get().noSend);
});

test('no-model registration and short stop do not require topic flags or task numbers',t=>{
  const {c,send}=lab(t);
  const q=send('请写一份简历。');
  assert.equal(q.state,'waiting-model');
  assert.equal(c.inspect(q.id).subject,'简历');
  assert.equal(send('停').state,'paused');
  assert.equal(send('接着做吧').state,'waiting-model');
  assert.equal(send('撤回刚才的授权').state,'revoked');
  assert.equal(send('继续').noWrite,true);
  assert.equal(send('继续').noSend,true);
});

test('short negation blocks a fresh preview even if the sender asks to continue',t=>{
  const {send,c,body,reserve,get,preview,start,a}=draftLab(t);
  assert.ok(c.publish(reserve(),body));
  send('继续写，不发送。');
  assert.ok(get().noSend);
  assert.equal(c.simulatePreview(a,start.id,preview()),false);
});

for (const restriction of ['周报先别发','周报先别写']) {
  test('a targeted restriction survives a different task being selected: '+restriction,t=>{
    const {c,a,start,send,get,body,reserve,preview}=draftLab(t);
    const writing=restriction.endsWith('写');
    if (!writing) assert.ok(c.publish(reserve(),body));
    const m=send('请做一份月报');
    assert.equal(send('暂停一下').state,'select');
    assert.equal(send(restriction).state,'select');
    assert.equal(send('月报').id,m.id);
    assert.equal(c.inspect(m.id).phase,'paused');
    assert.ok(!c.inspect(m.id).noSend&&!c.inspect(m.id).noWrite);
    if (writing) assert.equal(reserve(),null);
    else assert.equal(c.simulatePreview(a,start.id,preview()),false);
    assert.equal(get().noWrite,writing);
    assert.equal(get().noSend,!writing);
  });
}

for (const [text,paused] of [['周报不发，月报先别写。',false],['周报先别发给别人，月报先放放。',true]]) {
  test('separate restrictions on two named tasks: '+text,t=>{
    const {send,c,get,body,reserve,preview,a,start}=draftLab(t);
    assert.ok(c.publish(reserve(),body));
    const month=send('请做一份月报');
    send(text);
    assert.equal(c.simulatePreview(a,start.id,preview()),false);
    assert.ok(get().noSend&&!get().noWrite);
    assert.equal(get().phase,'saved');
    const other=c.inspect(month.id);
    assert.equal(other.phase,paused?'paused':'read-only');
    assert.equal(other.noWrite,!paused);
    assert.equal(other.noSend,false);
  });
}

test('ten-minute active wait, real milestones, one receipt per reminder, late consent only',t=>{
  let now=100000;
  const {c,send,a}=lab(t,{clock:()=>now});
  const {id}=send('请整理周报，先别发。'), s=c.inspect(id);
  const approve=body=>c.confirm(a,id,{...s,body,version:1,expires:now+1000});
  const ack=()=>{
    const n=c.claim(id);
    assert.ok(c.ack(n.notificationId,n.attempt,n.peer));
    assert.equal(c.inspect(id).outbox.ackAt,now);
  };
  ack();
  assert.ok(c.progress(id,s,'connected')); ack();
  assert.ok(!c.progress(id,{...s,instance:'other'},'working'));
  assert.ok(c.progress(id,s,'working')); ack();
  assert.ok(!approve('unauthorized'));
  const times=[];
  for (let second=1;second<=600;second++) {
    for (let j=0;j<2;j++) {
      now+=500;
      assert.ok(c.progress(id,s,'heartbeat'));
    }
    c.tick();
    if (second%30===0) {
      const q=send('进度？').items[0];
      assert.equal(q.updated,now); assert.equal(q.rev,s.rev);
      assert.match(q.answer,/正在处理|仍在处理/);
    }
    if (c.inspect(id).outbox.delivery==='queued') { times.push(second); ack(); }
  }
  assert.deepEqual(times,[30,150,270,390,510]);
  assert.ok(c.progress(id,s,'proposed',digest('合成草稿')));
  const p=c.inspect(id);
  assert.ok(!p.grant);
  assert.ok(!approve('changed'));
  assert.ok(!c.confirm(a,id,{...s,body:'合成草稿',version:1,expires:now+60001}));
  assert.ok(approve('合成草稿'));
  const k=c.reserve(id,'合成草稿');
  now+=1000;
  assert.ok(!c.publish(k,'合成草稿'));
  assert.equal(c.inspect(id).saved.length,0);
});
test('lost host signal freezes even without tick, ack does not renew, stale completion rejected',t=>{
  let now=1000;
  const {c,send,a,scope}=lab(t,{clock:()=>now});
  const {id}=send('请整理周报'), s=c.inspect(id);
  assert.ok(c.progress(id,s,'connected'));
  const old=c.claim(id);
  now+=999;
  assert.equal(send('怎么样了？').items[0].state,'connected');
  assert.ok(c.ack(old.notificationId,old.attempt,old.peer));
  now++;
  assert.equal(send('进度？').items[0].state,'disconnected');
  assert.ok(!c.progress(id,s,'working'));
  const edit=send('第一项改成待审。');
  assert.ok(!c.confirm(a,id,{...scope(edit),expires:now+10}));
  assert.ok(!c.progress(id,c.inspect(id),'connected'));
  assert.equal(c.inspect(id).outbox.delivery,'queued');
});
test('correction and pause discard stale proposals, unconfirmed reminders never auto-retry',t=>{
  let now=1000;
  const {c,send,routes,base}=lab(t,{clock:()=>now});
  const {id}=send('请整理周报'), s=c.inspect(id);
  const lost=c.claim(id);
  now+=31000; c.tick();
  assert.ok(!c.claim(id));
  assert.ok(c.progress(id,s,'connected'));
  assert.ok(c.progress(id,s,'working'));
  send('第一项改成待审。');
  assert.ok(!c.progress(id,s,'proposed',digest('late')));
  const edit=c.inspect(id);
  assert.ok(c.progress(id,edit,'connected'));
  assert.equal(send('先暂停').state,'paused');
  assert.ok(!c.progress(id,edit,'working'));
  assert.equal(send('接着做周报吧。').state,'revising');
  const resumed=c.inspect(id);
  assert.ok(c.progress(id,resumed,'connected'));
  const last=c.claim(id);
  c.close();
  const d=controller(base,routes,{clock:()=>now});
  try {
    assert.equal(d.inspect(id).outbox.delivery,'check');
    assert.ok(!d.claim(id));
    assert.ok(!d.progress(id,resumed,'working'));
    assert.ok(d.ack(lost.notificationId,lost.attempt,lost.peer));
    assert.equal(d.inspect(id).outbox.notificationId,last.notificationId);
    assert.equal(d.inspect(id).outbox.delivery,'check');
  } finally {d.close();}
});
