# PACS 本机施工交接｜Codex Local Engineering Handoff

**日期 / Date:** 2026-12-12 (UTC+08:00)  
**阶段 / Phase:** 基础部署完成，日常运行 / Base deployment complete, routine operation.
**状态 / Status:** R14 Headless MCP verified / integration partial / conformance failed / Issue #6 open.
**接手者 / Implementer:** Codex running locally on the user's Mac mini M4. Requested model: ChatGPT 6.3 Astra (user preference; exact availability and identifier must be verified in the installed Codex model picker). Do not silently change models.  
**唯一日常分支 / Sole working branch:** main.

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

**R10 · 2026-12-14** 基础部署完成，进入日常运行与持续优化。工作区精简仅完成候选核验。消息关联修复尚未热替换。保留 R9 运行环境。[本轮范围与证据](PRODUCTION-READINESS-2026-12-12.md)

Base deployment is complete. Routine operation and optimization continue. Workspace reduction was checked in memory. The message correlation fix remains in source only. R9 stays live. [Scope and evidence](PRODUCTION-READINESS-2026-12-12.md)

**2026-12-14** [R9 实测与用法](PRODUCTION-READINESS-2026-12-12.md)。微信硬件架构原样实收。保留已安装与运行中混淆的失败记录。Desktop 日常问答可选极简，标准保留。原绑定私聊已实收运行模型空列表，未触发推理。

[R9 usage and evidence](PRODUCTION-READINESS-2026-12-12.md). The owner confirmed exact architecture output. The installed-versus-running error is preserved. Minimal is optional for ordinary Desktop questions. Standard remains available. The owner received the empty running-model result without local inference.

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

