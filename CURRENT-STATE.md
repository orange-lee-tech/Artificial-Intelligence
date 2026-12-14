# PACS 当前状态与新会话交接｜Current state and handoff

**更新 / Updated:** 2026-12-14 · [R14 evidence baseline](https://github.com/orange-lee-tech/Artificial-Intelligence/commit/481acc8dc30b140a9189fed4fb89216ef549533d)  
**状态 / Status:** 基础部署完成；DSH 接入 PARTIAL；整体一致性 FAIL。 / Base deployment complete; DSH integration PARTIAL; conformance FAIL.

本文件是当前工程状态与优先事项的统一入口，不是全局模型提示词。新会话先读本页、核对远端 main，再按需读取证据。旧 HOLD、模型选型和施工门槛仅是历史记录。状态来自 R14 已提交报告，本次交接整理未重新访问宿主。  
Start here and check main, then load only relevant evidence. This is not a global prompt. Old holds, model choices and installation gates are historical. This snapshot derives from the committed R14 reports, not a new host inspection.

## 1. 目标与职责｜Mission and roles

PACS 迁移的是工作能力而非长提示词。DSH 为本地主工作环境，MiMo 为本地推理核心，OpenClaw/微信为远程入口。ChatGPT 负责架构与独立审查，Codex 负责本机施工和 main 的日常主写入，MiMo 承担适合的真实任务。  
PACS transfers capabilities rather than giant prompts. DSH is the primary local harness, MiMo the inference core, OpenClaw/WeChat the remote entry. ChatGPT architects and reviews, Codex implements and normally writes main, MiMo executes suitable tasks.

质量优先，简单任务快速解决，复杂任务允许以时间换质量；确定性计算优先可靠程序；工具和推理档位按需选择。区分进展、等待和无进展；等待时释放推理资源，16 GiB 主机默认串行推理。重视真实观察、独立验收、短备忘及可信状态交接。  
Prioritize quality, use deterministic tools for exact work, select tools and reasoning on demand. Distinguish progress from waiting/stalls, release inference while waiting, and default to serial inference on the 16 GiB host. Prefer observation, independent checks and concise verified handoffs.

## 2. 当前生产基线｜Recorded production baseline

| 项目 / Item | R14 状态 / Status and evidence boundary |
|---|---|
| 主机 / Host | Mac mini M4 16 GiB, macOS; SSD stores models, clean code and redacted deliverables. |
| 推理 / Inference | Ollama loopback `127.0.0.1:11434`, `mimo-v2.6:9b-q4_K_M`, 64K, DSH `pacs-local-direct`; Off default, High optional. Configured local routes have no automatic paid fallback; global paid-egress control unverified. |
| DSH | Official 0.2.2-rc.5; Desktop/Headless bounded tasks verified. PACS Light optional, Standard/Minimal/PTC retained. R13 Desktop control connection timed out before task submission. |
| Skills / tools | C01–C12 project discovery, file/CLI/PTC and local MCP bounded tests passed. R14 C07 selected once with only skill exposed; general autonomous selection partial. |
| GitHub MCP | Headless scoped PASS: independent Keychain reference, 13 read-only GitHub tools + 3 resource helpers. Fixed W04 resource 983 bytes, blob `99ad0bfb5025dac57b132933677de317510eb455`. First attempt exceeded scope; second resource read matched. Desktop remote MCP NOT_TESTED/not configured. No token-wide grant audit. Existing gh remains available. |
| Computer Use | Guided TextEdit observation/edit/correction/readback R12; plugin switched off afterward, prior OS grants unchanged. Autonomous GUI unverified. |
| Jobs / Subagent / Goal | Bounded registered jobs and foreground child results verified; historical false completion retained. Goal memo/manual resume verified. |
| 任务恢复 / Recovery | R14 operator-started one-shot event listener resumed original DSH session after verified process exit. Duplicate and late cancelled events rejected. No resident scheduler, native job survival across reboot or exactly-once external effects demonstrated. |
| 微信 / WeChat | R9 live plugin; owner messaging and selected queries verified. R11 workspace text reduced, actual token savings unmeasured. R10 correlation candidate R14 offline 10/10, NOT deployed. Live long tasks, attachments, dedup remain pending. |
| 工作流 / Workflows | W01 bounded practice R12, W04 reviewed guide R13, W02/W03/W05 reviewed combined materials R14. Not five autonomous end-to-end PASS results. |
| 一致性 / Conformance | FAIL. R14 T05 unavailable-tool loops, T11 wrong contract downgrade. T01/T02/T07/T12 unscored in R14. Never pool scores across rounds. |

## 3. 当前优先事项｜Next priorities

[用户批准的待办 / Owner-approved backlog](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6#issuecomment-7700954416) 继续有效。以下顺序收敛 R14 后续工作，不扩大授权。 / The approved scope remains; the order below narrows R14 follow-up.

1. **P0 事实保真与跨会话交接 / Evidence fidelity and handoff.** R14 High retained stale production/candidate claims; a fresh verified-state session recovered the distinction. Pin sources and versions; independently check each claim. Pause side effects on unresolved contradictions; change method or start a clean session. Compare equivalent inputs; do not attribute improvement solely to High or fresh context. Preserve failures.
2. **P0 工具边界与停止 / Tool boundaries and stopping.** Reproduce T05/T11 on bounded tasks. No unavailable-tool loops or weakening common capability contracts. Candidate CLI is not promoted. Validate before changing live CLI; do not hardcode answers or silently modify core rules.
3. **P1 Desktop GitHub MCP.** Complete official Electron-managed scoped read-only configuration and a pinned resource read. No Headless flags for Desktop, no copied credentials or mandatory remote MCP for simple tasks. Headless scoped authentication already verified.
4. **P1 自主认知与事件恢复 / Adaptive effort and recovery.** Reuse existing presets, Off/High, CLI, Goal/Jobs/Session and Task Flow. Verify model-initiated selection and event-driven recovery through real work; R14 one-shot event handoff is not a resident service. Retain independent checks.
5. **P1 一致性复验 / Conformance.** Follow [original tests](tests/CONFORMANCE-TESTS.md), including unscored cases. Preserve R11–R14 failures. Only new complete evidence-backed acceptance may change current overall status.
6. **P2 维护与微信 / Maintenance and WeChat.** Keep R9 live. Review R10 candidate and arrange approved live tests if needed. Confirm a maintenance window for service recovery; no surprise restart. Active notices, attachments and long tasks remain pending.
7. **P3 跨平台 / Cross-platform.** Claude, Trae, WorkBuddy and Doubao remain NOT_TESTED; migrate after DSH maturity using account-level evidence.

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
