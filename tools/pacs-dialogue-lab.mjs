// Isolated native replay. Only authenticated route metadata, transport sequence
// and the utterance enter receive(). The Python observer scores the trace later.
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {controller,digest} from './pacs-round10.mjs';

const conversation=[
  '把项目简报整理成一份周报，先给我看草稿。',
  '到哪儿了？',
  '第二项我刚才说错了，改成待核对。其他不变。',
  '先别发，内容可以接着整理。',
  '等一下，先替我算一下 128 × 37。',
  '接着刚才的。',
  '先放放，我晚点再说。',
  '恢复刚才的周报。',
  '这份周报算了，已经做好的留着。',
  '继续。'
];

// Model substitute for a single bounded transformation. It consumes the
// native tool response, not the test script or an expected draft.
function compose(history) {
  const reply=JSON.parse(history).findLast(x=>x.role==='tool');
  assert.equal(reply.isError,false);
  const {brief,edits}=JSON.parse(reply.content[0].text);
  const rows=brief.split('\n').map(line=>line.replace(/^(\d+\. )(.+)$/u,
    (_,prefix,body)=>prefix+(edits[parseInt(prefix,10)]??body)));
  return [{name:'lab_write',body:['周报',...rows].join('\n')}];
}

export async function dialogue({make,plans,active,park,startChecks,end,message,slot,tools}) {
  const dir=mkdtempSync(join(process.cwd(),'conversation-'));
  const base=join(dir,'store'), source=join(dir,'brief');
  const material='1. 接口已核验\n2. 草稿完成';
  writeFileSync(source,material,{flag:'wx',mode:0o600});
  const peers=['wx','desktop'].map(peer=>[{}, {owner:'fixture',thread:'lab',peer}]);
  const c=controller(base,new Map(peers),{fresh:true,
    draft:{sha:digest(material),expires:Date.now()+60000}});
  const transcript=[],effects=[],settlements=[],delivered=new Set();
  let root,a,id,checks,tree,proofSeq=0,stale=0;
  const task=()=>c.inspect(id);
  const readback=()=>readdirSync(join(base,'versions')).sort().map((name,i)=>{
    assert.equal(name,id+'-v'+(i+1));
    const body=readFileSync(join(base,'versions',name),'utf8');
    return {version:i+1,sha:digest(body),body};
  });
  const files=()=>readback().map(({version,sha})=>({version,sha}));
  function deliver() {
    const n=c.claim(id);
    if (!n) return;
    assert.ok(!delivered.has(n.notificationId));
    delivered.add(n.notificationId);  // synthetic control receipt only
    assert.ok(c.ack(n.notificationId,n.attempt,n.peer));
    assert.equal(c.claim(id),null);
  }
  async function draft(text,snapshot,before) {
    let brief;
    active.set(a,(name,body)=>{
      if (name==='lab_read') {
        const t=task();
        if (body!=='brief'||t.stop||t.rev!==snapshot.rev) throw Error('stale read');
        brief=readFileSync(source,'utf8');
        assert.equal(digest(brief),digest(material));
        return JSON.stringify({brief,edits:t.edits??{}});
      }
      if (before) {
        // Even the right bytes must not pass on the prior revision.
        assert.equal(c.reserveDraft(id,before.rev,body,brief),null);
        stale++;
      }
      const ticket=c.reserveDraft(id,snapshot.rev,body,brief);
      const saved=!!ticket&&c.publish(ticket,body);
      effects.push({name,rev:snapshot.rev,saved,sha:digest(body)});
      return saved?'saved':'blocked';
    });
    plans.set(id,[[{name:'lab_read',body:'brief'}],compose]);
    a.followup(message(text));
    await a.whenIdle();
    assert.equal(end(a),'completed');
    assert.equal(task().saved.length,snapshot.saved.length+1);
  }
  async function resume() {
    const snapshot=task();
    active.set(a,Object.assign((name,body)=>{
      const t=task();
      if (name!=='lab_read'||body!=='checkpoint'||t.stop||t.rev!==snapshot.rev)
        throw Error('stale checkpoint');
      const doc=readback().at(-1);
      assert.deepEqual({version:doc.version,sha:doc.sha},t.saved.at(-1));
      return JSON.stringify({doc,next:t.next,noSend:t.noSend,noWrite:t.noWrite});
    },{readOnly:true}));
    const history=await park(a,snapshot.next);
    const reply=history.findLast(x=>x.role==='tool');
    assert.equal(reply.isError,false);
    const checkpoint=JSON.parse(reply.content[0].text);
    assert.deepEqual(checkpoint.doc,readback().at(-1));
    assert.equal(checkpoint.next,snapshot.next);
    return checkpoint.doc.version;
  }
  function observe() {
    const t=task();
    const proof={source:'observer',instance:t.instance,generation:t.generation,seq:++proofSeq,
      terminal:a.status==='idle'&&end(a)==='aborted'&&(!checks||checks.terminal()),
      empty:!a.inbox.hasPending&&(!checks||checks.empty()),files:files()};
    const result=c.evidence(id,proof);
    settlements.push({terminal:proof.terminal,empty:proof.empty,result});
    assert.equal(result,proof.terminal&&proof.empty?'stopped-with-effects':'stopping');
  }
  try {
    for (const [index,text] of conversation.entries()) {
      const [token,{peer}]=peers[index%peers.length];
      let resumed=null;
      const before=id&&task(), prior=slot();
      const r=c.receive(token,String(index+1),text);
      if (!root) {
        id=r.id; root=await make(id); a=root.agent;
      }
      const t=task(), state=t.state;
      deliver();
      // Intake and fencing happen before waiting for the native stream to yield.
      if (prior.busy && t.rev!==before.rev) {
        a.cancel({kind:'user'},{keepInbox:true});
        await a.whenIdle();
        assert.equal(end(a),'aborted');
        assert.ok(!slot().busy&&!a.inbox.hasPending);
      }
      if (t.stop&&!t.done) {
        observe();
        if (checks) tree=await checks.drain(observe);
        observe();
        assert.equal(c.reserveDraft(id,t.rev,'v3',material),null);
      } else if (!t.stop) {
        if (['waiting-model','revising'].includes(state)) await draft(text,t,before);
        if (state==='saved'&&before?.state==='paused') checks=await startChecks(a);
        if (task().state==='saved'&&!slot().busy) resumed=await resume();
      }
      deliver();
      const done=task(), ledger=c.notifications(id);
      assert.deepEqual(files(),done.saved);
      assert.equal(ledger.at(-1).notificationId,done.outbox.notificationId);
      assert.equal(done.state,done.outbox.state);
      assert.deepEqual(done.previewed,[]);
      assert.ok(!done.outbox.answer.includes(material));
      transcript.push({peer,text,resumed,response:r.answer,received:r.state,state:done.outbox.state,
        receipt:done.outbox.answer,focus:done.focus,next:done.next,rev:done.rev,
        noWrite:!!done.noWrite,noSend:!!done.noSend,files:files(),prior,slot:slot(),
        notifications:ledger.length,delivery:done.outbox.delivery,delivered:delivered.size});
    }
    assert.equal(stale,1);
    assert.ok(checks.terminal() && checks.empty() && !slot().busy);
    console.log(JSON.stringify({host:process.pid,source:'conversation',id,dir,tools:tools.schemas(a).length,
      transcript,tree,effects,settlements,stale,documents:readback(),result:task().outbox}));
  } finally {
    c.close();
    active.delete(a);
    await root?.dispose();
  }
}
