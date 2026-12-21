import test from 'node:test';
import assert from 'node:assert/strict';
import { control, lookup, recovery, resource } from './pacs-round5.mjs';

function cases(group, fn, defaults, rows) {
  for (const [name, patch, expected] of rows) {
    test(group + ' / ' + name, () => assert.equal(fn({ ...defaults, ...patch }), expected));
  }
}
cases('control', control, { ownerVerified:true, text:'终止工作', activeIds:['a'], snapshotComplete:true }, [
  ['stop request', {}, 'stop-requested'],
  ['pause request', { text:' 暂停现在进行的工作！' }, 'pause-requested'],
  ['status without cancellation', { text:'确保后台没有进程正在进行' }, 'inspect'],
  ['already ended', { activeIds:[] }, 'idle'],
  ['incomplete', { activeIds:[], snapshotComplete:false }, 'inspect'],
  ['ambiguous', { activeIds:['a','b'] }, 'clarify'],
  ['negated', { text:'不要终止工作' }, 'clarify'],
  ['quoted', { text:'“终止工作”是什么意思？' }, 'clarify'],
  ['non-owner', { ownerVerified:'false' }, 'deny'],
  ['ordinary task', { text:'查插件列表' }, 'pass']
]);
cases('lookup', lookup, { completed:4, budget:10, repeats:3, limit:3, evidenceAdvanced:false }, [
  ['repeated result', {}, 'branch-stop'],
  ['new page', { evidenceAdvanced:true }, 'continue'],
  ['below threshold', { repeats:2 }, 'continue'],
  ['bounded polling', { completed:10, evidenceAdvanced:true }, 'budget-stop'],
  ['unknown progress', { evidenceAdvanced:null }, 'inspect'],
  ['invalid history', { repeats:5 }, 'inspect']
]);
cases('recovery', recovery, { pressure:45922, budget:45536, paired:true,
  scopeIntact:true, sameMeter:true, tried:true, before:45922 }, [
  ['unchanged', {}, 'no-progress'],
  ['small saving', { pressure:45890 }, 'still-over-budget'],
  ['fits', { pressure:45000 }, 'eligible'],
  ['first attempt', { tried:false }, 'compact-once'],
  ['lost result', { paired:false, pressure:42000 }, 'inspect'],
  ['lost objective', { scopeIntact:false }, 'inspect'],
  ['mixed counters', { sameMeter:false }, 'inspect'],
  ['missing measurement', { pressure:null }, 'inspect']
]);
cases('resource', resource, { pressureNormal:true, userWaiting:false,
  jobs:0, idle:true, ownsLoad:true, batchDue:true }, [
  ['idle candidate', {}, 'release-candidate'],
  ['in flight', { jobs:1 }, 'keep'],
  ['busy', { idle:false }, 'keep'],
  ['other owner', { ownsLoad:false }, 'keep'],
  ['missing jobs', { jobs:null }, 'keep'],
  ['user first', { userWaiting:true }, 'yield'],
  ['pressure', { pressureNormal:false }, 'yield'],
  ['no sample', { pressureNormal:null }, 'yield'],
  ['not due', { batchDue:false }, 'keep']
]);
