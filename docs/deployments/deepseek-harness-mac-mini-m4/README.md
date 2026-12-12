# DeepSeek Harness on Mac mini M4｜部署档案
# DeepSeek Harness on Mac mini M4 | Deployment Dossier

**记录日期｜Recorded:** 2026-11-14  
**平台｜Platform:** macOS / Apple Silicon (M4)  
**最新更新｜Last updated:** 2026-12-12  
**当前架构｜Current architecture:** DeepSeek Harness Desktop + Ollama local MiMo (local-first); paid DeepSeek manual selection only (policy; fallback negative test pending).  
**总体状态｜Overall status:** PARTIAL / INTEGRITY FAIL — local responses evidenced; strict app signature verification failed; Codex handoff ready, host execution not started; production acceptance pending.

## 当前状态（2026-12-12）｜Current Status

本地 MiMo 9B Q4_K_M 已接入 Desktop，会话事件确认 Provider/Model；用户报告权限选择恢复，实际全权限仍需验收。Ollama 65536 上下文已观测，原生与 OpenAI 兼容 Thinking 开关有实测证据。P8-O 发现工具/上下文膨胀、活跃换页及请求重叠，根因尚未隔离。直接 SSE 成功不代表 Desktop 稳定性通过。  
Local MiMo 9B Q4_K_M is integrated into Desktop with provider/model evidenced by session events; permission selection is reported restored, but full host authorization requires execution tests. Ollama context 65536 and native/OpenAI-compatible Thinking controls are evidenced. P8-O found tool/context overhead, active paging and overlapping requests; causality remains unisolated. Direct SSE success is not Desktop reliability acceptance.

12 月 12 日隔离全局指令后，Desktop 重启又重新生成同大小标记块；下一次回复仍需 215 秒。实际写入者与运行时完整性待审计。[MiMo 轻量指令候选](MIMO-AGENTS.zh-CN.md) 已设计、未部署。 / December 12 quarantine emptied the global instruction file, but a same-size marked block reappeared after Desktop relaunch; the next response took 215 s. Writer attribution and runtime integrity remain pending. The [MiMo lightweight instruction candidate](MIMO-AGENTS.zh-CN.md) is designed, not deployed.

最新只读审计确认全局指令哈希完全再生，应用严格签名校验失败。当前施工入口为 [Codex 本机施工交接](CODEX-LOCAL-HANDOFF-2026-12-12.md)，先恢复可信运行时，后进行性能与端到端验收；尚未启动本机施工。 / Latest supplied audit confirms exact instruction regeneration and failed strict app signature verification. The [local Codex handoff](CODEX-LOCAL-HANDOFF-2026-12-12.md) is the current work entry point: trusted recovery before performance and end-to-end acceptance; host execution has not started.

**存储修订 / Storage revision:** 目标工程根目录改为 `/Volumes/SSD/AI-Workspace/pacs-mimo-integration`；旧 Home 下目录暂为迁移来源。Codex 首先执行交接文档 M0，核验物理卷、容量、隐私、复制完整性及路径引用；未执行实际迁移。模型与系统运行时保持原位。 / Target project root is now the external SSD path; the old home-relative directory is the migration source. Codex first performs M0 mount, capacity, privacy, copy-integrity and path-reference checks. Migration not yet performed; model store and system runtime remain in place.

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
