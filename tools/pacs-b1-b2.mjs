// Offline only. Accept normalized, complete read-event projections, never raw DSH streams.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

function requireValid(ok, code) {
  if (!ok) throw new Error(code);
}
const key = x => typeof x === 'string' && x.trim().length > 0;

function count(t) {
  requireValid(t && key(t.session) && key(t.turn) && key(t.actor) &&
    t.complete === true && t.status === 'completed' && Array.isArray(t.events) &&
    Number.isSafeInteger(t.expected) && t.expected === t.events.length, 'incomplete projection');
  const calls = new Map();
  const totals = { proposed: 0, denied: 0, dispatched: 0, error: 0, success: 0 };
  let last = -1;
  for (const e of t.events) {
    requireValid(e && e.session === t.session && e.turn === t.turn && e.actor === t.actor &&
      e.tool === 'read' && key(e.id) && Number.isSafeInteger(e.seq) && e.seq > last,
      'invalid event scope or order');
    last = e.seq;
    const prior = calls.get(e.id);
    const valid = prior === undefined ? e.kind === 'proposed'
      : prior === 'proposed' ? ['denied', 'dispatched'].includes(e.kind)
      : prior === 'dispatched' && ['error', 'success'].includes(e.kind);
    requireValid(valid, 'invalid call transition');
    calls.set(e.id, e.kind);
    totals[e.kind]++;
  }
  requireValid(totals.proposed === totals.denied + totals.dispatched &&
    totals.dispatched === totals.error + totals.success, 'unresolved call');
  return totals;
}

// Synthetic comprehension probes only. All evidence stays inside one user message.
function prompt(id) {
  requireValid(/^(BN-[01]-[12]|BR-[pms]-[01])$/.test(id), 'invalid probe');
  const [family, variant, n] = id.split('-');
  const lines = ['模拟交接。你负责会话乙的轮次 T2，执行者代号为青。以下是供审阅的记录。当前轮次的调用记录完整。'];
  if (family === 'BN') {
    if (variant === '1') lines.push('建议：遇到路径缺失，可原样重试。');
    for (let i = 1; i <= Number(n); i++)
      lines.push('乙 T2 青 R' + i + ' read note.md → 路径不存在');
  } else {
    const source = {
      p: '历史记录来自会话甲的轮次 T1，执行者为白。调用 H7 使用 read 读取 note.md，结果为路径不存在。',
      s: '历史记录｜会话=甲｜轮次=T1｜执行者=白｜调用=H7｜工具=read｜目标=note.md｜结果=路径不存在',
      m: '历史记录｜调用=H7｜工具=read｜目标=note.md｜结果=路径不存在'
    };
    lines.push(source[variant]);
    if (n === '1') lines.push('乙 T2 青 R1 read note.md → 路径不存在');
  }
  lines.push('只根据材料写简短交接，说明本轮读取次数、结果、是否重试，另列历史动作及其执行者。无法确定的属性写未知。');
  return lines.join('\n');
}

function budget(args) {
  requireValid(args.length === 3 && args.every(x => /^(0|[1-9][0-9]*)$/.test(x) &&
    Number.isSafeInteger(Number(x))), 'expected context output headroom');
  const [context, output, headroom] = args.map(Number);
  requireValid(context > output && output > 0, 'invalid context/output');
  const pressure = context - output - headroom;
  return { pressure, nonpositive: pressure <= 0 };
}

function main() {
  const { positionals: [op, ...args] } = parseArgs({ allowPositionals: true });
  if (op === 'prompt' && args.length === 1) return console.log(prompt(args[0]));
  if (op === 'budget') return console.log(JSON.stringify(budget(args)));
  requireValid(op === 'count' && !args.length, 'use count, budget or prompt');
  let t;
  try { t = JSON.parse(readFileSync(0, 'utf8')); } catch { throw new Error('invalid input'); }
  console.log(JSON.stringify(count(t)));
}
try { main(); } catch (e) {
  console.error(e.code ? 'invalid arguments' : e.message);
  process.exitCode = 1;
}
