# 部署与验证日志｜Deployment and Verification Log

> **历史日志：不作为现行安装指令。** [现行状态 / Current state](../../../CURRENT-STATE.md).
>
> Historical deployment log, not active installation instructions.

**设备代号｜Device:** Mac mini M4 (AI controller)  
**日志起始｜Log started:** 2026-11-14  
**约定｜Convention:** FACT / USER_REPORTED / INFERENCE / PROPOSAL / UNKNOWN; NOT_STARTED / PARTIAL / VERIFIED

## 2026-11-14：初始安装与配置｜Initial Installation and Configuration

### 已观察记录｜Reported Evidence

1. **FACT — 用户提供的终端输出 / Supplied terminal output:** Apple Silicon ARM64, macOS 26.2, 16 GiB memory. Internal system disk approximately 228 GiB with 146 GiB available. Existing Node.js v22.22.3 and npm 10.9.8.  
   The host baseline is documented; no system packages were changed during this record-keeping action.
2. **FACT — 用户提供的 Docker 检查 / Supplied Docker check:** Docker CLI v29.7.1 and Compose v5.4.0 available, active context desktop-linux; daemon socket unavailable during inspection.  
   Docker Engine health remains unresolved and is not a blocker for the selected native desktop deployment.
3. **FACT — 用户提供的 Gatekeeper 输出 / Supplied Gatekeeper result:** DeepSeek Harness.app exists in /Applications. The macOS assessment returned accepted; source Notarized Developer ID; publisher Hangzhou DeepSeek Artificial Intelligence Co., Ltd.  
   This confirms app presence and macOS trust assessment, not application-level task correctness.
4. **USER_REPORTED — API 配置 / API setup:** Official DeepSeek API configured in the Harness application; user obtained a normal Chinese conversational response.  
   Selected provider/model identity and live API traces were not independently inspected.
5. **USER_REPORTED — 工具描述 / Tool description:** The Harness model listed file, shell, web, subagent, scheduling, and Office-related capabilities. It explicitly reported that it executed no commands and modified no files during that test.  
   This establishes that the model can describe tools; actual tool invocation and permission behavior remain NOT_TESTED.

## 2026-11-14：工具调用烟雾测试｜Agent Tool Smoke Test

### 测试条件与结果｜Test Setup and Outcome

**结论：核心读写与 Shell 工具基础验收通过（基于用户提供的 Harness 执行报告和 macOS 终端复核）。** 未由本仓库维护者或远程工具直接运行主机命令。  
**Result:** Baseline file-read, file-write, and shell execution checks passed based on user-supplied Harness output and a separate macOS terminal verification; no host command was run by the repository maintainer or remote assistant.

| 检查 / Check | 结果 / Outcome | 证据 / Evidence |
| --- | --- | --- |
| 输入文件读取 / Input file read | PASS | Harness reports `read` after path discovery; expected test line matched |
| 工作目录检测 / Shell `pwd` | PASS (user-reported tool invocation) | Harness reported the workspace root as `~/AIWorkspace` |
| 文件创建 / File creation | PASS | Harness reported `write` of `harness-smoke-test/output.txt` |
| 文件回读 / File read-back | PASS | Harness `read` returned `HARNESS_TOOL_TEST_OK` |
| 终端交叉验证 / Independent terminal check | PASS (user-provided output) | macOS `cat` printed `HARNESS_TOOL_TEST_OK` |

### 重要发现｜Workspace Root Mismatch

**FACT — 用户提供的工具记录 / User-supplied tool trace:** Harness 当前工作区为 `~/AIWorkspace`，而测试文件位于子目录 `harness-smoke-test`。首次按工作区根目录读取 `input.txt` 失败（not found），随后通过文件搜索定位后成功读取。  
**FACT — User-supplied tool trace:** The active workspace root was `~/AIWorkspace`, while files lived under `harness-smoke-test`. Reading `input.txt` directly from the root initially failed; path discovery located the test file and the subsequent read succeeded.

**判断 / Assessment:** 这是工作区选择与相对路径的使用差异，不是 DeepSeek API 失败。正式项目需明确工作区根目录和相对路径约定，避免跨项目误操作。  
**Assessment:** This is a workspace-root/relative-path mismatch, not an API failure. Define explicit project roots and relative paths to avoid cross-project actions.

### 证据界限与后续任务｜Evidence Limits and Follow-up

- 对模型声称调用了 `bash`, `read`, `glob`, `write` 的详细工具轨迹尚未独立读取；macOS 侧对输出文件的核验已由用户提供。  
  Individual tool-event telemetry was not independently inspected; the user supplied a separate terminal read of the output file.
- 尚未检查 Harness Desktop 的实际版本、真实审批设置、macOS 系统授权、自动化控制或备份恢复能力。  
  Desktop version, actual approval settings, macOS system permissions, native automation, and restore capability remain unverified.
- 后续先核查审批策略与工作区管理，再做有限、可逆的 macOS 自动化测试。  
  Next audit the approval policy and workspace management, then conduct a narrow, reversible native macOS automation test.

