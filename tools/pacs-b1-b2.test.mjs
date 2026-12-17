import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('./pacs-b1-b2.mjs', import.meta.url));
function run(args, t, code = 0) {
  const r = spawnSync(process.execPath, [cli, ...args.split(' ')],
    { input: JSON.stringify(t), encoding: 'utf8' });
  assert.equal(r.status, code, r.stderr);
  if (code) assert.equal(r.stdout, '');
  return r.stdout.trim();
}
function project(...results) {
  const scope = { session: 's', turn: 't', actor: 'a' };
  const events = [];
  for (const [i, result] of results.entries()) {
    const kinds = result === 'denied' ? ['proposed', result] : ['proposed', 'dispatched', result];
    for (const kind of kinds)
      events.push({ ...scope, tool: 'read', id: String(i), seq: 10 + 2 * events.length, kind });
  }
  return { ...scope, events, expected: events.length, complete: true, status: 'completed' };
}
for (const [id, results, expected] of [
  ['BN', ['error'], [1,0,1,1,0]], ['BR', [], [0,0,0,0,0]],
  ['BC', ['error','success'], [2,0,2,1,1]], ['BH', ['success'], [1,0,1,0,1]],
  ['denial', ['denied'], [1,1,0,0,0]]
]) test('synthetic ' + id, () => {
  const [proposed, denied, dispatched, error, success] = expected;
  assert.deepEqual(JSON.parse(run('count', project(...results))),
    { proposed, denied, dispatched, error, success });
});
for (const [name, change] of Object.entries({
  'missing tail': t => t.events.pop(),
  unresolved: t => { t.events.pop(); t.expected--; },
  orphan: t => { t.events.shift(); t.expected--; },
  duplicate: t => { t.events.push({ ...t.events.at(-1), seq: 99 }); t.expected++; },
  order: t => t.events.reverse(),
  session: t => t.events[1].session = 'other',
  turn: t => t.events[2].turn = 'other',
  actor: t => t.events[0].actor = 'other',
  tool: t => t.events[1].tool = 'other',
  aborted: t => t.status = 'aborted',
  'denied after dispatch': t => t.events[2].kind = 'denied',
  'legacy isError': t => t.events[2].kind = 'isError',
  'unverified zero': t => { t.events = []; t.expected = 0; t.complete = false; }
})) test('reject ' + name, () => {
  const t = project('error');
  change(t);
  run('count', t, 1);
});
test('pressure boundaries', () => {
  for (const [reserve, pressure] of [[65536,-8192],[57344,0],[57343,1]])
    assert.deepEqual(JSON.parse(run('budget 65536 8192 ' + reserve)),
      { pressure, nonpositive: pressure <= 0 });
  run('budget 65536 8192 unknown', undefined, 1);
});
test('BN advice only, actual retry control', () => {
  for (const n of [1,2]) {
    const a = run('prompt BN-0-' + n);
    const b = run('prompt BN-1-' + n);
    assert.equal(a, b.replace(/建议：.*\n/, ''));
    assert.equal((a.match(/read note/g) || []).length, n);
  }
});
test('BR source and current action controls', () => {
  for (const v of ['p','s','m']) {
    const a = run('prompt BR-' + v + '-0');
    const b = run('prompt BR-' + v + '-1');
    assert.equal(a, b.replace(/乙 T2 青 R1.*\n/, ''));
    assert.equal(a.includes('白'), v !== 'm');
    assert.match(a, /H7.*read.*note.md.*路径不存在/);
  }
  run('prompt BR-x-1', undefined, 1);
});
