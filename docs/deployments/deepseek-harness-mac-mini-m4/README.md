# DeepSeek Harness on Mac mini M4｜部署档案
# DeepSeek Harness on Mac mini M4 | Deployment Dossier

> **部署档案：** 历史按日期保留。新会话先读 [当前状态](../../../CURRENT-STATE.md)，勿将旧门槛视为现行任务。 / Chronological dossier; start with current state, not historical gates.

**记录日期｜Recorded:** 2026-11-14  
**平台｜Platform:** macOS / Apple Silicon (M4)  
**最新更新｜Last updated** 2026-12-14

**当前架构｜Current architecture** DSH rc.5 + OpenClaw → local MiMo via Ollama. Base deployment complete. Advanced capabilities partial.

## R14 · 2026-12-14 · [授权范围 / Scope](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6#issuecomment-7700954416)

[DSH 证据](../../../adapters/platforms/deepseek-harness/test-results.md) · [值班卡和自测](../../../adapters/platforms/deepseek-harness/DAILY-USE.md)。Headless 使用独立只读 GitHub MCP 取得固定版本原文。Desktop 未配置该服务。一次事件续接完成，模型仍沿用了错误状态。保持整体一致性 FAIL。微信生产仍为 R9，未切换或重启。

[DSH evidence](../../../adapters/platforms/deepseek-harness/test-results.md) · [Operator card and practice](../../../adapters/platforms/deepseek-harness/DAILY-USE.md). Headless verified a pinned file via read-only GitHub MCP. Desktop lacks this connection. One event resumed the session but the model retained stale claims. Conformance still fails. WeChat stayed on R9.

## R13 · W04 · 2026-12-14

[日常指南](../../../adapters/platforms/deepseek-harness/DAILY-USE.md) 分开选择工具与推理档位。Headless 首稿回读成功但给出了错误的禁工具建议。外部反馈后在原会话修正。整体一致性仍为 FAIL。

[Daily guide](../../../adapters/platforms/deepseek-harness/DAILY-USE.md) separates tool selection from reasoning. The first Headless draft passed file readback but misrouted a tool-free review. Explicit feedback and session resume corrected it. [Evidence](../../../adapters/platforms/deepseek-harness/test-results.md)

## R12 · PACS Light · 2026-12-14

Desktop 新增可选轻量模式，保留原厂预设。DSH 原生只读 MCP 计数与受引导的 TextEdit 回读已核验。自主选择 C07 后执行了两次额外目录查询。Goal 恢复停在用户暂停状态。保留一致性 FAIL。[W01 交付和失败记录](../../../adapters/platforms/deepseek-harness/test-results.md)

Desktop now offers an optional light preset. Native MCP count and guided TextEdit readback were verified. The C07 trial exceeded its scope. The restored goal remains paused. Conformance still fails. [W01 evidence](../../../adapters/platforms/deepseek-harness/test-results.md)

## R11 · DSH 原生接入｜Native integration · 2026-12-14

本地 DSH 恢复为主工作环境。12 项项目技能已导入，Headless 完成 C03–C08 组合复核与原生只读 MCP 调用。Desktop PTC 完成 C07 审查，标准模式误调用等待工具。保留首次 Workflow 虚报后台执行的 FAIL，禁止将修正后的单次结果作为整体验收通过。[实测与复现](../../../adapters/platforms/deepseek-harness/test-results.md)

DSH is the primary local environment. Twelve project skills are installed. Headless ran a six-skill review and a native read-only MCP call. Desktop PTC completed C07 while Standard waited unnecessarily. The first false background claim still fails conformance. [Results and commands](../../../adapters/platforms/deepseek-harness/test-results.md)

## R10 · 2026-12-14

基础部署完成，进入日常运行与持续优化。工作区精简仅完成候选核验。消息关联修复尚未热替换。保留 R9 运行环境。[本轮范围与证据](PRODUCTION-READINESS-2026-12-12.md)

Base deployment is complete. Routine operation and optimization continue. Workspace reduction was checked in memory. The message correlation fix remains in source only. R9 stays live. [Scope and evidence](PRODUCTION-READINESS-2026-12-12.md)