## 2026-11-14：版本、权限与插件发现｜Version, Permissions and Plugin Discovery

**USER_REPORTED — 设置截图 / User-provided settings screenshots:** 桌面版版本为 `0.2.2-rc.3`；默认 Agent 为 Standard；通用设置的新会话权限为“工作区内修改”；更新渠道显示“开发版”。插件列表中 Computer Use 和自定义插件索引均列为随附的实验性项目，截图显示它们尚未启用。  
**USER_REPORTED — Settings screenshots:** Desktop version is `0.2.2-rc.3`; default agent preset is Standard; new sessions default to Workspace Write; update channel shows Nightly/Development. Computer Use and Custom Plugin Index are bundled experimental items and appeared disabled.

**FACT — 官方发布与分发 / Official release and distribution:** 官方 `deepseek-ai/deepseek-harness` 发布 `dsh-v0.2.2-rc.3` 于 2026-11-13，属于预发布版本，官方该 Release 未提供 `.dmg` 附件；DeepSeek 官方网站提供桌面安装包。先前用户的 Gatekeeper 公证验证结果支持继续使用当前安装，无需为切换下载渠道而重装。  
**FACT — Official release and distribution:** The official `dsh-v0.2.2-rc.3` release was published on 2026-11-13 as a prerelease and had no `.dmg` release attachment; DeepSeek distributes the Desktop installer through its website. The user's prior Gatekeeper notarization check supports retaining the current installation rather than reinstalling merely to change the download channel.

**ASSESSMENT — 权限验证 / Permissions:** 以上通用默认权限不自动决定已有会话的权限。模型此前关于沙箱和批准的文字不构成独立配置审计；待检查当前会话权限和系统授权。  
**ASSESSMENT — Permissions:** A global default does not retroactively control existing sessions. The model's earlier assertions about sandbox and approvals are not an independent permissions audit; actual session and OS grants remain to be inspected.

**PROPOSAL — 插件策略 / Plugin strategy:** 先使用官方内置 Computer Use 与 MCP Manager，逐个进行可逆测试；Kanban、ModLens、Hindsight 和 Market 按版本、依赖与安全性审核后再决定安装。详见 [插件评估](PLUGIN-REVIEW-2026-11-14.md)。  
**PROPOSAL — Plugin strategy:** Validate bundled Computer Use and MCP Manager first with narrow, reversible tests. Assess Kanban, ModLens, Hindsight, and Market for exact-version compatibility, dependencies, and safety before installation; see [plugin review](PLUGIN-REVIEW-2026-11-14.md).

**NOT_TESTED:** 本次未安装或启用任何插件，未复核更新渠道变更，未取得 Mac 原生 Computer Use 的实际执行轨迹。  
**NOT_TESTED:** No plugin was installed or enabled in this record-keeping step; update-channel changes and macOS Computer Use execution were not tested.

## 2026-11-14：Computer Use（Finder）受控验收｜Bounded Native GUI Test

**USER_REPORTED — Harness 工具执行记录 / User-provided Harness tool report:** macOS 的 CUA `getCapabilities()` 报告辅助功能和屏幕录制权限均可用，桌面已解锁；`getState()` 成功枚举正在运行的应用。  
**USER_REPORTED — Harness tool report:** CUA `getCapabilities()` indicated macOS Accessibility and Screen Recording permissions available, with an unlocked session; `getState()` enumerated active applications.

**测试过程与失效恢复 / Test sequence and recovery:** Finder 起初没有可解析的标准窗口；`app.activate()` 与 `app.show()` 报告 `NATIVE_ERROR` / `-25201`。同一工具对 TextEdit 和 Chrome 激活成功。随后用 Shell `open -a Finder` 打开非敏感工作区目录，CUA 才枚举出屏幕上可见的标准 Finder 窗口；先激活 TextEdit，再切换 Finder，`foregroundChanged:true`；AX 树和窗口截图报告也与标准 Finder 窗口一致。  
**Test sequence and recovery:** Finder initially had no resolvable standard window; `app.activate()` and `app.show()` returned `NATIVE_ERROR` / `-25201`. Comparable activation of TextEdit and Chrome succeeded. A shell `open -a Finder` opened a non-sensitive workspace, after which CUA detected a visible standard Finder window; switching TextEdit to Finder yielded `foregroundChanged:true`, supported by a reported AX standard-window tree and screenshot.

**判断与限制 / Assessment and limits:** 本次证据支持“缺少 Finder 标准窗口是触发错误的重要因素”，不能仅据此推断所有 `-25201` 都由同一根因导致。用户提供的是 Harness 执行报告，未在本对话中提供可独立读取的原始 CUA 日志或截图。  
**Assessment and limits:** The absent Finder standard window is a plausible contributing cause of this incident, but not a proven universal explanation for `-25201`. The evidence is a user-supplied Harness report; raw CUA tool logs and screenshot were not independently inspected in this conversation.

