# PACS 本机施工交接｜Codex Local Engineering Handoff

**日期 / Date:** 2026-12-12 (UTC+08:00)  
**阶段 / Phase:** M0 (SSD migration), P8-I (integrity), P8-R (reliability), P9 (production acceptance)  
**状态 / Status:** READY FOR HANDOFF; HOST EXECUTION NOT STARTED; runtime integrity gate FAIL.  
**接手者 / Implementer:** Codex running locally on the user's Mac mini M4. Requested model: ChatGPT 6.3 Astra (user preference; exact availability and identifier must be verified in the installed Codex model picker). Do not silently change models.  
**唯一日常分支 / Sole working branch:** main.

## 1. 任务目标与授权｜Mission and authorization

将现有已接入 MiMo 的本地主控环境恢复为可信、轻量、稳定、可复现的 macOS Agent；完成 DSH Desktop/Headless、Ollama、OpenClaw 及微信入口的真实交互验收。Codex 是临时高级施工者，不替代 MiMo 成为生产默认模型。无需再次让 MiMo 承担开放式大型工程任务。  
Restore the existing MiMo-enabled control environment to a trusted, lightweight, stable and reproducible macOS agent; validate real interactions across DSH Desktop/Headless, Ollama, OpenClaw and WeChat. Codex is the temporary engineering implementer, not the default production model. Do not delegate open-ended engineering to MiMo.

用户计划开放 Codex 更大的本机权限。使用用户实际授权的普通账户权限，优先工作区读写与按需审批；仅对任务所需的本机路径扩权。获准后独立执行常规、可逆的诊断、候选配置、脚本、测试与脱敏仓库更新。替换生产应用、停机、持久权限变更、删除、提权、凭据轮换、外部传输敏感资料和付费操作须明确授权。不得默认 root、禁用 Gatekeeper/SIP/TCC、伪造签名、关闭远程认证或绕过审批。  
The user intends to grant broader local access. Use the actual authorized regular-user privileges, preferably workspace write with on-request approval, extending access only as needed. Once authorized, independently perform routine reversible diagnosis, candidate edits, scripts, tests and sanitized repository updates. Production app replacement, downtime, persistent permission changes, deletion, escalation, credential rotation, sensitive external transfer and paid actions require explicit authorization. Never default to root, disable Gatekeeper/SIP/TCC, fake signatures, remove remote authentication or bypass approvals.

Codex 本地执行不等于模型离线；不得把 API Key、会话原文、私人文件、完整配置或第三方异常指令发送到云端。秘密检查采用本地脚本，仅输出存在性、脱敏统计和必要哈希；公开仓库仅保存经过审查的摘要、无秘密代码和验收证据。  
Local Codex execution does not imply offline model inference. Do not send keys, raw conversations, private files, full configs or anomalous third-party instructions to a cloud service. Inspect secrets through local scripts emitting only presence, redacted statistics and required hashes. Publish only reviewed summaries, secret-free code and acceptance evidence.

## 2. 工作目录与证据｜Workspace and evidence

**存储修订 / Storage revision (2026-12-12):** 用户希望减少内置盘工程存储负担。旧目录 `~/AIWorkspace/pacs-mimo-integration` 是迁移来源及首次启动入口，不再是目标长期工作区；其实际卷、内容、Git 检出及活跃写入者均待本机核验。目标为 `/Volumes/SSD/AI-Workspace/pacs-mimo-integration`，先确认与已知模型目录处于同一预期外置物理卷，不能仅凭路径或目录存在判断已挂载。迁移尚未执行。  
The user prefers to reduce internal-drive engineering storage. The old home-relative project is the migration source and initial launch location, not the intended long-term workspace; actual volume, contents, checkout and writers require local verification. The proposed target is `/Volumes/SSD/AI-Workspace/pacs-mimo-integration`; verify that it is on the intended mounted external physical volume with the existing model directory, not merely a directory of that name. Migration has not been performed.

```text
/Volumes/SSD/AI-Workspace/
  models/                           # existing model store, unchanged
  pacs-mimo-integration/            # target project root, not yet verified
    repo/Artificial-Intelligence/  # separate public Git checkout
    runs/                          # copied historical evidence; append only
    runs/CODEX-<timestamp>/         # new private evidence/report
    candidates/                    # isolated test configs/scripts
    private-backups/               # large private artifacts, never staged
~/AIWorkspace/pacs-mimo-integration/
                                    # source retained until approved cleanup
~/Library/Application Support/PACS/private-backups/
                                    # existing critical recovery backups retained
```