第五轮私有目录为 `${PRIVATE_EVIDENCE_ROOT}/round5/`，脱敏交付为 `${WORKSPACE_ROOT}/runs/CODEX-20261212-R5/`。参见 [P8 §14](P8-OBSERVABILITY-2026-12-11.md#local-round5) 和[切换清单](PRODUCTION-CUTOVER-2026-12-12.md)。保留第四轮全部记录，不重跑全量 Headless。

Round 5 uses `round5/` under the private evidence root and `runs/CODEX-20261212-R5/` under the external workspace for redacted outputs. See [P8 §14](P8-OBSERVABILITY-2026-12-11.md#local-round5) and the [cutover checklist](PRODUCTION-CUTOVER-2026-12-12.md). Preserve round 4 records without repeating the Headless suite.

**第四轮 / Round 4 · PARTIAL**　独立标准账户的真实 Headless T1–T5 最终各连续通过三次。测试器 17 项回归通过。GUI、T6 与生产切换尚未通过，禁止启动原修改包。查看[第四轮结果](P8-OBSERVABILITY-2026-12-11.md#local-round4)与[生产切换集中审批清单](PRODUCTION-CUTOVER-2026-12-12.md)。  
Live Headless T1–T5 each passed three consecutive final trials under a separate standard account. All 17 validator tests passed. GUI, T6 and production remain pending. Keep the modified build out of service. See [round 4](P8-OBSERVABILITY-2026-12-11.md#local-round4) and the [cutover checklist](PRODUCTION-CUTOVER-2026-12-12.md).

**第四轮历史 / Desktop at round 4 · BLOCKED**　已创建独立非管理员测试账户，验证启动器在原账户拒绝执行。尚无测试账户前台图形登录证据。完整窗口、创建会话、模型选择、Off / High 的显示与报文、Standard 和权限、正常退出及两次重启、系统重新打开、启动后指令与应用完整性、T6 Computer Use 与 TCC 均未验收。第三轮 Host 结果不替代 GUI。  
**Desktop at round 4 · BLOCKED**　A separate standard account was created and the launcher rejected the production user. A foreground test login has yet to be observed. The full window, session creation, model selection, Off / High display and wire values, Standard and permissions, normal quit and two restarts, system reopening, post-launch instruction and application integrity, T6 Computer Use and TCC are unverified. Prior Host results cover only the Host.

## 1. 任务目标与授权｜Mission and authorization

将现有已接入 MiMo 的本地主控环境恢复为可信、轻量、稳定、可复现的 macOS Agent；完成 DSH Desktop/Headless、Ollama、OpenClaw 及微信入口的真实交互验收。Codex 是临时高级施工者，不替代 MiMo 成为生产默认模型。无需再次让 MiMo 承担开放式大型工程任务。  
Restore the existing MiMo-enabled control environment to a trusted, lightweight, stable and reproducible macOS agent; validate real interactions across DSH Desktop/Headless, Ollama, OpenClaw and WeChat. Codex is the temporary engineering implementer, not the default production model. Do not delegate open-ended engineering to MiMo.

用户计划开放 Codex 更大的本机权限。使用用户实际授权的普通账户权限，优先工作区读写与按需审批；仅对任务所需的本机路径扩权。获准后独立执行常规、可逆的诊断、候选配置、脚本、测试与脱敏仓库更新。替换生产应用、停机、持久权限变更、删除、提权、凭据轮换、外部传输敏感资料和付费操作须明确授权。不得默认 root、禁用 Gatekeeper/SIP/TCC、伪造签名、关闭远程认证或绕过审批。  
The user intends to grant broader local access. Use the actual authorized regular-user privileges, preferably workspace write with on-request approval, extending access only as needed. Once authorized, independently perform routine reversible diagnosis, candidate edits, scripts, tests and sanitized repository updates. Production app replacement, downtime, persistent permission changes, deletion, escalation, credential rotation, sensitive external transfer and paid actions require explicit authorization. Never default to root, disable Gatekeeper/SIP/TCC, fake signatures, remove remote authentication or bypass approvals.

Codex 本地执行不等于模型离线；不得把 API Key、会话原文、私人文件、完整配置或第三方异常指令发送到云端。秘密检查采用本地脚本，仅输出存在性、脱敏统计和必要哈希；公开仓库仅保存经过审查的摘要、无秘密代码和验收证据。  
Local Codex execution does not imply offline model inference. Do not send keys, raw conversations, private files, full configs or anomalous third-party instructions to a cloud service. Inspect secrets through local scripts emitting only presence, redacted statistics and required hashes. Publish only reviewed summaries, secret-free code and acceptance evidence.

## 2. 工作目录与证据｜Workspace and evidence

**第二轮有效政策 / Round 2 policy (2026-12-12)**

普通工程已切换到外置 SSD。只允许公开检出、已审查的无秘密代码、脱敏结果和普通候选。保持现有模型卷布局、加密及所有权设置不变。忽略所有权时，权限位不能证明用户隔离。含凭据配置、原始会话、Observer 原始输出、关键恢复材料及未分类项留在内置 FileVault 私有目录。  
Ordinary engineering work now uses the external SSD. Allow only the public checkout, reviewed secret-free code, redacted results and ordinary candidates. Keep the model volume layout, encryption and ownership settings unchanged. Mode bits on a volume ignoring ownership do not prove isolation. Keep credentials, sessions, raw Observer output, recovery materials and unclassified items in private internal FileVault storage.

```text
/Volumes/SSD/AI-Workspace/
  models/                                      # unchanged
  pacs-mimo-integration/
    repo/Artificial-Intelligence/               # public main
    runs/                                      # redacted only
    candidates/                                # no secrets
~/AIWorkspace/pacs-mimo-integration/            # original, retained
~/AIWorkspace/PACS-M0-20261212/                 # private manifests and diagnostics
~/Library/Application Support/PACS/private-backups/
```

```sh
WORKSPACE_ROOT=/Volumes/SSD/AI-Workspace/pacs-mimo-integration
PRIVATE_EVIDENCE_ROOT="$HOME/AIWorkspace/PACS-M0-20261212"
HISTORICAL_SOURCE_ROOT="$HOME/AIWorkspace/pacs-mimo-integration"
```

历史 P0–P8 的 `runs/` 均相对 `HISTORICAL_SOURCE_ROOT`。第三轮私有证据位于 `${PRIVATE_EVIDENCE_ROOT}/round3/`，原始 Observer 输出使用 `${PRIVATE_EVIDENCE_ROOT}/private-observer/`。`${WORKSPACE_ROOT}/runs/` 仅存放脱敏交付。  
Resolve historical P0–P8 `runs/` against `HISTORICAL_SOURCE_ROOT`. Round 3 private evidence resides in `${PRIVATE_EVIDENCE_ROOT}/round3/`, raw Observer output in `${PRIVATE_EVIDENCE_ROOT}/private-observer/`, and only redacted deliverables in `${WORKSPACE_ROOT}/runs/`.

应用、Keychain、运行配置、系统权限、LaunchAgents、Swap 与模型均保留原位。禁止向外置卷写原始证据。新会话先在内置私有目录运行 `/usr/bin/python3 -B workspace_guard.py`，按返回路径选择工程目录和日志目录。SSD 未挂载或校验失败时停止写入，禁止回退到同名空目录。  
Keep applications, Keychain, runtime configuration, OS permissions, LaunchAgents, swap and models in place. Raw evidence stays internal. Run `/usr/bin/python3 -B workspace_guard.py` in the private internal directory first and use the returned work and log paths. Stop writes if mount or integrity checks fail. Never use a placeholder directory.

不要在工程根目录 git init 或 git add -A；仓库仅在独立检出内操作。历史报告中的旧绝对路径保留原文，迁移映射单独记录。  
Never initialize Git or stage wholesale at the project root; use only the separate checkout. Preserve historical absolute paths verbatim and record a separate migration map.

本机路径（必须重新核验，不能以历史路径代替现状） / Host paths to revalidate:
- DSH app: `/Applications/DeepSeek Harness.app`; historical version 0.2.2-rc.3.
- DSH CLI: `/usr/local/bin/dsh`; Desktop is Electron-managed; do not use CLI `--profile desktop --dump-config`.
- DSH configs: `~/.dsh/profiles/{desktop,headless}/cordis.patch.yml`; global `~/.dsh/AGENTS.md`; custom presets `~/.dsh/.agent-presets/`.
- Ollama: `http://127.0.0.1:11434`; log `~/Library/Logs/pacs-ollama64.log`; LaunchAgent `ai.pacs.ollama64`; model store `/Volumes/SSD/AI-Workspace/models`.
- OpenClaw: `~/.openclaw/openclaw.json` (secret-bearing; inspect selected fields only).
- P6 报告 / Historical P6 report: `${HISTORICAL_SOURCE_ROOT}/runs/P6-20261211T015837/P6-final-report.md`.
- P8 原始观测 / Historical P8 observations: `${HISTORICAL_SOURCE_ROOT}/runs/P8-O-20261211T220719-080199`, `${HISTORICAL_SOURCE_ROOT}/runs/P8-O-20261212T000728-695041`, `${HISTORICAL_SOURCE_ROOT}/runs/P8-O-20261212T004343-635036`, `${HISTORICAL_SOURCE_ROOT}/runs/P8-O-20261212T010514-475028`. Check `timeline.jsonl`, `sessions-summary.json` and available local raw logs; missing evidence must be reported.
- Prior observer and patch candidates may exist in `~/Downloads/pacs_p8_observe.py` and `~/Downloads/pacs_p8_reasoning_patch.rb`; inspect provenance and code before running. Do not assume the reasoning patch was applied.
- 原始备份位于内置私有备份目录，按哈希查找。 / Locate original AGENTS recovery by hash under `~/Library/Application Support/PACS/private-backups/`.

先读以下文档，不把整个仓库或全部历史材料注入每轮 MiMo 请求。 / Read these first; do not inject the entire repository or history into each MiMo turn:
- [Repository working agreement](../../REPOSITORY-WORKING-AGREEMENT.md)
- [PACS constitution](../../01-CONSTITUTION.md)
- [Deployment current status](README.md)
- [P8 evidence and performance baselines](P8-OBSERVABILITY-2026-12-11.md)
- [Deployment log](DEPLOYMENT-LOG.md)
- [MiMo lightweight instruction candidate](MIMO-AGENTS.zh-CN.md)

## 3. 已知现状｜Known state and evidence limits

| Item / 项目 | State / 状态 |
|---|---|
| Hardware / 硬件 | Mac mini M4, 16 GiB unified memory; historical macOS 26.2 |
| Model / 模型 | `mimo-v2.6:9b-q4_K_M`, digest `cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86` |
| Ollama / 推理服务 | 0.40.21 historically; context 65536 observed; loopback native and /v1 protocol successes |
| DSH / 本地主控 | `pacs-local-direct`, OpenAI Chat Completions, base URL `http://127.0.0.1:11434/v1`; historical contextWindow=65536, maxTokens=32768; native tools preferred |
| P6/P7 | Historical native glob/read/write/readback/bash and Headless response evidence; Desktop model selection and session creation restored; full production tool parity not established |
| P8 | Direct short native request 0.51 s with think=false; /v1 reasoning_effort=none verified but variable latency; Desktop simple turns 127–223 s, T1 timeout and retries, roughly 20–30K displayed tokens |
| Resource / 资源 | Prior 90 samples: ~2.31 GiB swap-in, ~3.12 GiB swap-out; later swap used 11.30 GiB; 72 tool definitions on T1; causality not isolated |
| Prompt / 指令 | 31477-byte global file entirely made up of anomalous marked block; quarantine succeeded, identical hash reappeared |
| Integrity / 完整性 | FAIL: strict deep code-signature verification returned 1; sealed resource missing or invalid |
| OpenClaw/WeChat | Historical local candidate tests and production configuration reports; real production end-to-end owner-message and fail-closed routing not yet accepted |
| Reasoning levels / 档位 | Supported declaration in tagged DSH docs; current Desktop patch and actual Off wire behavior not established |

政策：DSH、OpenClaw、微信均以本地 MiMo 为生产推理核心；仅 DSH 可保留人工选择的付费 DeepSeek 备用模型，禁止自动回退。不要安装其他模型或改动现有模型权重。64K 是已验证协议配置，不是永久硬件约束；先精简上下文，再按需隔离测量 32K/64K，DSH 声明与 Ollama 实际容量匹配；避免已知 4K 安全预留冲突。  
Policy: DSH, OpenClaw and WeChat use local MiMo for production inference; only DSH may retain a manually selected paid DeepSeek fallback, never automatic. No new models or weight changes. 64K is a verified protocol setting, not an immutable hardware requirement; first reduce injected context, then isolate 32K/64K as needed with matching declared and actual context. Avoid the known 4K safety-reserve conflict.

## 4. 首轮前完整性审计（2026-12-12）｜Pre-handoff integrity audit

来源为用户提供的只读审计文本，10716 bytes，SHA-256 `bfbb733bc433430e94f3cc388115beb0ff70e7e2ba173b620d13befa97e67311`。不是 Codex 已直接执行的本机检查。  
Source: supplied read-only audit text, 10716 bytes, SHA-256 above; not a Codex-executed host check.

- AGENTS.md: 31477 bytes, marker true, SHA-256 `51d00dd282751c1ab2d4a1c00cc7074471dcce6881a06c652b63f4cdcab15b0d` exactly matches pre-quarantine hash. / 与隔离前哈希一致，证实字节级再生。
- 16 configs inspected; references in redteam, unrestricted and derived custom presets. / 16 份配置，第三方自定义预设引用；不能据此证明当前生效预设。
- 7 matched paths under DSH home; 57 matched paths under app Resources; both walks completed without reported truncation or errors. / 路径匹配数并非已确认被修改的独立文件数。
- Third-party artifacts: `dsh-go-unrestricted`, `dsh-purge-community`, state file, backup AGENTS, Desktop package `dsh-unrestricted-desktop` and corresponding vendor tarball. App has unpacked marker and multiple `.dshpurge.bak` files including pi-ai, system-prompt, agent-loop, sandbox/permission, tool pipeline, subagent, logging and Electron main. / 这些痕迹需要静态差异与来源核验，不能直接执行其代码或恢复脚本。
- `codesign --verify --deep --strict` exit 1, `a sealed resource is missing or invalid`. / 运行时可信门槛失败，禁止把当前应用视为可验证的原厂基线。

不能断言恶意、数据外泄、每个模块被篡改或具体写入进程；需本机独立证据。停止向该不可信 DSH 交付新的敏感任务，优先建立经官方签名/来源核验的候选环境。  
Do not claim malware, exfiltration, modification of every module, or a particular writer without evidence. Stop sending new sensitive tasks to the untrusted DSH; prioritize an independently verified vendor-signed candidate.

## 5. 施工顺序与退出门槛｜Work order and exit gates

以下为分阶段原始标准。第六轮起，R3 图形场景不再限制其他独立路径，P9 可并行验收。完整性、身份和高影响变更授权继续有效。

The original phase criteria follow. From round 6 onward, R3 GUI checks no longer block independent paths. P9 can proceed in parallel. Integrity, identity and high-impact approval requirements remain.

### M0 — 外置 SSD 迁移门槛 / External SSD migration gate

**限定范围通过 / Verified for public files only.** 核对外置物理设备、卷标识、模型同卷、容量、读写、写入者和目标冲突。只复制按摘要批准的普通代码。未知文件原地登记。公开仓库从官方远端重建并逐文件比对旧提交，旧 Git 元数据保留在内置盘。隔离暂存后独占发布，复核文件哈希、字节、模式、时间、Git 完整性和源端稳定性。保留原工作区，不合并已有目标。  
Check the physical device, pinned volume, model-store placement, space, access, writers and conflicts. Copy only approved code pinned by digest. Inventory unknown files in place. Rebuild the public checkout from the remote, compare the prior revision file by file and retain local Git metadata internally. Stage and publish exclusively, then verify hashes, bytes, modes, timestamps, Git integrity and source stability. Retain the original workspace. Never merge an occupied destination.

原始 P5C 日志和清单留在内置盘。唯一例外固定路径、原清单及其哈希、3,466 字节前缀哈希、3,506 字节全文件哈希及 40 字节增量。任何再变化重新阻断。ACL 回归覆盖普通文件、链接、悬空链接及带空格路径。  
Keep the P5C log and manifest internal. Bind the sole exception to the exact path, original manifest and digest, 3,466-byte prefix hash, 3,506-byte full hash and 40-byte delta. Block on further drift. ACL regression tests cover files, symlinks, broken links and spaces.

### I0 — 现状保全 / Inventory and preservation

- 读远程 main、检查本机 Git/工作目录、主机版本、Ollama 路由、进程及端口、有效配置、插件启用状态、可用磁盘及备份空间。仅输出脱敏值；不把原始日志送入模型上下文。
- 建立新私有 run 目录，记录时间、版本、配置/应用哈希、操作清单、日志位置；将生产配置、相关 presets、应用及恢复所需资料备份到私有位置（有足够空间、确实可读）；不要覆盖 P0–P8 或其他用户数据。
- 使用只读静态分析确认再生入口与差异；必要时用受控的文件变更监测关联进程。不要启动未经核验的第三方组件来测试其能力。检查应用签名、发布者、公证、官方版本与来源；记录可证实事实、未知与限制。
- Inspect main, local Git/workspace, OS, routes, processes, ports, effective config, plugins and storage. Create a private run directory, preserve required evidence and backups, verify readability, and identify regeneration and modifications statically or with bounded file monitoring. Do not execute unverified third-party code.

**Gate I0:** inventory, backup manifest, known/unknown diff and rollback feasibility recorded; if backup or trusted installer is unavailable, stop production changes.

### I1 — 可信运行时恢复 / Trusted runtime recovery

**第三轮历史 / Round 3.** 第二轮异常候选已退出，仍禁止重开。插件自身审计的应用动作与系统启动进程及旧副本路径吻合。只允许使用来自已验证 ZIP 的全新只读映像。先核对映像和应用哈希、签名、公证、只读状态及进程实际 profile。Desktop Host 三次启动通过，GUI 验收待独立标准账户授权。禁止把 Host 结果扩展到图形界面或生产。  
The round 2 instances exited. Do not reopen that copy. Plugin audit records match the observed Host process and old bundle path. Use the fresh read-only image built from the verified ZIP. Check image and application hashes, signing, notarization, read-only status and observed process profiles. The Desktop Host passed three starts. GUI validation awaits approval for a separate standard account. Host results do not cover GUI or production.

**第二轮失败 / Round 2 failure.** rc.5 初检通过，另行启动的实例引用生产配置，随后候选包完整性复验失败。停止使用该解包副本。保留原始 ZIP，隔离系统级重新打开路径、应用写入和生产配置后另建候选，重启前后均复核签名。不得靠改名还原备份。  
The rc.5 package passed intake. A separate instance referenced the production profile. Subsequent bundle checks failed. Stop using this extracted copy. Preserve the ZIP, isolate OS relaunch paths, application writes and production profiles, then rebuild and verify before and after relaunches. Do not restore by renaming backups.

优先使用官方来源且可验证签名/公证的同版本或经授权兼容版本，准备隔离候选；不要盲目覆盖 `.dshpurge.bak`、重新签名旧应用、运行第三方卸载脚本或拷贝全部污染 profile。逐项迁移必要的合法 provider、工具、历史状态及用户授权；隔离有问题的第三方注册和预设，不删除原证据。若官方同版本不可获得，记录阻塞及候选版本差异。生产应用切换/停机必须获明确批准，保留回滚路径；回滚旧修改应用仅用于恢复数据或经授权的隔离诊断，不把它重新标为可信。  
Use a verifiable vendor-signed/notarized same-version or authorized compatible candidate, isolated where supported. Do not blindly restore backup suffix files, re-sign the old app, execute third-party uninstall scripts or copy the contaminated profile wholesale. Migrate necessary legitimate providers, tools, history and user authorizations selectively. Quarantine problematic registrations/presets while preserving evidence. Obtain explicit approval before production switch/downtime. Keep rollback; reverting to a modified app does not make it trusted.

**Gate I1:** official candidate passes strict signature and applicable Gatekeeper verification; untrusted plugin not active; global marker absent and candidate AGENTS hash stable after two application relaunches; Desktop can create fresh sessions; Headless/other services regression checked. If any fail, do not advance to production acceptance.

### R1 — 基础本地链路 / Baseline local routing

恢复原生 Provider 与模型目录，校验 `/api/ps`、模型 digest、实际上下文、回包身份及 session/request 关联。检查 Native Executor、PTC Runtime/Workflow 依赖和权限预设（历史问题：关闭 PTC Runtime 导致 Standard 不可用；不匹配 sandbox/approval 导致 permissionPresets 不可用）。仅使用当前版本支持的字段；恢复合法用户权限而非绕过系统边界。  
Restore local provider/model catalog and correlate actual model/digest/context with session requests. Verify native tools, PTC Runtime/Workflow dependencies, and supported permission presets. Preserve authorized capabilities using supported configuration, not OS bypasses.

**Gate R1:** direct native and SSE success; Desktop and Headless each complete a fresh marker turn with correlated local-provider evidence. Actual no-auto-cloud-fallback negative test with isolated unavailable local target and no real paid request; report limitations if not safely testable.

### R2 — 轻量指令与性能 / Lightweight instructions and performance

仅在 I1 后安装 [轻量候选](MIMO-AGENTS.zh-CN.md)，备份并校验哈希。先同条件新会话隔离基线，再比较候选；团队模式关闭，单请求，无其他推理竞争，至少每组 3 次。记录实际 prompt/output/cache、工具数/Schema bytes、上下文容量、TTFB/首 SSE 数据分片、总延迟、模型加载、Prefill/generation（若可取得）、换页增量、重试与 HTTP 状态。不能用总 Token 直接当 Thinking Token。对照 Standard/Minimal 或实际支持预设，不假定 UI 有档位。  
Only after I1, install the lightweight candidate with backup/hash verification. Compare matched fresh sessions, one request at a time, team off, >=3 per condition. Record prompt/output/cache, tool count/schema bytes, context, TTFB/first SSE data, latency, load/prefill/generation where available, paging, retries and status. Do not treat total tokens as reasoning tokens. Compare actual supported presets.

核查版本匹配的 `reasoningEfforts`、`compat.supportsReasoningEffort`；若需要，先在无秘密的隔离 loopback fixture 验证实际 wire `reasoning_effort=none`，不是只看 UI。若 Off 省略字段，记录限制并选用最小受支持替代，不盲改应用包。Fast/Agent/Deep 先手动实现，自动路由随后评估；不要为了提速永久删除宿主工具。  
Inspect exact-version reasoning declarations and verify actual wire behavior in a secret-free isolated loopback fixture. A UI switch is not proof. If Off omits the field, document and use the smallest supported alternative; do not blindly patch the app bundle. Manual Fast/Agent/Deep before automatic routing; preserve on-demand host tools.

**Gate R2:** three consecutive fresh fixed-marker successes per accepted mode, no timeout/500/retry for those tests, measured median and maximum latency and context counts, stable instruction hash; proposed fast-mode median <=10 s (target, not historical guarantee); report unmet targets. If pressure persists after prompt/tool reduction, compare aligned 32K/64K candidates with rollback, one variable at a time.

### R3 — 工具与 GUI 验收 / Tool and GUI acceptance

从实际注册表生成精简工具指南及 macOS 操作说明，按需加载；不要把工具手册整体加入全局指令。先跑固定回复 T1、明确 bash 的 T2（uname -s）、自主选择工具的 T3、短多工具 T4（用户名、系统、内存、加载模型）；每项至少 3 次新会话。再在专用测试目录执行 glob/read/write/readback，校验随机 sentinel、真实调用和结果。GUI 使用无敏感数据的 Finder/TextEdit 测试，核对前台状态；缺 TCC 权限请用户按系统流程授予，不绕过。  
Generate concise on-demand tool guidance from the actual registry and macOS environment. Run T1, explicit bash T2, autonomous tool selection T3, and bounded multi-tool T4 at least three times each in fresh sessions; then disposable glob/read/write/readback with independently checked random sentinel and real tool events. Test Finder/TextEdit GUI with nonsensitive data and verify foreground state; request normal OS grants if needed.

**Gate R3:** correct results and matched invocation/result evidence, no unauthorized writes or network effects; GUI and host-access limits explicitly reported. Model self-report does not count.

### P9 — OpenClaw/微信及恢复 / OpenClaw, WeChat and recovery

在 DSH 稳定后独立核验 OpenClaw 生产默认与微信 agent 路由、模型、网关及子智能体实际回传；保留 owner allowlist 与身份认证。只读、无敏感输出的真实 owner 消息测试由用户发送；未经授权身份用隔离 fixture 验证拒绝，不向真实第三方发送消息。不开放公共命令入口、不关闭认证、不增加云端自动回退。验证服务重启后配置及模型路径、Ollama LaunchAgent 持久性；整机重启须用户同意。  
After DSH stabilizes, separately validate production OpenClaw default, WeChat agent, gateway and subagent result delivery. Preserve owner allowlist/authentication. User sends a harmless real owner message; test non-owner denial using isolated fixtures, not real third-party messages. No public command endpoint, authentication removal or automatic cloud fallback. Verify service restart persistence; obtain consent before rebooting the host.

**Gate P9:** actual owner-message response correlated to local inference and a harmless host tool; non-owner denied in fixture; no paid automatic fallback; persistence and rollback verified or explicitly pending.

## 6. 交付与持续维护｜Deliverables and continuity

Codex 自行编写、执行及测试必要的脚本/补丁，不只返回计划或要求用户手工编辑。每个门槛完成后写入本机 run 目录；M0/I1 阻塞时允许并行只读研究和候选测试，但不要并行发起推理或让多个 agent 修改同一配置。  
Implement and test required scripts/patches rather than merely returning plans or asking the user to edit manually. Record each gate in the private run directory. Read-only research and isolated candidate work may proceed in parallel while blocked, but avoid simultaneous inference or concurrent configuration writers.

最低本机交付 / Minimum private deliverables:
- `HANDOFF-RESULT.md`: completed, verified, failed, not tested, blockers, next action.
- `manifest.json`: relevant versions, redacted paths, SHA-256, test conditions, timestamps and artifact references.
- `tests-summary.json`: per gate and per trial, actual outcomes including failures.
- backup/rollback instructions and scripts, reviewed configuration diffs, redacted metrics. Raw logs remain private.

GitHub: read latest main, update [current status](README.md), append [deployment log](DEPLOYMENT-LOG.md) and [P8 evidence](P8-OBSERVABILITY-2026-12-11.md) or new dated report, update root CHANGELOG if substantive. Add only explicitly reviewed files; use direct main non-force commit against expected head, re-read remote after push, report commit SHA and checks. Never mark production PASS merely because documentation was committed. If write blocked, retain sanitized patch and report rather than force.  
仓库作为持续工程记忆，不依赖单次聊天。交付需给出下一位施工者明确路径、证据和可重现命令。 / Repository is durable engineering memory, not chat history. Provide explicit paths, evidence and reproducible commands for the next implementer.

## 7. 启动提示｜Start instruction

先检查工作区保护与 `PRIVATE_EVIDENCE_ROOT/round14/checked.json`。按需选择 PACS Light。严格禁止其他工具的任务应选用已限制工具的 Headless 组合。后台完成仍需同一 ID 的注册、终态和输出。Computer Use 已关闭，微信保持现状。

Check the guard and private R14 evidence. Use the optional light preset for routine work. For tool-restricted reviews, use a Headless composition exposing only the authorized tool. Match background registration, terminal state and output by ID. Computer Use is off. WeChat is unchanged.