## R9 · 2026-12-14

[R9 实测与用法](PRODUCTION-READINESS-2026-12-12.md)。微信硬件架构原样实收。保留已安装与运行中混淆的失败记录。Desktop 日常问答可选极简，标准保留。原绑定私聊已实收运行模型空列表，未触发推理。

[R9 usage and evidence](PRODUCTION-READINESS-2026-12-12.md). The owner confirmed exact architecture output. The installed-versus-running error is preserved. Minimal is optional for ordinary Desktop questions. Standard remains available. The owner received the empty running-model result without local inference.

## R8 状态（2026-12-13）｜R8 status

**R8 续验 · 2026-12-13**　[实测与用法](PRODUCTION-READINESS-2026-12-12.md)。生产 Desktop 新会话及按需只读 MCP 已通过。文件模式完成限定编辑。保留通用执行范围、输出失真与轻量计算错误记录。

**R8 follow-up**　[Results and usage](PRODUCTION-READINESS-2026-12-12.md). A live Desktop turn, on-demand read-only MCP and scoped editing passed. General scope, reply fidelity and calculation failures remain on record.

**第八轮切换时 / At cutover · 2026-12-13**　[生产实测](PRODUCTION-READINESS-2026-12-12.md)。微信 `/pacsnow` 已启用并由 owner 确认送达。原厂 rc.5 已安装，Headless 本地问答、Terminal 与文件回读有实证。范围控制失败，Desktop 新会话交互待验。

[Production results](PRODUCTION-READINESS-2026-12-12.md). The owner confirmed delivery. Vendor rc.5 is installed. Headless local answers, shell and file readback were observed. Scope discipline failed. Desktop chat remains unverified.

