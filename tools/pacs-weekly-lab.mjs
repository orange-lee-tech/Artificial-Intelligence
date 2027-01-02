// Runs inside the existing isolated DSH loop. The fixture deliberately keeps
// one adapter stream open. No prompt, model output or tool can consent.
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {controller,digest} from './pacs-round10.mjs';
import {source,renderDraft} from './pacs-weekly.mjs';

export async function weekly({make,plans,active,startChecks,end,message,slot}) {
  const dir=mkdtempSync(join(process.cwd(),'weekly-')), base=join(dir,'store');
  const brief=join(dir,'brief'), input=source('A');
  writeFileSync(brief,input,{flag:'wx',mode:0o600});
  const peers=['wx','desktop'].map(peer=>[{}, {owner:'fixture',thread:'lab',peer}]);
  const c=controller(base,new Map(peers),{fresh:true});
  const timeline=[], start=performance.now();
  let id,serial=0;
  const inspect=()=>c.inspect(id);
  function record(event,data) {
    timeline.push({event,at:Date.now(),elapsed:performance.now()-start,...data});
  }
  function deliver() {
    const n=c.claim(id);
    if (!n) return;
    assert.ok(!/订单|核对耗时|\[A\d\]/u.test(n.answer));
    assert.ok(c.ack(n.notificationId,n.attempt,n.peer));
    record('ack',{answer:n.answer,version:n.version,ackAt:inspect().outbox.ackAt});
  }
  function post(text,expected) {
    const receivedAt=Date.now(), at=performance.now();
    const r=c.receive(peers[serial%2][0],String(++serial),text);
    const ms=performance.now()-at;
    id??=r.id;
    assert.equal(r.state,expected,text);
    assert.equal(r.id,id);
    const t=inspect();
    assert.ok(t.noSend&&!t.previewed.length);
    record('input',{text,answer:r.answer,receivedAt,depositedAt:r.depositedAt,answeredAt:r.answeredAt,
      ms,rev:t.rev,state:r.state,files:t.saved.length});
    deliver();
    return t;
  }
  const initial=post('请整理项目简报，起草周报，列出本周变化、待核实事项和来源行，先别发。','waiting-model');
  const root=await make(id), a=root.agent;
  const files=()=>readdirSync(join(base,'versions')).sort().map((f,i)=>{
    assert.equal(f,id+'-v'+(i+1));
    return {version:i+1,sha:digest(readFileSync(join(base,'versions',f)))};
  });
  const stage=(snapshot,step,sha)=>{
    assert.ok(c.progress(id,snapshot,step,sha),step);
    deliver();
  };
  async function draft(snapshot,slow=false) {
    const ready=Promise.withResolvers(), release=Promise.withResolvers();
    let ticket;
    stage(snapshot,'connected');
    active.set(a,(name,body)=>{
      if (name==='lab_read') {
        assert.equal(body,'brief');
        assert.equal(inspect().rev,snapshot.rev);
        return JSON.stringify({brief:readFileSync(brief,'utf8'),edits:snapshot.edits});
      }
      assert.equal(name,'lab_write');
      assert.ok(c.publish(ticket,body));
      return 'saved';
    });
    plans.set(id,[[{name:'lab_read',body:'brief'}],async history=>{
      const read=JSON.parse(history).findLast(x=>x.role==='tool');
      assert.equal(read.isError,false);
      const data=JSON.parse(read.content[0].text);
      ready.resolve();
      await release.promise;
      return [{name:'lab_write',body:renderDraft(data.brief,data.edits)}];
    }]);
    a.followup(message('核对本周简报'));
    await Promise.race([ready.promise,a.whenIdle().then(()=>{throw Error('stream ended');})]);
    stage(snapshot,'working');
    if (slow) {
      const began=performance.now(), prior=slot().streams;
      let next=1000;
      while (performance.now()-began<62000) {
        await delay(250);
        assert.ok(slot().busy&&slot().streams===prior&&a.status==='running');
        assert.ok(c.progress(id,snapshot,'heartbeat'));
        c.tick(); deliver();
        if (performance.now()-began>=next) {
          const q=post('到哪儿了？','query');
          assert.equal(q.rev,snapshot.rev);
          assert.ok(!q.grant&&q.phase==='working');
          next+=4000;
        }
      }
      record('wait',{duration:performance.now()-began});
    }
    // A separate fixture owner checks the exact input, revision and body.
    const body=renderDraft(input,snapshot.edits);
    stage(snapshot,'proposed',digest(body));
    assert.equal(c.reserve(id,body),null);
    assert.ok(c.confirm(peers[1][0],id,{generation:snapshot.generation,rev:snapshot.rev,
      version:snapshot.saved.length+1,body,expires:Date.now()+10000}));
    ticket=c.reserve(id,body);
    assert.ok(ticket);
    record('fixture-consent',{version:snapshot.saved.length+1,sha:digest(body)});
    release.resolve();
    await a.whenIdle();
    assert.equal(end(a),'completed');
    assert.deepEqual(files(),[...snapshot.saved,{version:snapshot.saved.length+1,sha:digest(body)}]);
    deliver();
  }
  try {
    await draft(initial,true);
    const correction=post('第二项改为订单导出待复审。','revising');
    assert.ok(!c.progress(id,initial,'proposed',digest(renderDraft(input))));
    post('等一下，先替我算一下 128 × 37。','answer');
    post('接着刚才的。','revising');
    post('先暂停一下。','paused');
    const resumed=post('恢复刚才的周报。','revising');
    assert.deepEqual(resumed.edits,correction.edits);
    await draft(resumed);
    const third=post('第一项改为耗时待复查。','revising');
    const checks=await startChecks(a), pending=Promise.withResolvers();
    stage(third,'connected');
    plans.set(id,[pending]); a.followup(message('准备第三版'));
    await pending.promise;
    stage(third,'working');
    const before=files();
    const stop=post('这份周报算了，做好的留着。','stopping');
    assert.ok(!c.progress(id,third,'proposed',digest(renderDraft(input,third.edits))));
    let seq=0;
    function observe() {
      const terminal=a.status==='idle'&&end(a)==='aborted'&&checks.terminal();
      const empty=!a.inbox.hasPending&&checks.empty();
      const result=c.evidence(id,{source:'observer',instance:stop.instance,generation:stop.generation,
        seq:++seq,terminal,empty,files:files()});
      assert.equal(result,terminal&&empty?'stopped-with-effects':'stopping');
      record('proof',{result,terminal,empty});
    }
    observe();
    a.cancel({kind:'user'},{keepInbox:true}); await a.whenIdle();
    await checks.drain(observe);
    observe(); deliver();
    assert.equal(inspect().done,true);
    post('继续。','closed');
    assert.deepEqual(files(),before);
    assert.ok(!slot().busy);
    console.log(JSON.stringify({host:process.pid,source:'weekly',id,dir,timeline,files:files()}));
  } finally {
    active.delete(a); c.close(); await root.dispose();
  }
}
