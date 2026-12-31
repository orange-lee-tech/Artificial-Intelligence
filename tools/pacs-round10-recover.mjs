// Independent process. No Host, model or tool registration.
import assert from 'node:assert/strict';
import {controller} from './pacs-round10.mjs';
const [dir,id,delivery='check']=process.argv.slice(2), token={};
const c=controller(dir,new Map([[token,{owner:'fixture',thread:'lab',peer:'wx'}]]));
const t=c.inspect(id);
assert.equal(t.outbox.delivery,delivery);
assert.equal(t.outbox.state,'stopped-with-effects');
assert.equal(c.sending(id),false);
assert.equal(c.reserve(id,'retry'),null);
assert.equal(c.evidence(id,{...t.last}),t.outbox.state);
assert.equal(c.evidence(id,t.proofs[0]),t.outbox.state);
assert.deepEqual(c.inspect(id).outbox,t.outbox);
assert.equal(c.evidence(id,{...t.last,seq:t.last.seq+1,empty:false}),'review');
assert.equal(c.inspect(id).outbox.state,'review');
assert.deepEqual(c.notifications(id).at(-2),t.outbox);
assert.equal(c.receive(token,'query','/status',{number:t.number}).items[0].state,'review');
c.close();
console.log('PASS delivery reconciliation');
