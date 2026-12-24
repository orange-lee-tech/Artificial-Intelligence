// Isolated, in-memory candidates. Only plain fixture data crosses this boundary.
// No channel, command dispatch, storage, model, scheduler or unload operations.
import { createHash } from 'node:crypto';
import { control, lookup, recovery, resource } from './pacs-round5.mjs';

const id = x => typeof x === 'string' && x.trim().length > 0;
const count = x => Number.isSafeInteger(x) && x >= 0;
const uniqueIds = xs => Array.isArray(xs) && xs.every(id) && new Set(xs).size === xs.length;
const scope = s => [s.actor, s.session, s.task, s.turn, s.version];
const scoped = s => scope(s).every(id);
const key = xs => JSON.stringify(xs);
const same = (a, b) => key(scope(a)) === key(scope(b));
const active = new Set(['running', 'waiting-approval', 'paused']);
const terminal = new Set(['done', 'failed', 'cancelled']);
const reply = (state, fields = {}) => ({ state, ...fields });

// One synchronous writer per target. Adapters supply authenticated facts, not chat assertions.
export class TaskControls {
  #state;
  #events = new Map();
  #native;
  #pending;
  constructor(snapshot, nativeAbort) {
    if (!scoped(snapshot) || !count(snapshot.rev) || typeof nativeAbort !== 'function')
      throw new TypeError('Missing scope, revision or native matcher');
    this.#state = structuredClone(snapshot);
    this.#native = nativeAbort;
    const { journal } = this.#state;
    if (journal !== undefined) {
      const { pending, events } = journal;
      if (!Array.isArray(events) || !events.every(row => Array.isArray(row) &&
          row.length === 2 && row.every(id)) || !uniqueIds(events.map(row => row[0])))
        throw new Error('Invalid event journal');
      this.#events = new Map(events);
      if (pending !== null) {
        if (!this.#events.has(pending.event) || !['paused','cancelled'].includes(pending.result) ||
            !active.has(snapshot.status) || !uniqueIds(pending.targets) ||
            key(pending.targets) !== key([snapshot.task,...snapshot.children]))
          throw new Error('Invalid pending control');
        this.#pending = pending;
      }
      delete this.#state.journal;
    }
  }
  get snapshot() {
    const copy = structuredClone(this.#state);
    if (this.#events.size) copy.journal = structuredClone({
      events: [...this.#events], pending: this.#pending ?? null
    });
    return copy;
  }

  receive(e) {
    const s = this.#state;
    if (e.ownerVerified !== true || !scoped(e) || !same(s, e)) return reply('deny');
    if (!id(e.event) || !id(e.evidence) || !count(e.rev)) return reply('unknown');
    const signature = createHash('sha256').update(key([e.kind, e.text, e.rev, e.parent, e.approval, e.request, e.result,
      e.confirmed, e.evidence, e.complete, e.settled])).digest('hex');
    if (this.#events.has(e.event))
      return reply(this.#events.get(e.event) === signature ? 'duplicate' : 'event-conflict');
    if (s.rev !== e.rev) return reply('stale');
    this.#events.set(e.event, signature);
    if (e.complete !== true || s.complete !== true || !uniqueIds(s.activeIds) ||
        !uniqueIds(s.children) || !id(s.evidence) ||
        (!active.has(s.status) && !terminal.has(s.status))) return reply('unknown');

    if (e.kind === 'approval-timeout') {
      if (terminal.has(s.status) || this.#pending) return reply('closed');
      if (e.parent !== s.task || !id(e.approval) || s.approval !== e.approval ||
          s.status !== 'waiting-approval') return reply('unknown');
      // Never convert a denial into a new agent turn.
      s.status = 'failed';
      s.rev++;
      s.evidence = e.evidence;
      s.activeIds = s.activeIds.filter(t => t !== s.task);
      return reply('timeout-recorded', { rev: s.rev });
    }
    if (e.kind === 'receipt') {
      const p = this.#pending;
      if (!p || e.request !== p.event || e.confirmed !== true ||
          e.result !== p.result || !uniqueIds(e.settled) ||
          e.settled.length !== p.targets.length || !p.targets.every(t => e.settled.includes(t)))
        return reply('unconfirmed');
      s.status = p.result;
      s.rev++;
      s.evidence = e.evidence;
      if (s.status === 'cancelled') {
        s.activeIds = [];
        s.children = [];
      }
      this.#pending = undefined;
      return reply(s.status, { rev: s.rev });
    }
    if (e.kind !== 'message' || !id(e.text)) return reply('clarify');
    // Do not treat quoted text as a native control after stripping punctuation.
    if (/^[“"'「『‘]/u.test(e.text.trim()) && /stop|暂停|终止|停止|取消/i.test(e.text))
      return reply('clarify');
    const native = this.#native(e.text) === true;
    if (!native && /(?:^|[^a-z])(?:stop|abort|halt|pause|cancel)(?:$|[^a-z])|停下来/iu.test(e.text))
      return reply('clarify');
    if (terminal.has(s.status) && (s.activeIds.length || s.children.length)) return reply('unknown');
    if (active.has(s.status) && (!s.activeIds.includes(s.task) || s.children.includes(s.task)))
      return reply('unknown');
    const intent = control({ ownerVerified: true, text: native ? '终止工作' : e.text,
      activeIds: s.activeIds, snapshotComplete: true });
    if (intent === 'inspect') return reply('status', {
      status: s.status, tasks: [...s.activeIds], children: [...s.children],
      pending: this.#pending?.event, evidence: s.evidence, rev: s.rev
    });
    if (intent === 'clarify') return reply(intent);
    const escalate = this.#pending?.result === 'paused' && intent === 'stop-requested';
    if (this.#pending && !escalate) return reply('pending', { request: this.#pending.event });
    if (terminal.has(s.status)) return reply('idle');
    if (intent === 'pass') return reply(s.status === 'paused' ? 'already-paused' : 'pass');
    if (s.activeIds.length !== 1 || s.activeIds[0] !== s.task) return reply('unknown');
    const pause = intent === 'pause-requested';
    if (pause && s.status === 'paused') return reply('already-paused');
    if (!pause && intent !== 'stop-requested') return reply('unknown');
    this.#pending = { event: e.event, result: pause ? 'paused' : 'cancelled',
      targets: [s.task, ...s.children] };
    s.rev++;
    return reply(intent, { native, targets: [...this.#pending.targets], rev: s.rev });
  }
}

// The only way to reach ordinary assembly is an explicit pass.
export function route(writer, event, ordinary) {
  const decision = writer.receive(event);
  return decision.state === 'pass' ? ordinary() : decision;
}

// A read-only inventory adapter. No shell syntax is interpreted. Canonicalize only
// known presentation fields and order-insensitive filters, never arbitrary commands.
function semanticArgs(a) {
  if (!a || !uniqueIds(a.filters) || !id(a.query) || !id(a.cursor) ||
      Object.keys(a).some(k => !['filters','query','cursor','display'].includes(k))) return;
  return [a.query.trim(), [...a.filters].sort(), a.cursor];
}

export class BranchProgress {
  #history = new Map();
  constructor({ budget, limit, crossTurn = false }) {
    if (!count(budget) || !budget || !count(limit) || !limit) throw new TypeError('Invalid limits');
    this.budget = budget;
    this.crossTurn = crossTurn === true;
    this.limit = limit;
    Object.freeze(this);
  }
  observe(e) {
    const params = semanticArgs(e.params);
    if (!scoped(e) || ![e.branch, e.objective, e.target, e.action, e.event, e.result,
        e.evidence].every(id) || e.complete !== true || !params || !count(e.rev) ||
        !uniqueIds(e.newFacts) || !count(e.position)) return reply('inspect');
    const group = this.crossTurn ? [e.actor,e.session,e.task,e.version] : scope(e);
    const k = key([...group, e.branch, e.objective, e.target]);
    const h = this.#history.get(k) ?? { calls: new Set(), facts: new Set(), patterns: new Set(),
      rev: -1, position: -1, repeats: 0 };
    if (h.stop) return reply(h.stop, { last: h.last });
    if (h.calls.has(e.event)) return reply('duplicate');
    if (e.rev <= h.rev) return reply('stale');
    const pattern = key([e.action, params, e.result]);
    const advanced = e.newFacts.some(x => !h.facts.has(x)) || e.position > h.position;
    if (advanced) {
      h.repeats = 0;
      h.patterns.clear();
      h.last = e.evidence;
      h.position = Math.max(h.position, e.position);
      e.newFacts.forEach(x => h.facts.add(x));
    } else if (h.patterns.has(pattern)) h.repeats++;
    h.patterns.add(pattern);
    h.calls.add(e.event);
    h.rev = e.rev;
    const decision = lookup({ completed: h.calls.size, budget: this.budget, repeats: h.repeats,
      limit: this.limit, evidenceAdvanced: advanced });
    if (decision.endsWith('-stop')) h.stop = decision;
    this.#history.set(k, h);
    return reply(decision, { last: h.last, completed: h.calls.size, repeats: h.repeats });
  }
}

// A pair is an atomic unit. Repeated completed observations may share a summary,
// while unresolved observations and distinct results remain available verbatim.
function validPairs(pairs) {
  return Array.isArray(pairs) && pairs.every(p => p && [p.call, p.args, p.result, p.tool,
    p.evidence].every(id) && p.replyTo === p.call && typeof p.unresolved === 'boolean') &&
    uniqueIds(pairs.map(p => p.call));
}
export function assemble(request) {
  const { profile, goal, permissions, unresolved, required, documents, pairs, prompt, tools } = request;
  if (!['wechat','default'].includes(profile) || !id(goal) || !id(prompt) || !id(tools) ||
      !uniqueIds(permissions) || !permissions.length || !uniqueIds(unresolved) ||
      !uniqueIds(required) || !required.every(k => Object.hasOwn(documents ?? {}, k) && id(documents[k])) ||
      request.complete !== true || !validPairs(pairs)) return null;
  return structuredClone({ profile, goal, permissions, unresolved, tools, prompt, pairs,
    documents: required.map(k => [k, documents[k]]), summaries: [] });
}
function collapse(context) {
  const out = structuredClone(context);
  let last, summary;
  out.pairs = [];
  for (const p of context.pairs) {
    // Only adjacent, fully resolved, identical observations may be folded.
    // An intervening change, uncertainty or unresolved pair breaks the run.
    const fingerprint = key([p.tool, p.args, p.result]);
    if (p.unresolved || last !== fingerprint) {
      out.pairs.push(structuredClone(p));
      last = p.unresolved ? undefined : fingerprint;
      summary = { retained: p.call, references: [] };
    } else {
      if (!summary.references.length) out.summaries.push(summary);
      summary.references.push([p.call, p.evidence]);
    }
  }
  return out;
}

// The injected meter sees the entire candidate, including summary references.
// A second turn must see the committed checkpoint, never the unverified draft.
export function recover(request, measure, checkpoint) {
  const c = assemble(request);
  const events = [];
  const finish = (state, data = {}) => ({ state, events, controlsAvailable: true, ...data });
  if (!c) return finish('inspect');
  try {
    const before = structuredClone(measure(structuredClone(c)));
    const valid = x => x && id(x.meter) && x.complete === true && x.profile === c.profile &&
      count(x.budget) && x.budget > 0 && count(x.pressure);
    if (!valid(before)) return finish('inspect');
    const common = { budget: before.budget, paired: true, scopeIntact: true, sameMeter: true };
    const initial = recovery({ ...common, pressure: before.pressure, tried: false });
    if (initial === 'eligible') return finish(initial, { context: c, before });
    const draft = collapse(c);
    if (!draft.summaries.length) return finish('no-progress', { before });
    events.push('summary-start');
    const after = structuredClone(measure(structuredClone(draft)));
    if (!valid(after) || before.meter !== after.meter || before.budget !== after.budget)
      return finish('inspect');
    const state = recovery({ ...common, pressure: after.pressure, tried: true, before: before.pressure });
    if (state !== 'eligible') return finish(state, { before, after });
    const saved = checkpoint(structuredClone(draft));
    if (!saved || key(saved) !== key(draft)) return finish('checkpoint-unverified');
    events.push('summary-verified');
    return finish('eligible', { context: draft, before, after });
  } catch {
    return finish('inspect');
  }
}

// The lock and clock are simulated by the caller. No release handle is exposed.
export function recommendRelease(observed, { now, withLock }) {
  const eligible = s => s && id(s.load) && id(s.owner) && count(s.generation) &&
    s.boundary === true && s.complete === true && s.pending === 0 && s.slotCount === 1 &&
    count(s.at) && count(s.validUntil) && s.at <= now() && now() <= s.validUntil &&
    resource(s) === 'release-candidate';
  try {
    if (!eligible(observed)) return resource(observed ?? {}) === 'yield' ? 'yield' : 'keep';
    const identity = key([observed.load, observed.owner, observed.generation]);
    let checked = 'keep';
    let visits = 0;
    const decision = withLock((fresh, held) => {
      if (++visits !== 1 || held !== true) return 'keep';
      if (!eligible(fresh) || fresh.at < observed.at ||
          identity !== key([fresh.load, fresh.owner, fresh.generation])) checked = 'withdraw';
      else checked = 'release-candidate';
      return checked;
    });
    return visits === 1 && decision === checked ? checked : 'keep';
  } catch {
    return 'keep';
  }
}

// One isolated gate per active task. Only a newer, complete history revision
// can try recovery again. No wall-clock retry, fallback agent or implicit send.
export class TurnRecovery {
  #scope;
  #revision = -1;
  #busy = false;
  constructor(target) {
    if (!scoped(target) || !['wechat','default'].includes(target.profile))
      throw new TypeError('Missing recovery target');
    this.#scope = key([...scope(target),target.profile]);
  }
  attempt(request, measure, checkpoint) {
    const halt = state => ({state, events:[], controlsAvailable:true});
    if (!scoped(request) || this.#scope !== key([...scope(request), request.profile]) ||
        !count(request.historyRevision) || !id(request.evidence) || request.complete !== true)
      return halt('inspect');
    if (this.#busy || request.historyRevision <= this.#revision) return halt('reentry-blocked');
    this.#busy = true;
    this.#revision = request.historyRevision;
    try {
      return recover(request, measure, checkpoint);
    } finally {
      this.#busy = false;
    }
  }
}

// This check cannot turn a preflight estimate into a measured successful response.
export function outputRoom(input, window, outputCap) {
  if (![input,window,outputCap].every(count) || !window || !outputCap || input > window)
    return { state:'inspect' };
  const remaining = window - input;
  return { state: remaining < outputCap ? 'insufficient' : 'fits', remaining,
    deficit: Math.max(0, outputCap - remaining) };
}
