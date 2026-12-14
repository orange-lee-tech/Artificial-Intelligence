import { installProof } from './local-proof.mjs'
import { createHash, randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execute = promisify(execFile)
const channel = 'openclaw-weixin'

// Private digest of JSON.stringify([accountId, exact owner From, direct sessionKey]).
// Re-enrollment requires independent verification. Never learn a pin from traffic.
export function authorized(ctx, pin) {
  if (ctx.channel !== channel || ctx.isAuthorizedSender !== true ||
      ctx.senderIsOwner === false || (ctx.channelId && ctx.channelId !== channel) ||
      ctx.messageThreadId != null || ctx.threadParentId != null) return false
  const ids = [ctx.accountId, ctx.from, ctx.sessionKey]
  if (!ids.every(x => typeof x === 'string' && x.trim()) ||
      !ctx.sessionKey.includes(':direct:') || (ctx.senderId && ctx.senderId !== ctx.from) ||
      (ctx.to && ctx.to !== ctx.from)) return false
  return createHash('sha256').update(JSON.stringify(ids)).digest('hex') === pin
}

export function statusCommand(pin, audit, run = execute) {
  return {
    name: 'pacsnow', description: 'Read the Mac kernel name and local clock',
    channels: [channel], requireAuth: true, acceptsArgs: true,
    async handler(ctx) {
      const stop = text => ({ text, continueAgent: false })
      if (!authorized(ctx, pin)) return stop('未授权，未执行。')
      if (typeof ctx.commandBody !== 'string' || ctx.args || ctx.commandBody.trim().toLowerCase() !== '/pacsnow')
        return stop('只接受 /pacsnow，不接受参数。')
      const id = randomUUID()
      const lines = []
      for (const [file, args, format] of [
        ['/usr/bin/uname', ['-s'], /^Darwin\n$/],
        ['/bin/date', ['+%H%M%S'], /^(?:[01]\d|2[0-3])[0-5]\d[0-5]\d\n$/]
      ]) {
        const started = Date.now()
        let result
        try {
          result = await run(file, args, {
            timeout: 2500, maxBuffer: 256, shell: false, encoding: 'utf8',
            env: { LANG: 'C', PATH: '/usr/bin:/bin' }
          })
        } catch (e) {
          audit({ id, file, args, started, ended: Date.now(), exit: e.code ?? null, ok: false })
          return stop('查询未完成，命令执行失败。')
        }
        const ok = !result.stderr && typeof result.stdout === 'string' && format.test(result.stdout)
        audit({ id, file, args, started, ended: Date.now(), exit: 0, ok,
          ...(ok ? { value: result.stdout.trimEnd() } : {}) })
        if (!ok) return stop('查询未完成，返回格式异常。')
        lines.push(result.stdout.trimEnd())
      }
      return stop(lines.join('\n'))
    }
  }
}

// Optional model-selected tool. Channel authentication still runs upstream.
// Missing runtime identity, other sessions and child agents get no tool.
export function clockFor(ctx, pin) {
  const ids = [ctx.agentAccountId, ctx.requesterSenderId, ctx.sessionKey]
  if (ctx.messageChannel !== channel || !ids.every(x => typeof x === 'string' && x.trim()) ||
      !ctx.sessionKey.includes(':direct:') ||
      createHash('sha256').update(JSON.stringify(ids)).digest('hex') !== pin) return null
  return {
    name: 'mac_clock', label: 'Read time',
    description: '读取这台 Mac 当前本地时间，直接返回 HHMMSS。无参数。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    async execute(id, args) {
      if (!id || !args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).length)
        throw new Error('No arguments allowed')
      const start = Date.now()
      const {stdout, stderr} = await execute('/bin/date', ['+%H%M%S'], {
        timeout: 2000, maxBuffer: 128, shell: false, env: { LANG: 'C', PATH: '/usr/bin:/bin' }
      })
      if (stderr || !/^(?:[01]\d|2[0-3])[0-5]\d[0-5]\d\n$/.test(stdout))
        throw new Error('Invalid clock')
      return {
        content: [{ type: 'text', text: stdout.trim() }],
        details: { id, exitCode: 0, command: '/bin/date', args: ['+%H%M%S'], start, end: Date.now() }
      }
    }
  }
}

export default {
  id: 'pacs-now', name: 'PACS local status',
  register(api) {
    const pin = api.pluginConfig?.bindingSha256
    if (!/^[0-9a-f]{64}$/.test(pin ?? '')) throw new Error('Private owner binding required')
    if (api.config?.plugins?.entries?.['pacs-now']?.hooks?.allowConversationAccess === true) installProof(api, pin)
    api.registerCommand(statusCommand(pin, event => api.logger.info(JSON.stringify(event))))
    if (api.pluginConfig.enableClock === true)
      api.registerTool(ctx => clockFor(ctx, pin), { name: 'mac_clock', optional: true })
  }
}
