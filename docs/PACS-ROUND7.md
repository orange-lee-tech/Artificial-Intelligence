# PACS 第七批 · 1B、2C、3C｜Round 7 work order

## 第一步只读检查｜Read-only first pass

所有者正在使用 Mac mini。先确认机器、工作区守卫、工作树与远端版本，安全同步。先报告进程清单和建议。任何结束进程、退出 App、关标签页、停服务、重启、卸载模型或导致进程退出的操作均待所有者明确同意。不得把沉默当成同意。不得使用 sudo、清缓存、关闭保护、自动清理或为测试制造压力。

The Mac is in active use. Verify host, guard, worktree and remote version before safe sync. Report processes first. Obtain explicit owner consent before any process termination, app or tab closure, service stop, restart, unload or indirect process exit. Silence grants no consent. No sudo, cache purges, disabling protection, automatic cleanup or induced pressure.

```sh
/bin/sh tools/pacs-mac-pressure.sh
```

正常办公时取四次快照，间隔约十秒。脚本只输出到终端，采样只留私有区。用活动监视器内存页或本机可用的物理占用指标复核主要应用，检查压力等级、压缩、交换进出增量、现有 runner 与并发负载。不要读取窗口标题、聊天、命令参数或用户文档。按程序路径粗分组的 RSS 可能重复计算共享页，亦会漏掉压缩页。禁止按总和推算可释放量。当前样本与第六批事故时间分开。只读检查已有私有监控能否还原当时负载。

Take four samples about ten seconds apart during normal use. Keep terminal output private. Cross-check major apps with Activity Monitor or physical footprint, pressure, compression, swap deltas, existing runners and concurrent load. Do not collect titles, conversations, command arguments or documents. Grouped RSS can duplicate shared pages and miss compressed pages. Never equate it with reclaimable memory. Separate present samples from prior incident telemetry.

汇报应用、PID、进程数、RSS 范围、CPU、用途、未保存风险、建议与依据。区分可考虑关闭、先保存再评估、应保留、无法判断。压力平稳且无明显异常时可建议一个也不关。不要把系统服务、WindowServer、内核或正在使用的工具列为直接终止目标。审批时列出具体对象、影响、方式，执行前再核对身份，PID 复用则停止。仅对获批对象操作，再用同口径复测。

Report app, PID, count, RSS range, CPU, purpose, unsaved-work risk and rationale. Distinguish optional, save first, retain and uncertain. Recommend closing nothing if warranted. Never target system components or active tools directly. Request consent for named objects, impact and method. Recheck identity and abort on PID reuse. Resample after any approved action.

## 后续独立工作｜Independent follow-up

- **1B** 已选暂停 QQ 连接器，保留凭据、配置与全部队列。先只读查明能否单独暂停而不结束进程、不重启网关、不影响微信、不触发恢复投递。仅在确认全部条件并有原生可逆接口时单独执行及回读，否则报告阻塞和所需授权。禁止补发、重新鉴权或清队列。
- **1B** Pause only the QQ connector, preserving credentials, configuration and queues. First verify a native reversible pause without process exit, gateway restart, WeChat impact or delivery recovery. Execute and verify only if all conditions hold. Otherwise report the blocker and required consent. No replay, reauthentication or queue cleanup.
- **2C** 先核对第六批二进制版本、原始退出堆栈、加载时资源与信号顺序。优先 MiMo，允许对照已有本地模型。首轮采样不加载模型。后续仅在资源充分、隔离与安全退出方案获确认且涉及的进程结束已获同意后，单槽单条短答起步，再验零次、未知和非零。记录真实输入、输出余量和交付质量，保护触发不再重复加载。
- **2C** Review build, shutdown trace, loading resources and signal order. Prioritize MiMo with existing local alternatives as controls. No model load during baseline. Require headroom, isolation and a safe exit plan with prior consent for process exits. Begin with one short single-slot query, then verify zero, unknown and nonzero. Record actual usage and quality. No reload after a protection trip.
- **3C** 复跑四套测试。用替身和安装版隔离验证终止受理、执行侧最终回执、预占和执行之间及执行中取消、重建去重、同代次暂停升级、派发前拒绝和兄弟分支。补测写锁超时、控制派发阻塞、跨存储同时回滚。禁止生产接入或外发。阻塞项单列，继续其他只读工作。只将脱敏结果写入工程日志与状态页，按仓库约定提交回读。
- **3C** Run all four suites. Isolate native interfaces with stubs to check stop intake, executor receipts, cancellation before and during work, recovery, deduplication, pause escalation and sibling branches after rejection. Probe control dispatch stalls, lock timeouts and simultaneous rollback. No rollout or sends. Continue independent read-only work. Commit and verify sanitized results only.
