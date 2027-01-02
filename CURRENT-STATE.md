# PACS 当前状态与新会话交接｜Current state and handoff

**更新 / Updated:** 2027-01-02 · [WP-20261215 与 R15 实测索引 / Results and evidence](adapters/platforms/deepseek-harness/test-results.md)

**状态 / Status:** 基础部署完成；DSH 接入 PARTIAL；整体一致性 FAIL。 / Base deployment complete; DSH integration PARTIAL; conformance FAIL.

本文件是当前工程状态与优先事项的统一入口，不是全局模型提示词。新会话先读本页、核对远端 main，再按需读取证据。旧 HOLD、模型选型和施工门槛仅是历史记录。R15 已复核本机服务、配置与离线候选。其他历史验收仍按原轮次标注。

Start here and check main, then load only relevant evidence. This is not a global prompt. Old holds, model choices and installation gates are historical. R15 checked local services, configuration and offline candidates. Other historical tests retain their original scope.

## 本轮事实与唯一入口 | Active entry

**工程版本管理授权（2027-01-01）** 所有者持续授权 Codex 在本仓库内按[协作约定](docs/REPOSITORY-WORKING-AGREEMENT.md)提交并推送 PACS 工程成果。每次须先审查代码、测试、脱敏、核对远端基线并通过工作区守卫，再按预期父提交更新 main，随后逐文件回读远端，核验正式与备用副本一致。禁止强推、覆盖他人修改、删除历史或上传私有数据、模型权重、凭据及原始敏感轨迹。授权仅限工程版本管理，不含生产部署和系统权限变更。

**Version control authority (2027-01-01)** The owner grants Codex continuing permission to commit and push PACS work in this repository under the [working agreement](docs/REPOSITORY-WORKING-AGREEMENT.md). Review code, run tests, redact private material, check remote main and pass the workspace guard first. Pin the expected parent, reread each changed file remotely and verify both local copies. Never force-push, overwrite others’ work, delete history or upload private data, weights, credentials or raw sensitive traces. Production deployment and system permission changes are excluded.