应用、用户运行时配置、Keychain、LaunchAgents 与系统权限留在原位置；不迁移模型、不移动 Swap、不迁移整个 Home。关键配置保留独立恢复副本；大型应用备份和测试制品可在外置卷的受保护私有目录存放。外置盘格式、所有权、加密和访问边界不满足私有数据要求时，不将敏感证据复制至该盘；先报告阻塞。单盘不等于备份。目录迁移减少磁盘占用，不能直接降低统一内存或 Swap。  
Leave applications, user runtime configs, Keychain, LaunchAgents and OS permissions in place; do not move models, swap or the entire home. Retain independent critical recovery copies; large backups and artifacts may use a protected private external directory. Do not copy sensitive evidence if volume format, ownership, encryption or access boundaries are inadequate; report the blocker first. A single drive is not a backup. Storage migration does not directly reduce unified-memory or swap usage.

不要在工程根目录 git init 或 git add -A；仓库仅在独立检出内操作。历史报告中的旧绝对路径保留原文，迁移映射单独记录。  
Never initialize Git or stage wholesale at the project root; use only the separate checkout. Preserve historical absolute paths verbatim and record a separate migration map.

本机路径（必须重新核验，不能以历史路径代替现状） / Host paths to revalidate:
- DSH app: `/Applications/DeepSeek Harness.app`; historical version 0.2.2-rc.3.
- DSH CLI: `/usr/local/bin/dsh`; Desktop is Electron-managed; do not use CLI `--profile desktop --dump-config`.
- DSH configs: `~/.dsh/profiles/{desktop,headless}/cordis.patch.yml`; global `~/.dsh/AGENTS.md`; custom presets `~/.dsh/.agent-presets/`.
- Ollama: `http://127.0.0.1:11434`; log `~/Library/Logs/pacs-ollama64.log`; LaunchAgent `ai.pacs.ollama64`; model store `/Volumes/SSD/AI-Workspace/models`.
- OpenClaw: `~/.openclaw/openclaw.json` (secret-bearing; inspect selected fields only).
- Historical P6 report: `runs/P6-20261211T015837/P6-final-report.md` relative to project root; previous temporary backups may be gone; verify rather than assume.
- P8 observations: `runs/P8-O-20261211T220719-080199`, `runs/P8-O-20261212T000728-695041`, `runs/P8-O-20261212T004343-635036`, `runs/P8-O-20261212T010514-475028`. Check `timeline.jsonl`, `sessions-summary.json` and available local raw logs; missing evidence must be reported.
- Prior observer and patch candidates may exist in `~/Downloads/pacs_p8_observe.py` and `~/Downloads/pacs_p8_reasoning_patch.rb`; inspect provenance and code before running. Do not assume the reasoning patch was applied.
- Preserve original AGENTS backup under private-backups; locate by hash below, not by assuming a particular temporary path.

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

## 4. 最新完整性审计（2026-12-12）｜Latest integrity audit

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

### M0 — 外置 SSD 迁移门槛 / External SSD migration gate