**补充发现 / Additional finding:** 使用 `osascript` 向 System Events 查询前台应用时遇到 `-10004` 权限拒绝；未因此新增 macOS 自动化权限。本次 Finder 前台切换仍通过 CUA 成功。  
**Additional finding:** An `osascript` query through System Events returned `-10004` permission denial. No new macOS Automation permission was granted; Finder foreground activation still succeeded through CUA.

**范围与副作用 / Scope and side effects:** 仅创建并保留一个指向测试工作区的 Finder 窗口；未报告文件删除、移动、重命名、上传或系统设置修改。打开窗口使用 Shell，不属于纯 CUA 调用。  
**Scope and side effects:** Only a Finder window targeting the test workspace was opened and left visible. No file deletions, moves, renames, uploads, or system settings changes were reported. Window creation used the shell, so the workflow was not exclusively CUA.

**状态 / Status:** 有界 Finder CUA 测试 **PASS（用户报告）**；完整 macOS GUI 自动化能力 **PARTIAL / NOT FULLY TESTED**。  
**Status:** Bounded Finder CUA test **PASS (user-reported)**; broad macOS GUI automation remains **PARTIAL / NOT FULLY TESTED**.

### 设计决策｜Architecture Decisions

- **DECISION — 主 Harness 原生部署 / Native primary runtime:** Prefer the official macOS Desktop application over a Dockerized principal agent; future ancillary services may use Docker.  
  原生运行有利于 macOS 工具接入，但不保证自动获得系统级权限。 / Native runtime facilitates macOS tool access but does not automatically grant OS permissions.
- **PROPOSAL — 存储分层 / Storage tiers:** Internal SSD for controller, configuration, current work, and active indexes; external 1 TB SSD for heavy assets, archived projects, model files, and other bulk data.  
  迁移前核对卷格式、挂载点、性能与备份；暂不移动运行时目录。 / Before migration, verify volume format, mount stability, performance, and backup; do not move runtime directories yet.
- **DECISION — 系统保全 / Preserve services:** Leave existing Node.js, Docker/Colima, and unrelated background services unchanged during Harness acceptance.  
  不因部署顺便调整其他服务。 / Avoid unrelated environment changes.

### 仍需验证｜Outstanding Acceptance Work

- [x] 记录桌面端设置截图显示的版本 `0.2.2-rc.3` / Record Desktop version `0.2.2-rc.3` from the user-supplied settings screenshot.
- [ ] 复核 API 提供商与模型身份，完成一条可复现的短对话 / Check selected provider and model; run one reproducible short prompt.
- [x] 创建专用无敏感数据的测试工作区；由 Agent 实际读取与新建文件，并从 macOS 侧核验（用户提供交叉验证输出） / Verify read/write against a disposable workspace (user-supplied terminal cross-check).
- [x] 执行无副作用的 shell 查询（用户提供 `pwd` 的 Harness 执行报告；完整工具事件轨迹未独立审阅） / Harmless shell command reported by the user (`pwd`); raw tool-event telemetry not independently reviewed.
- [ ] 单独审计当前会话审批策略与系统授权；虽然 CUA 报告辅助功能与录屏权限正常、Finder 受控操作通过，但更广泛的权限策略仍需验收 / Audit current-session approvals and OS grants; CUA reported Accessibility/Screen Recording available and bounded Finder activation passed, but broader permissions remain unverified.
- [ ] 核对 1 TB SSD 的格式、卷名、挂载稳定性及备份方案后再决定正式工作区位置 / Verify external SSD format, mount reliability, and backup before selecting permanent workspace locations.
- [ ] 后续逐步接入可用的 Office Skill、MCP 和远程计算节点，分别验收 / Introduce Office skills, MCP, and remote workers incrementally and test each integration.

### 未执行与限制｜Not Executed and Limitations

未在用户 Mac mini 上远程执行命令、写文件、迁移数据、安装插件或调整系统权限。本次 GitHub 文档记录不是本机部署动作。  
No remote commands, file writes, data migration, plugin installation, or permission changes were performed on the user's Mac mini. Publishing this log is not a deployment action on the host.

官方 Harness 仍属于开发者预览软件，实际生产适用性与恢复流程尚未验收。不得把聊天回复、工具清单或 GitHub 提交等同于端到端运行验证。  
Harness remains a developer-preview system. Production suitability and recovery are unverified; a conversational reply, tool list, or GitHub commit must not be presented as end-to-end operational acceptance.

### 2026-11-14：批量插件部署计划｜Planned Plugin Batch

**PLANNED / NOT INSTALLED** — 用户要求改成集中批量安装，再统一验收。根据 0.2.2-rc.3 Desktop profile 的官方安装约束，拟选定四个固定版本：Kanban 1.11.3、Better Sidebar 0.32.1、Skill Center 0.4.1、DSH Market 1.73.19。  
**PLANNED / NOT INSTALLED** — The user prefers a coordinated batch and single validation round. Four exact package versions are proposed for the Desktop profile; this conversation has not executed those installation commands on the Mac.

