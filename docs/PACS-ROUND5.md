# PACS 第五批 · 1B / 2C｜Round 5 scope and architecture

2026-12-21 · [状态 / State](../CURRENT-STATE.md) · [工程日志 / Log](PACS-ENGINEERING-LOG.md) · [调查 / Incident](PACS-WECHAT-INCIDENT-REVIEW.md)

## 0 · 本机先处理单项暂停｜Local containment first

所有者在本次交接选择 1B、2C。由所有者在 Mac mini 发起本次执行。唯一生产修改是暂停已调查的 QQ 小时问候任务，保留配置与历史队列。其余工作仅在隔离环境验证。此文件不授予未来会话持续变更权。  
The owner selected 1B and 2C for this owner-initiated Mac run. The sole production change is to pause the investigated hourly QQ greeting while preserving configuration and queue history. Other work is isolated. This is not standing authorization.

1. 先核对当前 main、工作区守卫和本机私有调查索引。用原任务稳定 ID、代理、目标渠道、用途和周期交叉确认唯一对象，不按错误次数、名字或频道批量匹配。保存私有脱敏前快照，记录启用状态、修订、上一轮与下一到期时间、在途任务、队列标识及状态。只读范围内无法唯一确认则不改，继续隔离工作。  
   Verify main, workspace guard and local incident index. Match one stable job ID, agent, destination, purpose and cadence. Snapshot enabled state, revision, prior and next run, active work and queue references privately. If ambiguous, skip mutation and continue isolated work.
2. 依据本机安装版本的受支持单任务暂停或禁用接口执行，先确认不会删除、清队列或影响其他任务。写前重读防并发。已停则不重写。不得直接改活动数据库、删除任务、停整个调度器、杀在途任务、恢复 QQ 鉴权、触发投递或重启服务。若接口有这些副作用，保留阻塞证据。  
   Recheck revision immediately before using a supported per-job pause or disable operation. Skip if already disabled. Do not edit live databases, delete, purge, stop the scheduler, kill runs, reauthenticate, send or restart. Stop that change if side effects cannot be excluded.
3. 立即独立回读同一 ID，比较配置差异与队列，向所有者报告暂停是否落盘、在途动作及未决投递。区分调度停止与投递器独立重试。用原到期点和实际调度周期安排只读复查，核对无新一轮调度、模型请求或新生成投递。若无可靠到期点或尚未跨过，标待验证。保留原状态供恢复，不自动重新启用。  
   Read back the same ID independently. Report persistence, outstanding runs and queue differences immediately. Separate scheduler inactivity from independent delivery retries. Recheck after the original due time and scheduler tick for new runs, inference and generated deliveries. Mark pending if timing is unknown or not yet reached. Never re-enable automatically.

## 1 · 先固定职责和调用顺序｜Architecture before integration

复用现有入口的身份校验 → 原生控制和受限意图识别 → 普通任务资料装配 → 预检 → 单槽推理 → 工具授权及进展检查 → 派发与回执。状态核查、停止与暂停从身份校验后直接进入现有控制路径，无须先加载历史、整理记忆或调用模型。任务状态由 Task Flow 与关联执行证据提供，模型只解释结果。  
Reuse authentication, native controls, scoped routing, context assembly, preflight, single-slot inference, authorization, progress checks and dispatch receipts. Controls bypass history, memory flush and inference. Derive status from Task Flow and correlated execution evidence. The model may explain it.

共享最小信息为任务、会话、轮次、主体、目标版本、事件 ID、修订、完整性与证据引用。每个任务仅一个控制写入者，重复控制去重，旧修订不得覆盖新状态。审批超时的派生任务先查父任务终态和修订，禁止无条件重进已关闭会话。  
Share scoped task, session, turn, actor, target version, event ID, revision, completeness and evidence references. Use one control writer, deduplicate and reject stale changes. Check parent state before any approval-timeout continuation.

## 2 · 四条隔离路线可交错推进｜Four isolated tracks

| 方向 / Track | 候选与验收 / Candidate and acceptance |
|---|---|
| A 控制 / Control | 保留原生命令，补充三条事故表达。状态与取消分流，歧义仅澄清。测满窗口、无在途、等待审批、子任务、重复消息、否定与引用。请求受理必须与实际已停分开，不能核实则未知。 / Preserve native commands. Test overflow, idle, approvals, child jobs, duplicates, negation and quotation. Separate request acceptance from confirmed stop. |
| B 循环 / Progress | 先离线查原生循环检测是否覆盖。按目标、动作、参数语义、结果和新增证据判定，验证原样重复、等价改参、交替循环、有效翻页及轮询。无进展时只停相关分支，保留最后有效证据，勿重放事故命令。 / Inspect native detection first. Compare exact and equivalent retries, alternating loops, paging and polling. Contain stalled branches and preserve evidence. No real command replay. |
| C 上下文 / Context | 微信和默认代理分开核算。目标与权限常驻，工作资料按需读。摘要必须保留未决事实及工具配对。用同口径重算下一请求，仍超预算时退出恢复并保留控制入口。用离线材料测零收益、部分收益、恢复成功和缺尾。 / Separate agent budgets. Keep goals, permissions, unresolved facts and tool pairs. Recheck the full request and bound recovery. Test no gain, partial gain, success and missing tails. |
| D 资源 / Resources | 模拟任务边界、空闲、所有权、压力和新任务插队。候选释放前在锁内复查，无权、忙碌或证据缺失均不卸载。只输出建议，三题一次不作为生产阈值。 / Simulate boundaries, pressure and preemption. Recheck ownership and idleness under lock. Recommend only. No fixed production threshold. |

## 3 · 离线验收与交接｜Offline checks and handoff

`node --test tools/pacs-round5.test.mjs`。仓库示例只判断下一步，不连接实际通道、调度器、模型或操作系统。测试中的阈值和压力数字是夹具。继续用本机脱敏副本、模拟时钟和替身验证：满窗口时三个控制意图不触发模型；已结束任务遇迟到审批不复活；循环分支停止不误伤其他任务；新任务抢占时撤回释放建议。保留失败样本与前后差异。  
Run the command above. The repository examples have no runtime integration. Fixture thresholds are illustrative. Use private sanitized copies, fake clocks and doubles to check zero inference for controls under overflow, no revival by late approvals, branch isolation and withdrawal of release on new work. Preserve failures.

不得切换生产、修改微信或 QQ 连接器、清空历史、调用外部渠道、开启付费或重启推理服务。原始材料留内置私有区。先回报单项暂停，再分项交付适配结果、未通过及未测项。按协作约定追加脱敏日志并回读。实际生产状态变动后再更新 CURRENT-STATE.md。  
No cutover, connector changes, history deletion, external delivery, paid use or service restart. Keep originals private. Report the pause first, then integration evidence and gaps. Append sanitized findings and verify. Update current state only on actual change.