1. 本机检查 `diskutil info /Volumes/SSD`、`df`、设备/挂载点、文件系统、实际可用空间、读写、所有权、私有目录保护、既有模型路径及当前源目录占用；核对项目内 Git 状态、符号链接、绝对路径引用、活跃进程/日志写入者。不可把未挂载时的内置盘同名目录当作 SSD；不可自动格式化、修复或改变卷安全设置。 / Verify actual external mount/device, filesystem, free space, writability, ownership/privacy, existing model store and source size; inspect Git state, symlinks, absolute references and active writers. Do not treat an unmounted placeholder as SSD or automatically format/repair/change volume security.
2. Codex 编写可重复执行、先检查后复制的迁移脚本；目标已存在时审计冲突，禁止覆盖不同内容。先在新目标或隔离 staging 中复制，保留必要元数据、隐藏文件、Git 工作树和未提交修改；不要跟随指向外部目录的符号链接，不复制模型权重。活跃写入者未静止时不得宣称一致快照；如需生产停机按原授权审批。 / Implement a repeatable preflight-and-copy script; audit existing target conflicts without overwrite. Copy to new target or isolated staging, preserving relevant metadata, hidden files, Git worktree and uncommitted changes; do not dereference external symlinks or copy model weights. No consistency claim while writers are active; obtain approval for production downtime.
3. 逐文件 SHA-256/数量/字节核验并检查权限、符号链接、Git HEAD、status、origin、必要脚本和历史清单；对源端在复制前后做一致性检查，报告不可读或未验证内容。单独保存迁移清单、路径映射、脚本及实际结果。 / Verify per-file hashes/counts/bytes, permissions, links, Git HEAD/status/origin, necessary scripts and historical manifests; check source consistency before/after copying, report unreadable/unverified items. Keep migration manifest, path map, script and actual results separately.
4. 经校验后将后续 Codex 工作目录、候选输出、新 run 目录改为 SSD 目标；检查仍引用旧路径的 observer、脚本及相关配置，最小修正新写入路径，不重写历史证据。生产路径切换若影响运行服务须按授权审批；无证据不得声明所有写入已切换。不默认创建符号链接或双向同步。 / After verification, use SSD for subsequent Codex work, candidates and new runs; inspect remaining old-path references and minimally redirect new writes without rewriting history. Obtain approval for service-affecting cutover; do not claim all writes moved without evidence. No default symlink or bidirectional sync.
5. 保留源目录不动作为迁移回退；核验新位置工作正常并独立备份后，仅经用户明确批准才清理旧副本。任何挂载失败、卷不匹配、空间/安全不足或校验失败均停止迁移，不在内置盘创建伪 SSD 目标；继续安全只读工作。 / Retain source unchanged for rollback; clean up only after target operation, independent backup and explicit user approval. Stop migration on mount/device mismatch, insufficient storage/privacy or failed checks, without creating an internal placeholder; continue safe read-only work.

**Gate M0:** intended external device and protected target verified; consistent copy and Git checks pass; new workspace path and all known remaining old references documented; source retained. If target cannot be used, report BLOCKED; proceed only with safe independent I0 investigation, not unapproved production changes. Once M0 passes, continue I0 from the SSD workspace.

### I0 — 现状保全 / Inventory and preservation

- 读远程 main、检查本机 Git/工作目录、主机版本、Ollama 路由、进程及端口、有效配置、插件启用状态、可用磁盘及备份空间。仅输出脱敏值；不把原始日志送入模型上下文。
- 建立新私有 run 目录，记录时间、版本、配置/应用哈希、操作清单、日志位置；将生产配置、相关 presets、应用及恢复所需资料备份到私有位置（有足够空间、确实可读）；不要覆盖 P0–P8 或其他用户数据。
- 使用只读静态分析确认再生入口与差异；必要时用受控的文件变更监测关联进程。不要启动未经核验的第三方组件来测试其能力。检查应用签名、发布者、公证、官方版本与来源；记录可证实事实、未知与限制。
- Inspect main, local Git/workspace, OS, routes, processes, ports, effective config, plugins and storage. Create a private run directory, preserve required evidence and backups, verify readability, and identify regeneration and modifications statically or with bounded file monitoring. Do not execute unverified third-party code.

**Gate I0:** inventory, backup manifest, known/unknown diff and rollback feasibility recorded; if backup or trusted installer is unavailable, stop production changes.

### I1 — 可信运行时恢复 / Trusted runtime recovery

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

先执行 M0 的挂载、容量与迁移核验，再进入 I0，立即进行可安全执行的只读调查、备份与候选建设；只有真正高影响或授权不明确的步骤才向用户提出一次集中批准。不要让用户反复复制诊断命令。优先交付 I1 可验证基线，再按门槛顺序推进，遇阻继续不依赖阻塞项的安全工作。  
Start with M0 mount, capacity and migration verification, then I0; proceed with safe read-only inspection, backups and candidate construction immediately; request consolidated approval only for material high-impact or unclear authorization. Do not repeatedly ask the user to copy diagnostic commands. Deliver a verifiable I1 baseline first, advance by gates, and continue safe independent work when blocked.

本交接仅记录与授权施工计划；ChatGPT 未在 Mac 上执行新命令、替换应用、禁用插件、验证 GUI 或接通 Codex。模型可用性、实际权限、目录是否存在均由本机接手者确认。  
This handoff records the plan and boundaries only. ChatGPT has not executed new Mac commands, replaced the app, disabled plugins, verified GUI or started Codex. Model availability, actual permissions and path existence must be confirmed locally.
