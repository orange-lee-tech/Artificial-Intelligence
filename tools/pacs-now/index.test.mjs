import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {authorized, clockFor, statusCommand} from './index.mjs'

const ids = ['test-account', 'owner', 'agent:test:openclaw-weixin:direct:owner']
const pin = createHash('sha256').update(JSON.stringify(ids)).digest('hex')
const [accountId, from, sessionKey] = ids
const channel = 'openclaw-weixin'
const ctx = {accountId, from, sessionKey, channel, isAuthorizedSender: true, commandBody: '/pacsnow'}
const toolCtx = {agentAccountId: accountId, requesterSenderId: from, sessionKey, messageChannel: channel}

test('binding and authorization are both required', async () => {
  assert(authorized(ctx, pin))
  let calls = 0
  const cmd = statusCommand(pin, () => {}, async () => { calls++; throw Error() })
  for (const patch of [{from: 'other'}, {senderId: 'other'}, {accountId: ''}, {sessionKey: 'other'},
    {isAuthorizedSender: false}, {senderIsOwner: false}, {channel: 'other'}, {messageThreadId: 'thread'},
    {args: 'anything'}, {commandBody: '/pacsnow x'}]) {
    const r = await cmd.handler({...ctx, ...patch})
    assert.equal(r.continueAgent, false)
  }
  assert.equal(calls, 0)
  for (const k of Object.keys(toolCtx)) assert.equal(clockFor({...toolCtx, [k]: 'other'}, pin), null)
  const tool = clockFor(toolCtx, pin)
  for (const args of [null, [], 'x', {command:'x'}]) await assert.rejects(tool.execute('id', args))
})

test('fixed argv, correlated results and no partial success', async () => {
  const events = []
  for (const clock of ['131415\n','246060\n',null]) {
    const cmd = statusCommand(pin, event => events.push(event), async (file, args, opts) => {
      assert.equal(opts.shell, false)
      if (file === '/usr/bin/uname') {
        assert.deepEqual(args, ['-s'])
        return {stdout:'Darwin\n'}
      }
      assert.equal(file, '/bin/date')
      assert.deepEqual(args, ['+%H%M%S'])
      if (!clock) throw Error('failed')
      return {stdout: clock}
    })
    const r = await cmd.handler(ctx)
    assert.equal(r.continueAgent, false)
    if (clock === '131415\n') assert.equal(r.text,'Darwin\n131415')
    else assert(!r.text.includes('Darwin') && r.text.includes('未完成'))
    assert.equal(events.at(-1).id,events.at(-2).id)
  }
  assert.equal(events.length,6)
})

test('malformed command bodies fail closed before any host call', async () => {
  let calls = 0
  const cmd = statusCommand(pin, () => {}, async () => { calls++; throw Error() })
  for (const commandBody of [undefined, null, false, 1, {}, [], ['/pacsnow'],
    {trim: () => '/pacsnow'}, '', ' ', '/pacsnow\nextra', '/pacsnow\0']) {
    const r = await cmd.handler({...ctx, commandBody})
    assert.equal(r.continueAgent, false)
    assert.match(r.text, /不接受参数/)
  }
  assert.equal(calls, 0)
})