安装前需退出 Desktop、校验随附 CLI 的版本并制作私有配置备份；安装过程任一失败即停止，不使用强制兼容豁免。完整候选对比、安装顺序与验收标准见 [插件评估](PLUGIN-REVIEW-2026-11-14.md)。  
Before installation, quit Desktop, verify the bundled CLI version, and create a private backup. Stop on error without compatibility bypass. Details are in [plugin review](PLUGIN-REVIEW-2026-11-14.md).

### 2026-11-15：本地模型运行时与模型选型研究｜Local Model Runtime and Model Selection Research

**状态｜Status: RECOMMENDED / NOT INSTALLED / NOT TESTED.** 本阶段根据官方公开文档和模型卡完成技术选型研究。首选建议为 Ollama + `qwen3.5:4b-q4_K_M`，Harness 通过本地 stdio MCP Server 调用本机 Ollama API；云端 DeepSeek API 继续作为主模型。  
**Status: RECOMMENDED / NOT INSTALLED / NOT TESTED.** This phase completed runtime/model research using official public documentation and model cards. The recommended first stack is Ollama + `qwen3.5:4b-q4_K_M`, called through a local stdio MCP server; the DeepSeek cloud API remains the primary model.

**关键核验｜Key verification:**

- DeepSeek Harness `dsh-v0.2.2-rc.3` 标签文档确认 MCP Client 支持 stdio 和 streamable-http；本地 stdio 进程可由 Harness 启动，并注册为模型可调用工具。 / The `dsh-v0.2.2-rc.3` tag documents MCP Client support for stdio and streamable-http; a local stdio process can be started by Harness and registered as a model-callable tool.
- Ollama 官方 macOS 文档支持 Apple M 系列 CPU/GPU；API 文档支持 JSON Schema 结构化输出、工具调用和 `keep_alive` 驻留控制。 / Ollama's official macOS docs support Apple M-series CPU/GPU; its API docs support JSON-Schema structured output, tool calling, and `keep_alive` residency control.
- Ollama Registry 当前列出 `qwen3.5:4b-q4_K_M` 约 3.3 GB；该值为模型文件大小，不是峰值运行内存。 / The current Ollama Registry lists `qwen3.5:4b-q4_K_M` at approximately 3.3 GB; this is file size, not peak runtime memory.
- Qwen 官方模型卡报告 Qwen3.5-4B 的 C-Eval 85.1、IFEval 89.8；这些是发布方基准，尚非本机实测。 / Qwen's official card reports C-Eval 85.1 and IFEval 89.8 for Qwen3.5-4B; these are publisher benchmarks, not host test results.

**重要成本发现｜Important cost finding:** 如果完整原文已经进入云端上下文，再转交本地模型不会减少已经发生的云端输入 Token。为实现真实节省，大批量本地资料必须通过 source_refs 交给本地 MCP Server，由它在只读路径白名单内读取并分块处理；云端只接收精简结果。  
If full source text has already entered the cloud context, forwarding it locally does not reduce the cloud input tokens already consumed. To achieve real savings, bulk local material must be passed as source_refs to the local MCP server, which reads and chunks it within a read-only path allowlist; the cloud receives only compact results.

**资源判断｜Resource assessment:** 16 GiB 主机首轮只测试 4B Q4_K_M，不直接部署 9B。首轮输入上限建议 8K–16K，实际上下文、KV Cache、内存压力、延迟和模型质量须在本机测量。模型先留在内部盘默认位置；外置 SSD 未核实前不迁移。  
On the 16 GiB host, test only the 4B Q4_K_M model first, not 9B. Start with an 8K–16K input cap; measure actual context, KV cache, memory pressure, latency, and quality on the host. Keep the model in the default internal location until the external SSD is verified.

**未执行｜Not executed:** 本次未访问 Mac mini 终端，未安装 Ollama、未下载模型、未修改 Harness 配置、未创建 MCP Server，也未执行本机性能或质量测试。  
No Mac mini terminal was accessed; Ollama was not installed, no model was downloaded, Harness configuration was not changed, no MCP server was created, and no local performance or quality tests were run.

详细研究、比较、来源及后续验收顺序见 [本地模型选型记录](LOCAL-MODEL-SELECTION-2026-11-15.md)。  
See [Local Model Selection Record](LOCAL-MODEL-SELECTION-2026-11-15.md) for detailed research, comparisons, sources, and acceptance steps.

## 2026-12-11：P6/P7 本地接入及 P8-O 稳定性故障｜Local Integration and Stability Incident

