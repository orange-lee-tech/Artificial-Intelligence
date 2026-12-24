# PACS 第六批 · 1C / 2C｜Round 6 local work order

2026-12-24 · [当前状态 / State](../CURRENT-STATE.md) · [工程日志 / Log](PACS-ENGINEERING-LOG.md) · [第五批 / Round 5](PACS-ROUND5.md)

## 本机 Codex 执行范围｜Local scope

由所有者在 Mac mini 发起本批。先检查固定工作卷、工作区守卫、协作约定与本地改动，安全同步最新 main。读状态、工程日志末两节、第五批私有证据索引及本单。仅在私有实验目录使用独立配置、临时数据库、合成身份和替身执行器。保留失败样本。生产环境保持原样，禁止实际外发、恢复鉴权、重投、改活动库、重启或卸载生产服务、付费推理及扩权。某项受阻时记录原因并继续独立项。

Owner-initiated Mac mini run. Verify volume, workspace guard, repository agreement and local changes before safe main sync. Read state, the last two log entries, private Round 5 index and this order. Use private isolated profiles, temporary databases, synthetic identities and stub executors. Retain failures. No live sends, authentication changes, replays, production writes, service restarts or unloads, paid inference or privilege changes. Record blockers and continue independent work.

## 执行与验收｜Execution and acceptance

1. **基线。** 记录实际 Node、OpenClaw、可用接口与资源。运行下方三套测试。Node 需支持 node:sqlite。若版本不兼容，保留原环境并记录差异。测试使用临时目录，不接生产库。

   **Baseline.** Record Node, OpenClaw, interfaces and resources. Run all three suites with node:sqlite. Keep existing environment on incompatibility. Tests use temporary storage only.

```sh
node --test tools/pacs-round5.test.mjs tools/pacs-round5-isolated.test.mjs tools/pacs-round6.test.mjs
```

2. **A 控制。** 隔离加载安装版入口、原生匹配器与取消路径，验证身份、任务、版本、控制所属轮次与回执来源。优先级为终止、暂停、普通工作。查询始终独立。复演三条事故用语、满窗、无模型、暂停中终止、乱序及重复消息、子任务缺回执、同会话无关队列。特别检查原生“暂停”是否映射为终止，禁止静默升级。原生接口若只能清整会话，拒绝执行该路径并记录。确认普通装配、记忆、推理和无关派发计数为零。仅据目标及全部子任务终态宣告终止，后台核查注明可见范围。

   **Controls.** Isolate installed ingress, matcher and abort path. Verify identity, task, generation, control turn and receipt origin. Stop outranks pause and ordinary work. Inspection stays independent. Replay incident phrases, full window, unavailable model, escalation, reordered duplicates, missing child receipts and unrelated queues. Check native pause semantics. Never silently upgrade to kill or clear a shared session. Require zero ordinary assembly, memory, inference and unrelated dispatches. Confirm all targets before claiming termination. State inspection scope.

3. **恢复。** 分别在落盘前、提交后派发前、派发后回执前中断实验进程。回读修订、目标集合、未决事件和预算。未决先查执行侧，不盲重派。缺库、损坏、锁超时、回滚旧副本或身份不明时阻止普通派发，保留独立核查。只有经独立身份验证的人类明确指定已终止任务及新版本，才可重新启动。普通建议、沉默、历史消息和模型自述均不授权重启。

   **Recovery.** Interrupt lab processes before persistence, after commit before dispatch, and after dispatch before receipt. Check revision, targets, pending events and budget. Reconcile before retry. Block ordinary work on missing, corrupt, busy, stale or ambiguous state. Preserve independent inspection. Require authenticated explicit human restart naming the terminated task and fresh generation. Silence, suggestions, history and model claims cannot restart it.

4. **B 循环。** 将安装版原生检测与分支观察、任务级预占串联。原生严重阻断和已停分支不得派发。用稳定任务版本跨轮累计，分支跨轮观察需单调事件序号。预算 4 仅为夹具。验证重复、交替、只改显示参数、翻页、新证据、双写竞争、换轮与重开。检查预占到执行入口之间新到的终止，防止过期许可生效。分列预占、派发、失败、成功、未知。记录终止生效延迟及误伤。

   **Loops.** Combine installed detection, branch feedback and task reservation. Native severe blocks and stopped branches must not dispatch. Use stable generations and monotonic observation revisions. Four is a fixture cap only. Test repetition, alternation, presentation changes, pagination, fresh facts, races, new turns and reopening. Recheck cancellation between reservation and execution. Separate reservations, dispatches, errors, successes and unknowns. Measure stop latency and collateral effects.

5. **QQ 只读。** 对照第五批 7 条待处理及 1,359 条失败记录，按稳定标识核对状态迁移、重试来源、下一次计划和恢复连接后的补发条件。复核小时任务禁用。没有投递回执不得推断送达。不启动连接器或队列。

   **QQ read-only.** Compare stable identities with seven pending and 1,359 failed records. Trace transitions, retry owners, future schedules and replay conditions. Confirm disabled job. No delivery claims without receipts. Do not start connector or queue.

6. **C / D。** 用脱敏历史独立复测原生预检与检查点恢复。仅在资源允许且完全隔离的本地实验实例验证真实下一轮回答、目标、授权、未决事实、引用、服务端输入和输出余量。区分字节、估算与实际 tokens。单槽串行，复查用户等待、抢占、所有权与加载代次，释放仅输出建议。内存压力异常停止负载。无法隔离时保留离线验证并列出未验项。

   **Context and resources.** Recheck native preflight and recovery on sanitized history. Only with adequate resources and a fully separate local instance test next-turn answers, goals, permissions, unresolved facts, citations, actual input and output headroom. Separate bytes, estimates and tokens. Check single-slot contention, user waits, ownership and generations. Recommendations only. Stop load on pressure. Mark unavailable live checks unverified.

## 交接｜Handoff

云端候选依赖可信适配器。LabLedger 预占不执行工具，事件摘要不认证身份，数据库缺失不能自动初始化为新任务。控制和执行之间的竞争、旧快照回滚识别、真实原生集成均待验。普通变更按已授权方向继续，微信通知仅验证替身收发和建议反馈。将中文报告、原始轨迹与指纹留在私有区，脱敏中英结果追加工程日志并更新 CURRENT-STATE.md。按预期父 SHA 非强制提交、回读、复验工作树。分别报告通过、失败、阻塞和未执行，保持整体 FAIL，禁止自动上线。

The candidate assumes a trusted adapter. Reservations do not execute tools. Digests do not authenticate. Never bootstrap missing state as fresh work. Dispatch races, stale checkpoint detection and native integration remain open. Continue authorized work without waiting for feedback. Use notification stubs only. Keep raw traces, digests and Chinese report private. Append sanitized bilingual results, update state, commit against expected parent without force and verify readback and workspace. Separate passes, failures, blockers and unexecuted work. Keep overall FAIL. No rollout.