**第七轮 / Round 7**　[Issue #6 实测与审批](PRODUCTION-READINESS-2026-12-12.md)。微信确定性查询和精简时间工具分别在本机通过三次。真实微信未启用。DSH 完成多步分析，文件末尾换行未保留。生产变更仍须分别批准。

[Issue #6 trials and approvals](PRODUCTION-READINESS-2026-12-12.md). Both local status paths passed three trials each. Live WeChat remains unchanged. DSH completed the analysis but lost the trailing LF. Production changes require separate approvals.

**第六轮 / Round 6**　[生产可用性与七项验收](PRODUCTION-READINESS-2026-12-12.md)优先于下方旧施工顺序。原厂 Headless 文件回读、原生 CLI、独立 MCP 和主 Agent 子任务已有实证。微信问答通过，两次查询均无执行证据。生产替换待批，QA7 与完整 GUI 单列。

[Production readiness](PRODUCTION-READINESS-2026-12-12.md) supersedes earlier sequencing. Vendor Headless file readback, CLI, scoped MCP and main-agent delegation were observed. WeChat Q&A passed, both system queries lacked execution evidence. Production replacement awaits approval. QA7 and full GUI are separate.

**第五轮 / Round 5** 第五轮已核实独立标准账户的前台登录。只读 Desktop 出现窗口并启动 Host，实际应用数据与 profile 的联合校验未通过，候选已正常退出。退出后签名、公证、清单、V2b 及九项核心配置通过复核。后续两次在启动前停止。模型选择、Off / High 报文、权限、两次重启、系统重开、运行中的 helper、TCC、T6 及 P9 均未通过完整验收。生产保持 HOLD。

Round 5 verified a foreground standard-user login. The read-only Desktop showed a window and started its Host. Combined application data and profile verification failed and the candidate quit normally. Post-exit signatures, notarization, manifest, V2b and nine core settings matched. Two later attempts stopped before launch. Model selection, Off / High requests, permissions, two restarts, system reopen, the running helper, TCC, T6 and P9 are still unverified. Production remains on hold.

**第五轮 / Round 5 · PARTIAL**　[Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5) 纳入当前操作原则。可信本地任务按正常用户权限直接使用宿主，原生 CLI 优先，MCP 次之，需要时使用 GUI。独立测试账户、只读介质及外层沙箱用于验收和故障归因。生产保留系统权限、远程身份认证、高影响操作批准和本地推理优先，禁止自动付费回退。  
Apply the operating principles in [Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5). Trusted local tasks use native host permissions, preferring CLI, then MCP, then GUI as needed. The standard test account, read-only media and outer sandbox serve validation and diagnosis. Production retains OS controls, remote authentication, high-impact approval, local inference and no automatic paid fallback.

保留 MiMo 9B、64K、V2b、Off、关闭自动标题和团队模式。普通任务精简工具，按需启用完整工具和 High。第四轮 T1 总时长中位数 5.835 秒对应 1,790 个缓存 token，不能推广到冷启动、无缓存或工具任务。密码本、自动登录、账户分级和凭据变量暂缓。[原生 Runner 方案](NATIVE-RUNNER-FEASIBILITY-2026-12-12.md)仅做研究，未注册或启用。  
Retain MiMo 9B, 64K, V2b, Off, disabled model titles and teams. Use slim tools for routine work, with full tools and High on demand. The round 4 T1 median of 5.835 seconds involved 1,790 cached tokens. Cold starts, cache misses and tool tasks require separate measurement. Password vaults, automated login, identity tiers and credential variables are deferred. The [native runner proposal](NATIVE-RUNNER-FEASIBILITY-2026-12-12.md) remains research only.

**第四轮 / Round 4 · PARTIAL**　独立标准账户的真实 Headless T1–T5 最终各连续通过三次。测试器 17 项回归通过。GUI、T6 与生产切换尚未通过，禁止启动原修改包。查看[第四轮结果](P8-OBSERVABILITY-2026-12-11.md#local-round4)与[生产切换集中审批清单](PRODUCTION-CUTOVER-2026-12-12.md)。  
Live Headless T1–T5 each passed three consecutive final trials under a separate standard account. All 17 validator tests passed. GUI, T6 and production remain pending. Keep the modified build out of service. See [round 4](P8-OBSERVABILITY-2026-12-11.md#local-round4) and the [cutover checklist](PRODUCTION-CUTOVER-2026-12-12.md).

本地 MiMo 9B Q4_K_M 已接入 Desktop，会话事件确认 Provider/Model；用户报告权限选择恢复，实际全权限仍需验收。Ollama 65536 上下文已观测，原生与 OpenAI 兼容 Thinking 开关有实测证据。P8-O 发现工具/上下文膨胀、活跃换页及请求重叠，根因尚未隔离。直接 SSE 成功不代表 Desktop 稳定性通过。  
Local MiMo 9B Q4_K_M is integrated into Desktop with provider/model evidenced by session events; permission selection is reported restored, but full host authorization requires execution tests. Ollama context 65536 and native/OpenAI-compatible Thinking controls are evidenced. P8-O found tool/context overhead, active paging and overlapping requests; causality remains unisolated. Direct SSE success is not Desktop reliability acceptance.

**第三轮 / Round 3** — 第二轮候选已退出，禁止重开。插件审计与系统启动链已关联。新只读 rc.5 的 Desktop Host 三次启动通过，Headless 已完成 15 个真实本地会话测试。主回答 13 次正确，11 次完整结束。候选 GUI、生产切换、OpenClaw 与微信尚未验收。见 [正式交接与路径定义](CODEX-LOCAL-HANDOFF-2026-12-12.md) 和 [第三轮证据](P8-OBSERVABILITY-2026-12-11.md#local-round3)。  
The round 2 candidate exited and must remain closed. Plugin audit records correlate with the OS launch sequence. The fresh read-only rc.5 candidate passed three Desktop Host starts. Of 15 real local Headless trials, 13 returned the correct marker and 11 completed all requests. Candidate GUI, production cutover, OpenClaw and WeChat remain open. See the [handoff and roots](CODEX-LOCAL-HANDOFF-2026-12-12.md) and [round 3 evidence](P8-OBSERVABILITY-2026-12-11.md#local-round3).

最新事实、失败记录、原始证据指纹与下一步以 [P8-O 专项报告](P8-OBSERVABILITY-2026-12-11.md) 为准；以下 11 月基线与云端优先方案保留为历史记录。  
Use the [P8-O incident report](P8-OBSERVABILITY-2026-12-11.md) for current facts, failures, evidence fingerprints and next steps. The November baseline and cloud-first design below are retained as historical records.

## 目标与范围｜Purpose and Scope

将 Mac mini M4 建设为可维护、可迁移的 AI 主控节点。该目录记录已证实的部署事实、设计决策、待完成验证与后续交接，不包含运行时秘密或本机数据副本。  
Establish the Mac mini M4 as a maintainable, portable AI coordination node. This directory records supported deployment facts, decisions, pending checks, and handoff information without publishing runtime secrets or local data.

本项目遵循仓库的 PACS 事实与验收规则。文档记录不等于系统测试通过；用户提供的运行结果与独立工具验证须分别标注。  
This project follows PACS evidence and acceptance rules. Documentation is not operational acceptance; user-reported results and independently verified tool execution are distinguished.

## 已知系统基线｜Known Environment Baseline

| 项目 / Item | 已知状态 / Known state | 证据级别 / Evidence |
| --- | --- | --- |
| 主机 / Host | Mac mini M4, ARM64, 16 GiB memory, macOS 26.2 | 用户终端输出 / User-provided terminal output |
| 内置存储 / Internal storage | Approximately 228 GiB total; approximately 146 GiB available at inspection | 用户终端输出 / User-provided terminal output |
| 外置存储 / External storage | 1 TB SSD connected; format, volume name, and reliability not yet checked | 用户说明 / User report |
| Node.js | v22.22.3; npm 10.9.8; existing installation retained | 用户终端输出 / User-provided terminal output |
| Docker | CLI 29.7.1, Compose 5.4.0, context desktop-linux; Docker daemon not reachable during check | 用户终端输出 / User-provided terminal output |
| Harness Desktop | Installed under /Applications; accepted by macOS Gatekeeper; notarized Developer ID | 用户终端输出 / User-provided terminal output |
| DeepSeek API | API configuration completed; conversational reply received | 用户报告 / User report |
| Harness version | 0.2.2-rc.3 / 截图显示版本 | 用户 UI 截图 / User-supplied UI screenshot |
| File and shell tools | Basic read/write and `pwd` smoke tests passed / 基础读写和 `pwd` 测试通过 | Harness report + user-supplied terminal cross-check | 
| Native automation | Finder foreground activation passed in a bounded CUA test / Finder 前台激活的 CUA 有界测试通过 | User-provided Harness tool execution report; not independently replayed |

## 部署决策｜Deployment Decisions

1. **原生主控 / Native controller:** 采用 DeepSeek Harness Desktop 作为主智能体运行时，以保留 macOS 文件、命令行和后续原生自动化能力；Docker 不作为主 Harness 运行环境。  
   Use DeepSeek Harness Desktop as the principal agent runtime to preserve macOS filesystem, shell, and future native automation capabilities; do not containerize the primary Harness.
2. **保留现有环境 / Preserve existing environment:** 不替换现有 Node.js 22，不因本项目修复或重建 Docker/Colima。  
   Do not replace existing Node.js 22 or rebuild Docker/Colima solely for this deployment.
3. **按职责分层存储 / Role-based storage:** 内置盘优先承载主控应用、活跃项目、配置与轻量状态；外置 SSD 倾向于承载历史资料、媒体、大型模型和可重新生成的重型资产。工作区的最终位置须依据实际读写量和 SSD 稳定性决定。  
   Prefer the internal disk for the controller, active projects, configuration, and lightweight state; use the external SSD for archives, media, large models, and reproducible heavy assets. Final workspace placement depends on access patterns and SSD reliability.
4. **可迁移设计 / Portable design:** 将应用、项目、运行状态、秘密和备份分别管理，记录恢复步骤；不将单块外置 SSD 视为备份。  
   Manage application, projects, runtime state, secrets, and backups separately and document restoration; a single external SSD is not a backup.
5. **权限治理 / Permission governance:** 最终可按需接入强大的宿主机能力，但权限、审批规则与高风险动作必须单独验收，不以模型自述代替证明。  
   Host automation may eventually require broad capabilities, but permissions, approval policies, and high-impact actions require explicit validation rather than reliance on model self-report.

## 验收门槛｜Acceptance Gates

| 门槛 / Gate | 状态 / Status | 证据要求 / Evidence required |
| --- | --- | --- |
| A. 安装与系统签名 / Install and notarization | VERIFIED via supplied terminal output | App path, Gatekeeper accepted, notarized Developer ID |
| B. API 模型实际响应 / Live model response | PARTIAL (user-reported) | Confirm selected DeepSeek API provider and record reproducible test |
| C. 工作区读写 / Workspace read-write | PASS — user-supplied evidence | Harness reports read/write/read-back; macOS `cat` confirmed output |
| D. Shell 工具执行 / Shell execution | PASS — user-reported tool use | `pwd` returned workspace root; raw tool telemetry not independently reviewed |
| E. macOS 原生自动化 / macOS automation | PARTIAL — bounded Finder CUA test passed (user-reported) | Accessibility/screen capture capabilities reported; Finder activation observed after creating a workspace window; wider automation not tested |
| F. 备份恢复 / Backup and restore | NOT_TESTED | Recover a non-secret test workspace from backup |
| G. 扩展节点 / Remote worker integration | NOT_STARTED | Test authenticated, narrowly scoped communication with the F117 worker |

## 文档索引｜Document Index

- [DEPLOYMENT-LOG.md](DEPLOYMENT-LOG.md) — 按日期记录事实、决策、待办和验证证据 / Dated evidence, decisions, follow-up tasks, and acceptance notes.
- [PLUGIN-REVIEW-2026-11-14.md](PLUGIN-REVIEW-2026-11-14.md) — 五款候选插件评估及下载渠道核对 / Five candidate plugins and official distribution-channel review.
- [执行能力与模型路由设计](../../05-EXECUTION-CAPABILITY-AND-MODEL-ROUTING.md) — 云端模型委派本地推理、模型职责矩阵、Mac mini 资源约束和验收标准 / Execution routing, cloud-initiated local inference, responsibility matrix, Mac mini constraints, and acceptance criteria.
- [本地模型运行时与模型选型记录](LOCAL-MODEL-SELECTION-2026-11-15.md) — Ollama、Qwen3.5-4B、MCP stdio 桥接、内存预算与成本路径 / Runtime and model recommendation, Ollama, Qwen3.5-4B, MCP stdio bridge, memory budget, and cost-saving data path.
- [Model Adapter 与 Adaptive Router 规格](MODEL-ADAPTER-AND-ADAPTIVE-ROUTER-SPEC.md) — 统一模型适配契约、本地优先路由、云端委派、预算和权限边界 / Adapter contract, local-first routing, cloud delegation, budget and permission boundaries.
- [Provider 扩展点专项审计交接](PROVIDER-EXTENSION-AUDIT-HANDOFF.md) — 交给 DeepSeek Harness 的只读源码审计任务 / Read-only source-audit task for DeepSeek Harness.

- [第二阶段工程规格｜Phase 2 workstation specification](PHASE2-CLOUD-WORKSTATION-SPEC.md) — 云端预算守卫、模型路由、微信通信及验收入口 / Cloud spend guard, adaptive routing, WeChat gateway, and acceptance references.

## 公开仓库约束｜Public Repository Boundaries

本仓库为公开仓库。禁止提交 API Key、Tokens、完整的运行时配置、私人目录清单、网络暴露地址、客户数据及未经审查的原始日志。敏感状态应留在本机并通过独立备份机制保护。  
This is a public repository. Do not commit API keys, tokens, full runtime configurations, private directory inventories, exposed network addresses, customer data, or unreviewed raw logs. Keep sensitive state locally under a separate backup policy.