**PARTIAL / FAIL (T1 reliability)** — 用户提供的 Desktop 会话摘要确认本地 Provider `pacs-local-direct` 与 `mimo-v2.6:9b-q4_K_M`，两次简单问答完成但耗时约 127/133 秒，后续复杂任务及 T1 失败。90 个资源样本显示约 2.31 GiB Swap-in、3.12 GiB Swap-out；6 条推理请求中 4 条 HTTP 500，其中至少 3 条紧邻客户端断连日志。T1 记录 72 个工具、59981 字节 Schema；后续直接 SSE 测试 HTTP 200、13.12 秒。不能将故障归因于模型智力或 Runner 崩溃。  
**PARTIAL / FAIL (T1 reliability)** — Supplied Desktop session summary confirms the local provider/model; two simple turns completed in approximately 127/133 seconds, while the complex task and T1 failed. Across 90 resource samples, approximately 2.31 GiB swap-in and 3.12 GiB swap-out occurred. Four of six inference requests logged HTTP 500; at least three immediately followed client disconnects. T1 recorded 72 tools and 59981 schema bytes; later direct SSE returned HTTP 200 in 13.12 seconds. Neither model intelligence nor runner crashes are established as the cause.

现行本地优先政策、证据指纹、详细数据与下一步参见 [P8-O 专项报告](P8-OBSERVABILITY-2026-12-11.md)。先做单请求、新会话、Minimal/Standard 对照，再评估上下文容量；保持历史记录不变。未执行新本机测试或配置修改。  
See the [P8-O incident report](P8-OBSERVABILITY-2026-12-11.md) for the current local-first policy, evidence fingerprints, detailed data and next steps. Test one request at a time in fresh Minimal/Standard sessions before evaluating context capacity. Historical records remain unchanged; no new host tests or configuration changes were performed.

## 2026-12-12：全局提示词异常与复测｜Global Prompt Contamination and Retests

**PARTIAL** — 后续固定字符串任务已恢复正确回复，但仍耗时约 210–223 秒。会话导出揭示 300 行、31476 字节的第三方全局指令块，包含不适用的移动端环境及权限治理冲突。建议先私有备份并隔离该块，再新建会话对照测试；尚未执行本机隔离或验证 Thinking 档位。详见 [P8-O 报告第 7 节](P8-OBSERVABILITY-2026-12-11.md)（报告末尾）。  
**PARTIAL** — Later fixed-string tasks returned correctly but still took approximately 210–223 s. The export revealed a 300-line, 31476-byte third-party global instruction block with irrelevant mobile environment assumptions and authorization-governance conflicts. Back up privately and quarantine before fresh-session controlled testing. Host quarantine and reasoning-level verification have not been performed. See section 7 of the [P8-O report](P8-OBSERVABILITY-2026-12-11.md).

## 2026-12-12：全局指令再生与轻量基线｜Instruction Regeneration and Lightweight Baseline

**PARTIAL / BLOCKED** — 用户执行隔离后文件为空，但 Desktop 重启后 31477 字节标记块再次出现；随后固定字符串正确回复但耗时 215 秒、29.7K tok。确认存在再生机制，尚未定位实际写入进程及引擎修改范围。已按用户授权设计 [MiMo 轻量指令候选](MIMO-AGENTS.zh-CN.md)，未部署；先审计第三方插件注册和引擎完整性，再按受支持方式禁用/恢复，保留已授权主机能力。详见 [P8-O 报告第 8 节](P8-OBSERVABILITY-2026-12-11.md)。  
**PARTIAL / BLOCKED** — Quarantine emptied the file, but the 31477-byte marked block returned after Desktop relaunch. The next correct fixed-string reply took 215 s and displayed 29.7K tokens. Regeneration is confirmed; actual writer and engine modification scope remain unknown. The user approved the [lightweight MiMo instruction candidate](MIMO-AGENTS.zh-CN.md), not yet deployed. Audit registration and runtime integrity before supported disablement/recovery while preserving authorized host capabilities. See section 8 of the [P8-O report](P8-OBSERVABILITY-2026-12-11.md).

## 2026-12-12：完整性门槛失败与 Codex 本机交接｜Integrity Gate Failure and Local Codex Handoff

**FAIL / HANDOFF READY** — 用户只读审计确认异常 AGENTS 文件恢复哈希与隔离前一致；16 份配置、7 处 DSH home 路径匹配、57 处应用资源路径匹配；严格代码签名校验退出 1。实际修改范围和写入者未知，不能认定恶意。新增 [Codex 本机施工交接](CODEX-LOCAL-HANDOFF-2026-12-12.md)，优先可信恢复，随后性能、工具、OpenClaw/微信真实验收。未替换应用、未启动 Codex、未执行新本机测试。  
**FAIL / HANDOFF READY** — Supplied audit confirms identical regenerated global-file hash, 16 configs checked, seven home and 57 app resource path matches, and strict code-signature exit 1. Actual modification scope and writer remain unknown; malware is not established. Added the [local Codex handoff](CODEX-LOCAL-HANDOFF-2026-12-12.md) with trusted recovery first, then performance, tools and OpenClaw/WeChat acceptance. No app replacement, Codex launch or new host test occurred.

## 2026-12-12：外置 SSD 工作区修订｜External SSD Workspace Revision

