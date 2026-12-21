// Offline decision examples only. No dispatch, persistence, authentication or model calls.
const count = n => Number.isSafeInteger(n) && n >= 0;
const present = s => typeof s === 'string' && s.trim() !== '';

// Additional whole-message examples. Native controls retain precedence.
const phrases = new Map([
  ['终止工作', 'stop'], ['停止当前工作', 'stop'],
  ['暂停现在进行的工作', 'pause'], ['暂停当前工作', 'pause'],
  ['确保后台没有进程正在进行', 'status'], ['查看后台任务', 'status']
]);

export function control({ ownerVerified, text, activeIds, snapshotComplete }) {
  if (ownerVerified !== true) return 'deny';
  if (typeof text !== 'string') return 'clarify';
  const normalized = text.trim().replace(/[。！!]+$/u, '').trim();
  const intent = phrases.get(normalized);
  if (!intent) return /停止|终止|暂停|后台|取消/u.test(normalized) ? 'clarify' : 'pass';
  if (intent === 'status') return 'inspect';
  if (snapshotComplete !== true || !Array.isArray(activeIds) ||
      !activeIds.every(present)) return 'inspect';
  if (!activeIds.length) return 'idle';
  return activeIds.length === 1 ? intent + '-requested' : 'clarify';
}

// One branch, one objective/version. Semantic equivalence is supplied by the adapter.
export function lookup({ completed, budget, repeats, limit, evidenceAdvanced }) {
  if (![completed, budget, repeats, limit].every(count) || !limit || repeats > completed)
    return 'inspect';
  if (completed >= budget) return 'budget-stop';
  if (typeof evidenceAdvanced !== 'boolean') return 'inspect';
  return !evidenceAdvanced && repeats >= limit ? 'branch-stop' : 'continue';
}

// pressure and budget must come from the same full-request preflight meter.
export function recovery({ pressure, budget, paired, scopeIntact, tried, before, sameMeter }) {
  if (![pressure, budget].every(count) || !budget || paired !== true ||
      scopeIntact !== true || sameMeter !== true || typeof tried !== 'boolean') return 'inspect';
  if (pressure <= budget) return 'eligible';
  if (!tried) return 'compact-once';
  if (!count(before)) return 'inspect';
  return pressure >= before ? 'no-progress' : 'still-over-budget';
}

// A recommendation never unloads anything. Recheck ownership and in-flight work under lock.
export function resource({ pressureNormal, userWaiting, jobs, idle, ownsLoad, batchDue }) {
  if (pressureNormal !== true || userWaiting !== false) return 'yield';
  if (!count(jobs) || idle !== true || jobs > 0 || ownsLoad !== true) return 'keep';
  return batchDue === true ? 'release-candidate' : 'keep';
}
