// Independent process. No Host, model or tool registration.
import assert from 'node:assert/strict';
import {controller} from './pacs-round10.mjs';
const [dir,id]=process.argv.slice(2), token={};
const c=controller(dir,new Map([[token,{owner:'fixture',thread:'lab',peer:'wx'}]]));
const t=c.inspect(id);
assert.equal(t.outbox.delivery,'check');
assert.equal(t.outbox.state,'stopped-with-effects');
assert.equal(c.sending(id),false);
assert.equal(c.reserve(id,'retry'),null);
assert.equal(c.evidence(id,{...t.last,seq:1,terminal:false}),t.outbox.state);
assert.equal(c.evidence(id,{...t.last,seq:3,empty:false}),'review');
assert.equal(c.inspect(id).outbox.state,'review');
assert.equal(c.receive(token,'query','/status',{number:t.number}).items[0].state,'review');
c.close();
console.log('PASS delivery reconciliation');