**PROPOSED / NOT EXECUTED** — 根据用户希望减少内置盘负担的要求，将目标工程工作区指定为 `/Volumes/SSD/AI-Workspace/pacs-mimo-integration`，在 [Codex 交接文档](CODEX-LOCAL-HANDOFF-2026-12-12.md) 新增 M0 迁移门槛。先验证外置物理卷、空间、权限与隐私，再复制、校验、切换新工程输出；保留旧目录、历史记录及原模型目录。实际挂载、容量、源状态及迁移结果待本机验证，未授权删除原数据。迁移不直接解决内存或 Swap。  
**PROPOSED / NOT EXECUTED** — Following the user's preference to reduce internal-drive load, designate the external SSD project root and add migration gate M0 to the [Codex handoff](CODEX-LOCAL-HANDOFF-2026-12-12.md). Verify physical mount, space, permissions and privacy, then copy, validate and redirect new project output. Retain source, historical records and original model store. Mount, capacity, source state and migration remain to be verified locally; no source deletion authorized. Storage migration does not directly solve memory or swap pressure.

## 2026-12-12：本机预检及恢复保全｜Host Preflight and Recovery Evidence

**M0 BLOCKED / I0 PARTIAL / I1 BLOCKED** — 首次本机预检确认外置设备和源端清单，因目标保护不满足要求及历史日志差异停止复制。严格签名检查失败。已核对可再生同一全局指令的静态代码路径，并保全本机恢复副本。未运行第三方修复程序、替换应用、安装指令、启动推理或切换服务。详见 [专项报告第 10 节](P8-OBSERVABILITY-2026-12-11.md#local-m0-i0)。  
Host checks established the external device and source inventory. Target protection and a historical log discrepancy blocked copying. Strict signature verification failed. Static analysis identified code capable of reproducing the global file, and recovery copies were verified locally. No third-party repair, app replacement, prompt installation, inference or service switch occurred. See [section 10](P8-OBSERVABILITY-2026-12-11.md#local-m0-i0).

## 2026-12-12：分类迁移完成，候选复验失败｜Scoped Migration and Failed Candidate Recheck

M0 普通工程通过。P5C 仅放行精确差异，ACL 归属回归及私有恢复演练已记录。rc.5 官方包初验通过，Headless 模拟端点实测档位。出现另行启动的候选进程及包内容变化，签名和 Gatekeeper 复验失败。未替换生产应用。见 [第 11 节](P8-OBSERVABILITY-2026-12-11.md#local-round2)。  
Public M0 passed. The precise P5C exception, ACL regression and private recovery drill are recorded. Official rc.5 intake passed and Headless wire values were tested against a mock. A separate candidate launch and bundle changes were observed. Signature and Gatekeeper rechecks failed. Production was not replaced. See [section 11](P8-OBSERVABILITY-2026-12-11.md#local-round2).

## 2026-12-12：第三轮隔离候选及真实推理｜Round 3 Isolated Candidate and Live Inference

旧候选正常退出，100.7 秒监测未再生。将系统重新打开链路与插件应用审计相关联。新建只读 rc.5 候选，Desktop Host 初启和两次重启均保持完整。真实 Headless 对照中 11/15 轮完整结束。原始证据与公开工作区已分开标注。生产未切换。详见 [第 12 节](P8-OBSERVABILITY-2026-12-11.md#local-round3)。  
The prior candidate exited normally with no recurrence observed over 100.7 seconds. OS relaunch and plugin application evidence were correlated. A new read-only rc.5 candidate remained intact over the initial Desktop Host start and two restarts. Live Headless trials completed 11/15 end to end. Private evidence and public workspace roots are distinguished. Production is unchanged. See [section 12](P8-OBSERVABILITY-2026-12-11.md#local-round3).

## 2026-12-12 第四轮协议与工具回归｜Round 4 protocol and tool regression

**第四轮 / Round 4 · PARTIAL**　独立标准账户的真实 Headless T1–T5 最终各连续通过三次。测试器 17 项回归通过。GUI、T6 与生产切换尚未通过，禁止启动原修改包。查看[第四轮结果](P8-OBSERVABILITY-2026-12-11.md#local-round4)与[生产切换集中审批清单](PRODUCTION-CUTOVER-2026-12-12.md)。  
Live Headless T1–T5 each passed three consecutive final trials under a separate standard account. All 17 validator tests passed. GUI, T6 and production remain pending. Keep the modified build out of service. See [round 4](P8-OBSERVABILITY-2026-12-11.md#local-round4) and the [cutover checklist](PRODUCTION-CUTOVER-2026-12-12.md).

原始失败记录和历史统计均保留。V2b 为测试候选。仅用临时目录演练隔离与回退，未停机或修改生产。  
Original failures and historical metrics remain intact. V2b is a test candidate. Only temporary fixtures were used for quarantine and rollback. No production shutdown or changes occurred.

## 2026-12-12 第五轮现场核验｜Round 5 checks

第五轮已核实独立标准账户的前台登录。只读 Desktop 出现窗口并启动 Host，实际应用数据与 profile 的联合校验未通过，候选已正常退出。退出后签名、公证、清单、V2b 及九项核心配置通过复核。后续两次在启动前停止。模型选择、Off / High 报文、权限、两次重启、系统重开、运行中的 helper、TCC、T6 及 P9 均未通过完整验收。生产保持 HOLD。

Round 5 verified a foreground standard-user login. The read-only Desktop showed a window and started its Host. Combined application data and profile verification failed and the candidate quit normally. Post-exit signatures, notarization, manifest, V2b and nine core settings matched. Two later attempts stopped before launch. Model selection, Off / High requests, permissions, two restarts, system reopen, the running helper, TCC, T6 and P9 are still unverified. Production remains on hold.

[证据与范围](P8-OBSERVABILITY-2026-12-11.md#local-round5) · [切换审批清单](PRODUCTION-CUTOVER-2026-12-12.md) · [Runner 可行性](NATIVE-RUNNER-FEASIBILITY-2026-12-12.md)

[Evidence and scope](P8-OBSERVABILITY-2026-12-11.md#local-round5) · [Cutover approval](PRODUCTION-CUTOVER-2026-12-12.md) · [Runner feasibility](NATIVE-RUNNER-FEASIBILITY-2026-12-12.md)

## 2026-12-12 · R6 本地生产接入｜Local production paths

**FACT / PARTIAL**　[七项矩阵](PRODUCTION-READINESS-2026-12-12.md)。只读候选直连与工具回读、CLI、独立 MCP、主 Agent 和子任务回传已有记录。微信三条本地推理均已发出，用户确认收到。算术正确，两条系统查询无工具调用或结果。缩短输入仍有参数重试和回传偏差。完成离线配置校验。未切换生产、重启服务或改动认证。

**FACT / PARTIAL**　Direct vendor candidate, CLI, scoped MCP, main tool and child return recorded. Owner confirmed all three WeChat replies. Correct arithmetic, no tool evidence for either query. Reduced inputs still exhibited argument retries and reply deviations. Offline config checked. No production cutover, service restart or authentication change.

## 2026-12-12 · R7 按需认知与结果核验｜Adaptive effort and evidence

**第七轮 / Round 7**　[Issue #6 实测与审批](PRODUCTION-READINESS-2026-12-12.md)。微信确定性查询和精简时间工具分别在本机通过三次。真实微信未启用。DSH 完成多步分析，文件末尾换行未保留。生产变更仍须分别批准。

[Issue #6 trials and approvals](PRODUCTION-READINESS-2026-12-12.md). Both local status paths passed three trials each. Live WeChat remains unchanged. DSH completed the analysis but lost the trailing LF. Production changes require separate approvals.

**FACT / PARTIAL**　原生 Task Flow 本机恢复及重复唤醒拒绝通过。MiMo 直连基础视图识别通过。通用 exec 空参和 XML 错误仍保留。未更改生产配置、停机或发送微信。

**FACT / PARTIAL**　Local flow recovery, duplicate rejection and basic direct vision checks passed. Retain generic exec argument and XML failures. No production changes, downtime or WeChat sends.

## 2026-12-13 · R8 生产接入｜Production cutover

**第八轮 / Round 8 · 2026-12-13**　[生产实测](PRODUCTION-READINESS-2026-12-12.md)。微信 `/pacsnow` 已启用并由 owner 确认送达。原厂 rc.5 已安装，Headless 本地问答、Terminal 与文件回读有实证。范围控制失败，Desktop 新会话交互待验。

[Production results](PRODUCTION-READINESS-2026-12-12.md). The owner confirmed delivery. Vendor rc.5 is installed. Headless local answers, shell and file readback were observed. Scope discipline failed. Desktop chat remains unverified.

## 2026-12-13 · R8 续验｜Follow-up

**R8 续验 · 2026-12-13**　[实测与用法](PRODUCTION-READINESS-2026-12-12.md)。生产 Desktop 新会话及按需只读 MCP 已通过。文件模式完成限定编辑。保留通用执行范围、输出失真与轻量计算错误记录。

**R8 follow-up**　[Results and usage](PRODUCTION-READINESS-2026-12-12.md). A live Desktop turn, on-demand read-only MCP and scoped editing passed. General scope, reply fidelity and calculation failures remain on record.

## 2026-12-14 · R9 · FACT / PARTIAL

[R9 实测与用法](PRODUCTION-READINESS-2026-12-12.md)。微信硬件架构原样实收。保留已安装与运行中混淆的失败记录。Desktop 日常问答可选极简，标准保留。原绑定私聊已实收运行模型空列表，未触发推理。

[R9 usage and evidence](PRODUCTION-READINESS-2026-12-12.md). The owner confirmed exact architecture output. The installed-versus-running error is preserved. Minimal is optional for ordinary Desktop questions. Standard remains available. The owner received the empty running-model result without local inference.

首版校验器漏认 curl 的有界超时参数。只更新匹配规则并复查同一次候选记录。真实生产首版指引仍错误使用安装清单，恢复原文件并核验哈希。Task Flow 复用现有本机状态，按人工确认恢复。未启动新服务。

The verifier initially missed a bounded curl timeout. The same candidate trace was rechecked. The first deployed note still produced an inventory query and was rolled back with hash verification. Task Flow resumed on manual confirmation using existing local state. No service was added.

## 2026-12-14 · R10 · FACT / PARTIAL

基础部署完成，进入日常运行与持续优化。工作区精简仅完成候选核验。消息关联修复尚未热替换。保留 R9 运行环境。[本轮范围与证据](PRODUCTION-READINESS-2026-12-12.md)

Base deployment is complete. Routine operation and optimization continue. Workspace reduction was checked in memory. The message correlation fix remains in source only. R9 stays live. [Scope and evidence](PRODUCTION-READINESS-2026-12-12.md)

目录单次调用 8,995 输入 tokens，漏报接口。Off 漏算目录，校验触发 High 修正了数字，范围说明仍有偏差。

The directory trial used 8,995 input tokens and missed the endpoint. High corrected Off’s arithmetic after failed checks but misstated the evidence scope.

## 2026-12-14 · R11 · FACT / PARTIAL

本地 DSH 恢复为主工作环境。12 项项目技能已导入，Headless 完成 C03–C08 组合复核与原生只读 MCP 调用。Desktop PTC 完成 C07 审查，标准模式误调用等待工具。保留首次 Workflow 虚报后台执行的 FAIL，禁止将修正后的单次结果作为整体验收通过。[实测与复现](../../../adapters/platforms/deepseek-harness/test-results.md)

DSH is the primary local environment. Twelve project skills are installed. Headless ran a six-skill review and a native read-only MCP call. Desktop PTC completed C07 while Standard waited unnecessarily. The first false background claim still fails conformance. [Results and commands](../../../adapters/platforms/deepseek-harness/test-results.md)

微信仅完成已批准的群聊与心跳说明迁出。保留原件，按需 read 回读一致。已安装加载器的七份正文从 15,675 降到 11,465 个 UTF-16 单元，减少 4,210（26.9%）。其余六份不变。该数值只衡量工作区正文，未测推理 Token 降幅或自主按需触发。没有重启 Gateway 或调整权限、绑定和模型。

The two approved WeChat guidance sections were backed up and moved to on-demand reading. Seven loaded bodies fell by 4,210 UTF-16 units (26.9%). The other six files were identical. Readback passed. Token savings and autonomous selection remain unmeasured. Gateway, permissions, binding and model were left in place.

## R12 · PACS Light · 2026-12-14

Desktop 新增可选轻量模式，保留原厂预设。DSH 原生只读 MCP 计数与受引导的 TextEdit 回读已核验。自主选择 C07 后执行了两次额外目录查询。Goal 恢复停在用户暂停状态。保留一致性 FAIL。[W01 交付和失败记录](../../../adapters/platforms/deepseek-harness/test-results.md)

Desktop now offers an optional light preset. Native MCP count and guided TextEdit readback were verified. The C07 trial exceeded its scope. The restored goal remains paused. Conformance still fails. [W01 evidence](../../../adapters/platforms/deepseek-harness/test-results.md)

## R13 · W04 · 2026-12-14

[日常指南](../../../adapters/platforms/deepseek-harness/DAILY-USE.md) 分开选择工具与推理档位。Headless 首稿回读成功但给出了错误的禁工具建议。外部反馈后在原会话修正。整体一致性仍为 FAIL。

[Daily guide](../../../adapters/platforms/deepseek-harness/DAILY-USE.md) separates tool selection from reasoning. The first Headless draft passed file readback but misrouted a tool-free review. Explicit feedback and session resume corrected it. [Evidence](../../../adapters/platforms/deepseek-harness/test-results.md)

## R14 · 2026-12-14 · [授权范围 / Scope](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6#issuecomment-7700954416)

[DSH 证据](../../../adapters/platforms/deepseek-harness/test-results.md) · [值班卡和自测](../../../adapters/platforms/deepseek-harness/DAILY-USE.md)。Headless 使用独立只读 GitHub MCP 取得固定版本原文。Desktop 未配置该服务。一次事件续接完成，模型仍沿用了错误状态。保持整体一致性 FAIL。微信生产仍为 R9，未切换或重启。

[DSH evidence](../../../adapters/platforms/deepseek-harness/test-results.md) · [Operator card and practice](../../../adapters/platforms/deepseek-harness/DAILY-USE.md). Headless verified a pinned file via read-only GitHub MCP. Desktop lacks this connection. One event resumed the session but the model retained stale claims. Conformance still fails. WeChat stayed on R9.

## 参考资料｜References

- [DeepSeek Harness official repository](https://github.com/deepseek-ai/deepseek-harness)
- [DeepSeek Harness safety notice](https://github.com/deepseek-ai/deepseek-harness/blob/master/SAFETY.zh.md)
- [PACS repository working agreement](../../REPOSITORY-WORKING-AGREEMENT.md)
- [PACS constitution](../../01-CONSTITUTION.md)