[第十二批 / Round 12](docs/PACS-ROUND12.md) · [Issue #7](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/7) 三类控制错误已在隔离环境修复。单一 DSH 宿主完成两次约 62 秒无权重周报任务，保留两版及出处。执行心跳、查询、限制和临写审批分开。真实通信、模型语义和生产级停机仍未验收。

The isolated single host ran two 62-second weightless weekly tasks with citations and two verified drafts. Execution liveness, status, restrictions and per-effect consent are separate. The three control failures in Issue #7 are covered. No live delivery, model semantics or production shutdown acceptance.

[第十二批补充实测](docs/PACS-ROUND12.md)　原封存 no-transition，在场 0/45，退出未测，零加载。新增独立退出可行性窗口，不能成对归因。交接准备时新窗口尚未加载。先查本机补充窗口恢复记录、终态、尝试及回收，不复用旧入口或重开已登记窗口。原保护下指定 2B 最多一次，首测带来源的中文事实提取。若拒绝，分解实际缺口，停止同条件重复。生产状态不变。

[Round 12 supplement](docs/PACS-ROUND12.md) · Original seal showed no transition, 0/45 while present, no exit data and no load. A separate exit-only feasibility window has no paired attribution. Zero new loads at preparation. Inspect local recovery, closure, attempt and cleanup first. No reuse or restart. At most one original-guard 2B attempt, beginning with Chinese extraction and citations. Diagnose denial before any further proposal. Production unchanged.

## 历史摘要，按各批当时现场理解 | Historical results only

[第十一批工程记录 / Round 11](docs/PACS-ROUND11.md) · 仅隔离验证。沿用[原控制器](tools/pacs-round10.mjs)和一套 DSH 原生循环。[唯一推荐的隔离演示入口](tools/pacs_round10_host.py)运行纯文本收件、版本更正、禁发、临时计算、两次恢复和终止。两版真实临时草稿已回读，未写 v3。重复和过时证明不再使已领取通知重新排队。真实微信、真实模型语义、任意插件和无人值守仍未通过。

Use the [isolated launcher](tools/pacs_round10_host.py) with the [existing controller](tools/pacs-round10.mjs) and one DSH host. Plain-text controls, two verified versions, arithmetic, resumption and termination were exercised. No v3. Duplicate or older proof cannot requeue a claimed notice. Live channels, model semantics, arbitrary plugins and unattended service are unverified.

[独立采样器](tools/pacs_round11_sample.py)仅完成短演练和虚拟时间验证。两段真实同账户对照均未测。不得根据旧样本或进程足迹推算退出收益。原生产微信仍由 OpenClaw 单独消费，QQ 按既有安排暂停。本批未查询线上收件、投递或登录状态。第九、十批模型窗口均关闭。

The [standalone sampler](tools/pacs_round11_sample.py) passed short and virtual-clock drills only. Both real arms remain unmeasured. Do not infer the benefit of exiting from historical observations. Keep OpenClaw as the sole production consumer and QQ paused. No live messaging, delivery or login status checks. Both earlier model windows remain closed.

[第十批 B+ / Round 10](docs/PACS-ROUND10.md) · Mac mini 目标为微信调度的个人 AI 主机，保留本机接管。PACS 无模型控制与同一隔离 DSH 原生工具双向任务通过，实际保存 v1、v2，停止后无 v3。模型、微信和 Desktop 入口用替身。全局工具门禁、真实通信和长期运行未验。30 分钟原判据与离线情景均为 0/45。2B 两组正式准入均拒绝，加载 0 次，窗口已关闭。保护与生产保持原状。

The target is a personal AI host with WeChat dispatch and local takeover. Model-free controls and two native tools passed in isolation with synthetic entries and model. Only v1 and v2 survived. Global tool coverage, live channels and endurance remain open. Neither policy admitted a window out of 45. Both formal 2B windows denied. Zero loads, batch closed, no production or guard changes.

[第九批 B+ / Round 9](docs/PACS-ROUND9.md) · R1–R6 已复现并通过隔离回归。安装版 DSH 原生同一宿主完成双向合成任务和取消结算。真实入口与全工具门禁仍未验。2B 指定文件已校验，两组准入均失败，真实加载 0 次，实验已关闭。15B 仅研究。生产与保护不变。

R1–R6 reproduced and covered in isolation. Native DSH shared-host test passed with synthetic routes and model. Live transport and full effect coverage unverified. Pinned 2B cached, both admission windows denied, zero load attempts. Batch closed. 15B research only. No production or guard changes.

[第八批 / Round 8](docs/PACS-ROUND8.md) · 目标为 Desktop 所在 DSH Host 单独执行，微信仅收发。生产仍走 OpenClaw。独立持久收件、停止封锁、临时文件发布与回读、模型清单及 M0 评分器仅隔离通过。安装方法复现旧消息唤醒条件、提前报停和新绑定误取消。真实跨端、模型、切换均未验。第七批模型授权已用尽，保护不变。[工程日志 / Log](docs/PACS-ENGINEERING-LOG.md)

Target one Desktop DSH host with WeChat transport only. OpenClaw remains live. Durable intake, stop fencing, private file publication/readback, registry and M0 evaluation are isolated candidates. Source probes reproduced a wake condition, premature confirmation and cancellation of a newer binding. No live cross-channel, model or cutover validation. Previous model authorization exhausted. Guards unchanged.

[第七批 / Round 7](docs/PACS-ROUND7.md) · 本机隔离 145/145，额外探针暴露写锁漏收、执行前竞态、提前终态和双存储回滚风险。QQ 单账户已暂停并跨日回读，微信网关保持运行。资源对照已完成，Harness 保留。单次隔离 MiMo 加载触发本轮压缩增量保护，已退出，未发出生成请求，未重试，未上线，整体 FAIL。结束进程仍须明确同意。[复核记录](docs/PACS-ENGINEERING-LOG.md)

Local isolated suites passed 145/145. Extra probes exposed lock contention, dispatch races, premature receipts and joint rollback. QQ paused and rechecked, WeChat gateway running. Workload sampled with Harness open. One isolated MiMo load stopped on the trial compression guard before generation. Runner exited. No retry or rollout. Overall FAIL. Process termination requires explicit consent.

[第六批 / Round 6](docs/PACS-ROUND6.md) · 2026-12-24 1C、2C 本机隔离复验 142/142。安装版微信入口与循环检测已接替身，三处中断及执行前终止通过。脱敏检查点已回读。独立 MiMo 加载触发内存保护，退出异常，未获得真实下一轮回答或实测余量。QQ 小时任务仍禁用，7 条待处理与 1,359 条失败未变，连接器仍重试。下一步调查实验服务退出及资源条件。生产未切换，整体 FAIL。[工程记录 / Results](docs/PACS-ENGINEERING-LOG.md)

Round 6 local isolated tests passed 142/142. Installed WeChat ingress and loop detection used stubs. Three interruptions and stop-before-entry passed. Sanitized checkpoints read back. Memory protection stopped private MiMo loading, followed by a shutdown panic. Next-turn delivery and measured headroom remain unverified. The QQ hourly job stays disabled with seven pending and 1,359 failed unchanged. Connector retries continue. Investigate lab shutdown and resources next. No rollout, overall FAIL.

[第五批 / Round 5](docs/PACS-ROUND5.md) · 2026-12-22 已验证 QQ 小时问候单项暂停。原到期点后无新增任务运行、推理或投递，7 条待处理投递仍保留，连接器独立重试未停。微信控制、循环检测、上下文恢复及资源释放仅完成隔离验证，未上线。原会话及生产推理配置未改，整体验收不变。[工程记录 / Results](docs/PACS-ENGINEERING-LOG.md)

Verified the single hourly QQ greeting pause across the original due window. No new run, inference or delivery observed. Seven pending deliveries remain and connector retries continue. WeChat controls, loop detection, context recovery and resource release were tested only in isolation. Original session and production inference settings unchanged. No change to overall acceptance.

[工程日志 / Engineering log](docs/PACS-ENGINEERING-LOG.md) · 2026-12-19 第四批 C 已回退，未正式切换。16K 冷热探针与分批释放对照已完成。完整代理短问输入 14549，余量不足 2048，答案错误，测试脚本拦截后续摘要，无最终交付。最终十题未启动。原客户端不变，Ollama.app 唯一监听、登录设置已恢复，默认 4096，收尾无驻留模型。旧冲突项仍停用。下表 64K 为历史记录。待自然登录复查。整体验收不变。

Round 4 C rolled back before promotion. Completed 16K probes and unload comparison. The full-agent short question used 14549 input tokens, leaving less than 2048. The answer was incorrect and the harness blocked follow-up summarization before client delivery. No final ten-task run. Original clients unchanged. Ollama.app restored as sole listener with original login setting, default 4096 and no resident model. Competing job remains disabled. The 64K row below is historical. Natural login pending. Overall acceptance unchanged.

## 1. 目标与职责｜Mission and roles

PACS 的技能、工作流、授权和证据独立于推理模型。DSH 是唯一目标执行环境。MiMo 9B 为当前配置与历史基准，MiniCPM5-2B 为首验候选，15B-A2.5B 用于复杂任务对照。ChatGPT 负责独立审查，Codex 负责本机施工和 main 日常写入。

Skills, workflows, authority and evidence are model-independent. DSH is the sole target runtime. MiMo 9B remains configured and serves as baseline. Test MiniCPM5-2B first, with 15B-A2.5B for complex tasks. ChatGPT reviews independently. Codex implements locally and writes main.

质量优先，简单任务快速解决，复杂任务允许以时间换质量；确定性计算优先可靠程序；工具和推理档位按需选择。区分进展、等待和无进展；等待时释放推理资源，16 GiB 主机默认串行推理。重视真实观察、独立验收、短备忘及可信状态交接。  
Prioritize quality, use deterministic tools for exact work, select tools and reasoning on demand. Distinguish progress from waiting/stalls, release inference while waiting, and default to serial inference on the 16 GiB host. Prefer observation, independent checks and concise verified handoffs.

## 2. 当前生产基线｜Recorded production baseline

| 项目 / Item | 截至 R15 / Status and evidence boundary |
|---|---|
| 主机 / Host | Mac mini M4、16 GiB、macOS；SSD 存放模型、干净代码及脱敏制品。 / Mac mini M4 16 GiB, macOS; SSD stores models, clean code and redacted deliverables. |
| 推理 / Inference | Ollama 回环 `127.0.0.1:11434`，MiMo 9B 64K，DSH `pacs-local-direct`，默认 Off、High 可选；已配置的本地路径无自动付费回退，全局付费出口未验收。 / Ollama loopback `127.0.0.1:11434`, `mimo-v2.6:9b-q4_K_M`, 64K, DSH `pacs-local-direct`; Off default, High optional. Configured local routes have no automatic paid fallback; global paid-egress control unverified. |
| DSH | 原厂 rc.5，Desktop/Headless 限定任务已验；保留 Light、标准、极简、PTC。R13 桌面控制连接超时，任务未发出。 / Official 0.2.2-rc.5; Desktop/Headless bounded tasks verified. PACS Light optional, Standard/Minimal/PTC retained. R13 Desktop control connection timed out before task submission. |
| Skills / tools | C01–C12 项目技能发现、文件/CLI/PTC、本机 MCP 限定通过；R14 仅暴露 skill 时自主选择 C07 一次，通用自主选取仍部分通过。 / C01–C12 project discovery, file/CLI/PTC and local MCP bounded tests passed. R14 C07 selected once with only skill exposed; general autonomous selection partial. |
| GitHub MCP | Headless 限定 PASS：独立钥匙串引用，13 个只读 GitHub 工具及 3 个资源辅助工具。固定 W04 资源 983 字节，blob 如下；首次越界，第二次读取匹配。Desktop 远端 MCP 未配置、未验收；令牌完整授权范围未独立审计，保留 gh。 / Headless scoped PASS: independent Keychain reference, 13 read-only GitHub tools + 3 resource helpers. Fixed W04 resource 983 bytes, blob `99ad0bfb5025dac57b132933677de317510eb455`. First attempt exceeded scope; second resource read matched. Desktop remote MCP NOT_TESTED/not configured. No token-wide grant audit. Existing gh remains available. |
| Computer Use | R12 引导下 TextEdit 观察、修改、纠错与回读通过；插件随后关闭，原系统授权不变。自主 GUI 未验。 / Guided TextEdit observation/edit/correction/readback R12; plugin switched off afterward, prior OS grants unchanged. Autonomous GUI unverified. |
| Jobs / Subagent / Goal | 限定后台注册及前台子任务结果已核验；保留历史虚报完成，Goal 备忘及人工恢复已验。 / Bounded registered jobs and foreground child results verified; historical false completion retained. Goal memo/manual resume verified. |
| 任务恢复 / Recovery | R14 工程侧启动一次性监听器，核验进程退出后续接原 DSH 会话，拒绝重复和取消后的迟到事件；未部署常驻调度，未证实原生任务跨重启或外部副作用恰好一次。 / R14 operator-started one-shot event listener resumed original DSH session after verified process exit. Duplicate and late cancelled events rejected. No resident scheduler, native job survival across reboot or exactly-once external effects demonstrated. |
| 微信 / WeChat | 线上 R9，owner 收发及指定查询已验；R11 精简工作区正文，真实 Token 降幅未测。R10 关联候选 R14、R15 离线 10/10，未部署；长任务、附件和线上去重待验。 / R9 live plugin; owner messaging and selected queries verified. R11 workspace text reduced, actual token savings unmeasured. R10 correlation candidate R14/R15 offline 10/10, NOT deployed. Live long tasks, attachments, dedup remain pending. |
| 工作流 / Workflows | W01 限定实践 R12，W04 审校指南 R13，W02/W03/W05 组合审校成果 R14；不等于五条自主全链路通过。 / W01 bounded practice R12, W04 reviewed guide R13, W02/W03/W05 reviewed combined materials R14. Not five autonomous end-to-end PASS results. |
| 一致性 / Conformance | FAIL。R15 T03、T09 部分符合。T05 循环、T10 完整文件交接中止、T11 降低契约。摘录交接仅供诊断，其余七项未计分。 / FAIL. Partial T03 and T09. T05 loops, T10 full-file abort and T11 downgrades. Excerpt tests diagnostic only. Seven unscored. |

**R15 交接决定。** 维持生产 CLI 和微信 R9。R10 仅模拟通过。历史错误在 Off、High 都复现。可信状态新会话也可能错置版本或审批顺序。只有逐项核对来源、版本和授权后才可采纳，真实送达测试及切换须先另批。私有 v3 拦截三次任务（含补测），模型只在另一个缺结果样本主动拒绝。Desktop 远端缺口只记在 Adapter，后台无关联证据不签收。

**R15 decision.** Keep the production CLI and R9. R10 remains simulation-only. Both effort levels repeated stale claims. Fresh handoffs also misplaced versions or approvals. Check sources, versions and authority before use. Obtain explicit approval before delivery tests or switching. Private v3 stopped three tasks including the follow-up. The model declined a separate missing-output request on its own. Track Desktop gaps in the adapter and withhold acceptance for unlinked jobs.

**WP-20261215 · A–F。** 原生 SIGINT 和私有 v3 中止后，同题短探针各成功一次，关闭警告仍在。正式 T10 全文交接中止。只读任务能改参恢复，但两次虚报执行，交接先查当次回执。Task Flow 手动恢复已复核。Desktop GitHub 仅核查配置路径。生产不变。

Both interruptions were followed by a successful short probe. Flush warnings persist. Whole-file T10 aborted. One read recovered by changing parameters, but two drafts falsely claimed actions. Verify current receipts. Manual Task Flow recovery was checked. Desktop GitHub remains at configuration review. Production unchanged.

## 3. 当前优先事项｜Next priorities

[所有者批准的十项范围](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6#issuecomment-7700954416) 继续有效；R15 后所有者补充模块化、结构先验、适应性、按需激活及有序并发要求，已合并到 [宪章 v0.2.0](docs/01-CONSTITUTION.md)、[架构](docs/04-ARCHITECTURE.md) 和 [统一施工计划](docs/PACS-ENGINEERING-PLAN.md)。计划是当前工作包及 Codex 施工入口，不改变本节之前的运行状态，不降低原验收门槛。

The [ten owner-approved items](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6#issuecomment-7700954416) remain in scope. Post-R15 owner direction on modularity, prior design, adaptation, on-demand activation and coordinated concurrency is consolidated in the [Constitution v0.2.0](docs/01-CONSTITUTION.md), [architecture](docs/04-ARCHITECTURE.md) and [active engineering plan](docs/PACS-ENGINEERING-PLAN.md). The plan is the work-package and Codex entry point; it changes no runtime status or original acceptance gates.

- **第十二批 / Round 12** 先读本批独立监督和资源结果。只有新的合规准入才能验证真实语义。另核对单消费者合批前收件、授权与插件旁路。 / Read the independent run evidence before continuing. Only a fresh valid admission permits the semantic trial. Verify pre-batch intake and plugin enforcement separately.
- **历史代码 / Historical code** 第五、六、八批的控制入口与第九批宿主仅用于复现或回归，不串联授权。第十批预算与租约仅供离线比较和无权重演练。旧启动、安装、切换及模型窗口脚本均不作为本轮入口。 / Prior controllers and the Round 9 host remain regression fixtures. Budget and lease tools are offline only. Historical startup, installation, cutover and load scripts are inactive.
- P0：中止后可用性、关闭警告；独立事实、交接、工具调整、停止与公共契约复验。 / Post-abort availability and flush warnings; independent evidence, handoff, tool adaptation, stopping and contract tests.
- P1：Desktop GitHub MCP、原生自适应认知与任务恢复、真实工作流、完整一致性复验。独立准备可并行，不等待全部 P0 结案；涉及共享运行状态时协调。 / Desktop GitHub MCP, native adaptive effort and recovery, real workflows and full conformance. Independent preparation may overlap P0; coordinate shared runtime changes.
- P2：生产恢复维护和微信高级能力，实际重启、切换、外发按原审批。 / Production recovery and advanced WeChat features; restarts, cutover and outbound actions retain separate approvals.
- P3：DSH 成熟后逐平台迁移；其他平台账户级状态仍 NOT_TESTED。 / Migrate platforms after DSH maturity; other accounts remain NOT_TESTED.

不把探索失败或局部缺口变成全项目阻塞；不把局部跑通当作整体通过。Codex 按计划最小施工，ChatGPT 提供可独立完成的公开资产与审查。

Do not turn exploratory failures or local gaps into global blockers, or treat a scoped success as global acceptance. Codex implements the minimum necessary work; ChatGPT contributes independent public assets and review.

## 4. 边界与历史资产｜Boundaries and deferred assets

- 原生 CLI/MCP 优先，按需 GUI；不新增模型、账户、网关、额外沙盒、密码本或 Runner。保留 OS 权限、owner 认证及高影响操作、外发、付费、停机审批。 / Native CLI/MCP first; GUI as needed. No new models, identities or unnecessary infrastructure. Preserve OS controls, owner binding and approval boundaries.
- [Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5) 的本机执行原则有效；密码治理、Runner 仅设计暂缓。 / Native execution guidance remains valid; credential governance and runner deferred.
- [PR #2](https://github.com/orange-lee-tech/Artificial-Intelligence/pull/2) 旧 Qwen 4B/8K 方案已被替代；[PR #4](https://github.com/orange-lee-tech/Artificial-Intelligence/pull/4) 与 [Issue #3](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/3) 为 A1/D1 源码交割及历史候选，不等于合并或部署。旧预算守卫、云端委派及全局付费硬锁未生产验收。 / Superseded toolkit; A1/D1 draft source is preserved, not production. Legacy cloud guard/delegation and global spend hard lock unverified.
- V2b 为轻量指令资产；早期 `MIMO-AGENTS.zh-CN.md` 是历史候选，不覆盖 V2b。 / V2b is the lightweight instruction asset; earlier candidate is historical.
- 公开仓库只存公开代码和脱敏材料。凭据、私有配置、原始会话、截图、备份留内置盘。 / Keep credentials and private raw artifacts off the public repo.

## 5. 证据入口｜Evidence index

| 入口 / Entry | 用途 / Purpose |
|---|---|
| [DSH 日常指南 / Daily use](adapters/platforms/deepseek-harness/DAILY-USE.md) | Mode selection, verified-state handoff |
| [DSH 正式验收 / Tests](adapters/platforms/deepseek-harness/test-results.md) | Per-round evidence and failures |
| [生产记录 / Production](docs/deployments/deepseek-harness-mac-mini-m4/PRODUCTION-READINESS-2026-12-12.md) | Runtime history and limits |
| [平台矩阵 / Platforms](adapters/PLATFORM-MATRIX.md) | Cross-platform status |
| [本机交接 / Local handoff](docs/deployments/deepseek-harness-mac-mini-m4/CODEX-LOCAL-HANDOFF-2026-12-12.md) | Local paths and historical snapshot |
| [协作约定 / Working agreement](docs/REPOSITORY-WORKING-AGREEMENT.md) | Single writer, expected SHA, verification |
| [PACS Bootstrap](PACS-BOOTSTRAP.md) | Shared capabilities on demand |
| [R14 snapshot](https://github.com/orange-lee-tech/Artificial-Intelligence/tree/481acc8dc30b140a9189fed4fb89216ef549533d) | Immutable pre-cleanup evidence |

日常主写入者在实际状态发生变化时更新本页，详细历史进入现有报告。新会话不默认加载所有历史，历史摘要只作线索。没有新证据就不提升状态。  
Update changed facts and priorities here; append detailed history to existing reports. Do not load all history by default or promote status without evidence.
