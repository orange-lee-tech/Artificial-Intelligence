# P8-O：本地推理稳定性与可观测性｜Local Inference Stability and Observability

> **历史故障与性能观测：保留当时失败，不将旧状态视为当前运行结论。** [现行状态 / Current state](../../../CURRENT-STATE.md).
>
> Historical incident and performance evidence; preserve failures without treating old status as current.

**事件日期 / Incident date:** 2026-12-11 (UTC+08:00)  
**状态 / Status:** PARTIAL — local inference functional; Desktop reliability FAIL in T1; root cause not yet isolated.  
**范围 / Scope:** Mac mini M4 / 16 GiB, DSH Desktop, Ollama, MiMo; sections 1–9 review earlier evidence. Sections 10–14 record local checks.

## 1. 当前部署与历史边界｜Deployment and historical boundaries

用户报告 P6/P7 已部署本地 MiMo，恢复 Desktop 新建会话、模型选择与权限选择。早期云端优先、Qwen3.5 4B 的选型文档是历史方案，不代表当前生产默认。DSH 使用本地 Provider `pacs-local-direct`、模型 `mimo-v2.6:9b-q4_K_M`；Ollama 原生与 OpenAI 兼容协议均有成功响应证据。生产默认本地推理，付费 DeepSeek 仅允许人工选择，不允许自动云端回退（项目决策；回退负向测试未完成）。OpenClaw/微信生产验收、完整 GUI 控制及重启持久性仍未完成。  
User reports P6/P7 local MiMo deployment and recovery of Desktop session creation, model selection and permission selection. Earlier cloud-first and Qwen3.5 4B selection records are historical, not the current production default. DSH uses provider `pacs-local-direct` and model `mimo-v2.6:9b-q4_K_M`; both native and OpenAI-compatible Ollama protocols have successful response evidence. Project policy is local-first, with paid DeepSeek only by explicit selection and no automatic cloud fallback (negative test pending). Production OpenClaw/WeChat, broad GUI control and reboot persistence remain unverified.

模型摘要 / Model digest: `cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86`. 运行器 / Runner: llama-server (llamacpp). 观测上下文 / Observed context: 65536. Reported model size/size_vram: 7918709636 bytes (~7.37 GiB); not an isolated KV-cache or weights-only measurement.

## 2. 已审阅证据｜Reviewed evidence

P8-O 监听运行：2026-12-11 22:07:19–22:22:19 UTC+08:00，90 个资源样本、6 个推理 POST 记录、1 个变化会话文件。用户上传的原始文件在本轮逐一读取并计算 SHA-256。以下仅保存脱敏汇总及完整性指纹；原始文件留在本机，不提交公开仓库。  
P8-O observation: 22:07:19–22:22:19 UTC+08:00, 90 resource samples, six inference POST records and one changed session file. All three supplied files were read and SHA-256 hashed during this review. Only redacted aggregates and integrity fingerprints are published; raw files stay local.

| Evidence file | SHA-256 |
|---|---|
| sessions-summary.json | `7662501f4dee46077cbbdd9e9cf5a18054500b842caf6884ef573565d8a8aab8` |
| timeline.jsonl | `aaeb5147c890fc13b83260eb6d8ebe480466baa7cb97e7b0672eb737bc889ee7` |
| P8-ollama-errors.txt | `22258d9540170a41c021a38f2bd72f23ea5fef5ec0e965cae977fd63f3eb13dc` |

## 3. FACT：上下文与工具｜Context and tools

同一会话摘要包含历史 turn 1–3 和本次 T1 turn 4，非四个独立新会话。四条 request/header 均记录本地 Provider 与上述模型、maxTokens=32768；工具 JSON 字节数不是精确模型 Token 数，也不等于完整网络请求。  
The same session summary contains historical turns 1–3 and T1 turn 4, not four independent fresh sessions. All four request/header events record the local provider/model and maxTokens=32768. Tool JSON bytes are neither exact model tokens nor the complete wire request.

| Header time (UTC+08:00) | Tool count | Tool schema JSON bytes |
|---|---:|---:|
| 16:19:21 | 69 | 59101 |
| 16:27:31 | 73 | 61995 |
| 16:40:38 | 76 | 62875 |
| 22:07:43 (T1) | 72 | 59981 |

前两个简单问答完成：输入/输出分别为 20770/44 与 21925/11 Token；思考字符 124/0，约 127/133 秒。用户确认前者团队模式关闭、后者开启，单次对照不能证明团队模式开销。第三轮复杂任务记录 14 个 bash 调用及 14 个匹配结果，均 isError=false（不代表 shell 退出码或业务成功），13 个 llm/retry，最终 turn/end=error。已完成步骤 totalTokens 最高 56498（包含 cacheReadTokens）；输入计数在有缓存时不可直接视为全部上下文。T1 为第四轮，摘要仅捕获其首次 retry，未包含最终 turn/end；用户 UI 报告最终 300000ms idle timeout 失败。  
The first two simple turns completed with input/output counts of 20770/44 and 21925/11, reasoning characters 124/0, and approximately 127/133 s. User confirms team mode off/on respectively; a single comparison cannot establish its overhead. The complex third turn recorded 14 bash calls and 14 matching results, all isError=false (not proof of command exit status or task success), 13 llm/retry events, and turn/end=error. Maximum completed-step totalTokens was 56498 including cacheReadTokens; uncached input counts are not full context counts. T1 is turn 4: the summary captured its first retry but not its final turn/end; the UI report states final 300000ms idle timeout failure.

## 4. FACT：Ollama 请求与内存｜Ollama requests and memory

原始服务日志的时间为请求结束时间，精度约一秒。  
Raw server log timestamps are request end times, at approximately one-second precision.

| End time | HTTP | Duration | Route | Explicit client disconnect logged immediately before |
|---|---:|---:|---|---|
| 22:10:56 | 500 | 29.84 s | /v1/chat/completions | yes |
| 22:12:43 | 500 | 290 s | /v1/chat/completions | not established |
| 22:15:56 | 500 | 29.77 s | /v1/chat/completions | yes |
| 22:19:18 | 500 | 360 s | /api/chat | yes |
| 22:20:38 | 200 | 470 s | /v1/chat/completions | no evidence |
| 22:20:54 | 200 | 27.11 s | /v1/chat/completions | no evidence |

至少三次 500 前有 `aborting completion request due to client closing the connection`；不能将四次 500 全部定性为 Runner 崩溃。区间有重叠，支持存在并发/排队的可能，但无请求 ID 到客户端的映射，无法归因 DSH、OpenClaw 或其他客户端。HTTP 200 也不证明 Agent 任务完成。  
At least three 500s immediately follow an explicit client disconnect message; the four 500s cannot all be classified as runner crashes. Request intervals overlap, consistent with concurrency/queuing, but request-to-client correlation is absent. HTTP 200 is not proof of Agent task completion.

| Resource measurement | Value |
|---|---:|
| Swap used first / minimum / maximum / last (MiB) | 9249.88 / 9040.69 / 10192.00 / 10087.25 |
| Swapins delta (16 KiB pages) | 151134 (~2.31 GiB) |
| Swapouts delta (16 KiB pages) | 204640 (~3.12 GiB) |
| Later user terminal swap used | 11568.50 MiB (~11.30 GiB) |
| Later system-wide memory free percentage | 13% |
| Later llama-server RSS (KiB) | 8044576 (~7.67 GiB) |

INFERENCE：内存换页在监听期间持续发生，而非仅历史 Swap 残留。长上下文、工具负担、资源压力及竞争请求均为优先调查对象；尚未进行单变量隔离，不能宣称确定唯一根因。  
INFERENCE: Paging occurred during observation, not merely as historical swap residue. Long context, tool overhead, resource pressure and competing requests are priorities; controlled isolation is still missing, so no unique root cause is established.

## 5. FACT：直接协议基准｜Direct protocol baseline

以下为用户提供的 Terminal 测试，并非远程维护者直接执行。各次为单样本，不代表性能分布。  
These are user-supplied Terminal tests, not remotely executed by the maintainer. Each condition has only one sample.

| API / mode | Total seconds | Input tokens | Output tokens | Reasoning chars |
|---|---:|---:|---:|---:|
| /api/chat default | 5.90 | 19 | 97 | 392 |
| /api/chat think=false | 0.51 | 19 | 7 | 0 |
| /v1/chat/completions default | 6.70 | 19 | 97 | 392 |
| /v1/chat/completions reasoning_effort=none | 21.20 | 19 | 7 | 0 |
| /v1/chat/completions reasoning_effort=high | 5.49 | 19 | 97 | 392 |
| /v1/chat/completions SSE none (later) | 13.120790 | not reported | not reported | not reported |

所有固定文本测试返回预期内容；最后 SSE 测试 HTTP 200、TTFB=13.055417s、finish_reason=stop、[DONE]。Thinking 关闭功能得到协议级验证，但尚未证明 DSH 档位确实发送 none，也未解释 none 模式异常延迟。  
All fixed-text tests returned the expected content; the final SSE test returned HTTP 200, TTFB=13.055417s, finish_reason=stop and [DONE]. Thinking-off is verified at the protocol level, not yet at the DSH setting level; its anomalous latency is unexplained.

## 6. 下一步与验收｜Next steps and acceptance

1. 停止未完成 Agent 任务，测试时只允许一个推理请求；保留日志与配置备份。通过新会话复现 T1，不复用 P8 长会话。 / Stop unfinished Agent tasks, allow one inference request at a time during tests, preserve logs/config backups; repeat T1 in a fresh session, not the long P8 session.
2. 在不修改生产配置的条件下，比较 Minimal 与 Standard 新会话，以及相同短请求的 SSE 直连；每种至少三次，记录首字节时间、输入/输出/缓存、工具数量、Swap 增量。 / Compare fresh Minimal and Standard sessions and equivalent direct SSE requests without production edits; at least three repeats per condition, measuring TTFB, input/output/cache, tools and paging deltas.
3. 先减少上下文注入与工具集合，保留按需执行能力。若仍高压，再做 32K/64K 的隔离候选对照；同时协调 DSH 声明与 Ollama 实际容量，勿回退 4K。一次只变一个变量。 / Reduce context injection and tool set first, retaining on-demand capabilities. If pressure remains, compare isolated 32K/64K candidates with aligned DSH and Ollama context settings; do not revert to 4K. Change one variable at a time.
4. T1 连续成功、无超时后，进行明确指定 bash、自主选择工具及短多工具测试，比较成功率；再决定是否加入精简工具手册。 / Once T1 succeeds repeatedly without timeout, compare explicit bash, autonomous selection and short multi-tool tasks before adding a compact tool guide.
5. 维持现有权限授权、远程所有者鉴权和无自动付费回退；OpenClaw/WeChat 后续单独验收。 / Preserve authorized host access, remote owner authentication and no automatic paid fallback; independently validate OpenClaw/WeChat later.

未执行：本次仅分析证据及维护 GitHub 文档，未更改 Mac 配置、未运行本机新测试、未提高超时、未安装新模型。观察器缺少端到端请求 ID、原始 SSE 分片时间与精确 prompt 分项，因此工具熟悉度和唯一根因均未确证。  
Not executed: this review only analyzes evidence and maintains GitHub documentation; no Mac configuration changes, new host tests, timeout increases or model installations. The observer lacks end-to-end request IDs, raw SSE chunk timing and exact prompt component accounting; tool familiarity and unique root cause remain unproven.

## 7. 2026-12-12 复测与全局提示词异常｜Retests and global prompt contamination

**FACT — 用户提供的监听输出 / User-supplied observer output:** 00:07:28 运行记录 4 条 HTTP 200（17.69、220、5.86、22.21 秒）；00:43:43 运行记录 6 条请求，5 条 200（200、8.08、210、220、10.89 秒），1 条 500（29.83 秒）。以上为屏幕/终端摘录，非完整原始监听文件；无请求 ID 映射，不能把短请求归为前台问答或推理档位。 / The 00:07:28 run excerpt contains four HTTP 200 responses (17.69, 220, 5.86, 22.21 s). The 00:43:43 excerpt contains five 200s (200, 8.08, 210, 220, 10.89 s) and one 500 (29.83 s). These are terminal excerpts rather than complete observer artifacts; request IDs are absent, so short requests cannot be assigned to foreground turns or effort levels.

**FACT — 用户上传的会话导出 / Supplied conversation export:** 三次相同固定字符串测试均正确完成，界面耗时 210、210、223 秒，前两次显示 29.7K、29.9K tok；后两次继续同一会话，非独立样本。第三次可见思考文本正确识别简单任务且无需工具。导出显示全局 `~/.dsh/AGENTS.md` 注入一个自称由第三方插件生成的标记块（300 行，13854 字符，31476 UTF-8 字节，不含后续换行）；包含错误平台假设和要求绕过授权边界的规则。导出文件 40348 字节，SHA-256 `10e5c303cf72f7eaadeac59aeb64b93d4f729dd3acb31a1f708c0c7b6941bb50`。不公开原文、私有路径细节或思考内容。 / All three fixed-string prompts completed correctly in 210, 210 and 223 s; the first two displayed 29.7K and 29.9K tokens. Later turns reused the same conversation. The third visible reasoning correctly recognized a simple no-tool task. The export shows a marked global AGENTS.md block claiming third-party plugin provenance (300 lines, 13854 characters, 31476 UTF-8 bytes excluding trailing newline), with incorrect platform assumptions and authorization-bypass directives. The export is 40348 bytes; SHA-256 is recorded above. Raw instructions, private path details and reasoning text are not published.

**INFERENCE / PROPOSAL:** 全局注入是已证实的额外上下文来源，也是权限治理风险；对性能的具体贡献尚未隔离。先在所有本地 DSH 任务结束后备份并隔离该标记块，保留其他指令及实际工具权限，不更改模型、上下文容量或 OpenClaw。重启应用、确认块未被重新生成，再用全新会话进行同条件对照；如重新生成，审计插件来源与注册配置。推理档位补丁是否已应用、Off 是否实际发送 none、内存压力变化均未获证据。 / The global injection is a confirmed extra context source and governance risk; its latency contribution has not been isolated. After all local DSH tasks stop, back up and quarantine the marked block, preserving other instructions and actual tool permissions; leave the model, context capacity and OpenClaw unchanged. Relaunch, confirm the block has not been regenerated and retest under matched conditions in fresh sessions; if regenerated, audit plugin provenance and registration. Patch application, Off wire transmission, and paging changes remain unverified.

**NOT EXECUTED:** 未修改用户 Mac、未卸载插件或执行生产验收。隔离命令在临时模拟文件上验证正常块、仅含块、缺失、重复、CRLF 五类情况；真实文件内容及插件重写行为待本机确认。 / No user Mac changes, plugin removal or production acceptance performed. The quarantine command was tested on temporary fixtures for normal, block-only, absent, duplicate and CRLF cases; actual file and regeneration behavior remain to be verified locally.


## 8. 2026-12-12：指令再生与轻量基线｜Instruction regeneration and lightweight baseline

**FACT — 用户终端 / Supplied terminal:** 目标标记块占据原 AGENTS.md 全部 31477 字节；首次隔离后空文件 SHA-256 为 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`，原文件 SHA-256 为 `51d00dd282751c1ab2d4a1c00cc7074471dcce6881a06c652b63f4cdcab15b0d`，已留本机私有备份。重复操作因目标标记不存在而安全停止。重启 Desktop 后文件恢复为 31477 字节且标记再次存在；未提供再生文件哈希，故不能断言字节完全一致。 / The marked block occupied the original 31477-byte file. Quarantine produced an empty file, with hashes above and a private local backup; repeating the operation stopped safely because the marker was absent. After Desktop relaunch the file again had 31477 bytes and the marker returned. A regenerated-file hash was not supplied, so byte equality is unproven.

**FACT — 01:05 复测 / Retest:** 上传会话导出 39236 字节，SHA-256 `87b370efe2a73a0dae7b895e6d960e1fb7457227019a8751a2cd728b0a6e5b40`；固定字符串正确回复，215 秒，显示 29.7K tok；全局块再次注入，另有 runtime/skills/memory/time 上下文。监听摘录包含两条 HTTP 200（210、6.55 秒），缺请求关联及完整采样，不能归因于同一前台请求或 Thinking 档位。 / The supplied 39236-byte export (hash above) shows the correct fixed-string response in 215 s with 29.7K displayed tokens, with the marked block injected again along with runtime/skills/memory/time context. Two observer entries were HTTP 200 (210 and 6.55 s); correlation and full resource samples are absent.

**INFERENCE / RISK:** 文件再生已确认，写入进程和运行时修改范围未确定。第三方插件公开目录资料描述提示词、预设及引擎改动能力；不能视为本机具体改动的证据。保持用户授权的主机能力，独立审计第三方插件注册、实际源代码、签名及补丁痕迹，使用受支持的禁用/恢复机制，不靠反复删文件或盲目回滚应用。 / Regeneration is established, but the writer and runtime modification scope are unknown. Public plugin listings describe instruction, preset and engine modification capabilities; they are not evidence of actual host modifications. Preserve authorized host capabilities; audit registration, source, signatures and patch traces, then use supported disable/recovery mechanisms rather than repeated deletion or blind application rollback.

**DESIGN / USER APPROVED:** 新增 [MiMo 轻量全局指令候选](MIMO-AGENTS.zh-CN.md)，仅适用于 macOS 本地执行场景，采用单语运行时文本减少注入。保留按需工具、记忆、技能、明确授权和真实验收，禁止自动付费回退；不是权限执行器。待清除自动重写机制、验证运行时完整性及保留合法权限后再部署。 / Added the [MiMo lightweight instruction candidate](MIMO-AGENTS.zh-CN.md) with user approval. Single-language runtime text limits injection overhead; tools, memory, skills, authorized actions and evidence remain on demand, with no automatic paid fallback. It is not an authorization enforcement mechanism. Deploy only after resolving regeneration, runtime integrity and legitimate permission preservation.

**NOT EXECUTED:** 未在主机安装候选、禁用插件或恢复引擎；性能提升、实际推理档位、OpenClaw/微信生产验收仍未知。 / Candidate not installed on host; plugin disablement and engine restoration not executed. Performance benefit, reasoning wire behavior and production OpenClaw/WeChat acceptance remain unverified.

## 9. 2026-12-12：应用完整性审计与 Codex 交接｜Runtime integrity audit and Codex handoff

**FACT — 用户提供审计文本 / Supplied audit text:** 10716 bytes, SHA-256 `bfbb733bc433430e94f3cc388115beb0ff70e7e2ba173b620d13befa97e67311`. AGENTS.md 31477 bytes、marker true、SHA-256 `51d00dd282751c1ab2d4a1c00cc7074471dcce6881a06c652b63f4cdcab15b0d`，与隔离前完全一致，补足第 8 节未知的字节一致性。16 份配置检查发现第三方自定义预设引用；DSH home 匹配 7 处、应用 Resources 匹配 57 处，扫描均未报告截断/错误。应用严格签名验证退出 1，错误为 sealed resource missing or invalid。 / The regenerated global file exactly matches the pre-quarantine hash, resolving section 8's byte-equality uncertainty. Sixteen configs checked, third-party preset references found; seven home and 57 app path matches, without reported truncation/errors. Strict app code-signature verification failed (exit 1, sealed resource missing or invalid).

**ASSESSMENT:** 匹配路径数不代表确认改动文件数；补丁痕迹涉及推理、权限、沙箱、系统提示、工具和会话等核心模块，签名门槛 FAIL。实际写入者、改动差异、原因和潜在影响仍待本机核验；不能断言恶意或外泄。 / Counts are path matches, not confirmed modified-file counts. Patch traces span core modules, and the integrity gate fails. Writer, diffs, cause and impact remain to be verified; malware/exfiltration not established.

**DECISION / HANDOFF:** 建议停止使用当前不可信 DSH 执行新的敏感任务，由本机 Codex 主导 I0/I1 可信恢复，再做 R1–R3 本地性能和工具验收、P9 OpenClaw/微信验收。详见 [正式交接文档](CODEX-LOCAL-HANDOFF-2026-12-12.md)。用户计划开放更多本机权限；明确审批高影响操作，不降低系统安全边界。 / Stop new sensitive tasks in the untrusted DSH. Local Codex should lead I0/I1 integrity recovery, R1–R3 performance/tools and P9 OpenClaw/WeChat acceptance; see the formal handoff. Broader local permissions are planned, with explicit approval for high-impact actions and no OS security bypass. Handoff prepared; local execution not started.

<a id="local-m0-i0"></a>
## 10. 2026-12-12 本机取证与迁移预检｜Local Evidence and Migration Preflight

**M0 BLOCKED** — 外置 APFS SSD 与模型目录位于同一设备，可用空间足够，私人数据保护未通过。三次源清单一致，共 407 个普通文件、4,050,996 字节，无符号链接。Git 工作树干净，完整性检查通过，本机检出早于交接基准。15 份历史清单共 235 项，234 项全字节匹配。P5C 网关日志前 3,466 字节匹配原摘要，多出 40 字节，原因未知。保留文件和旧清单，单独记录差异。未向目标写入、未启用新输出路径。  
The external APFS SSD hosts the model directory and has sufficient space. Private-data protection failed. Three source inventories agreed on 407 regular files, 4,050,996 bytes and zero symlinks. Git integrity passed on a clean checkout predating the handoff. Of 235 entries across 15 manifests, 234 matched in full. The first 3,466 bytes of a P5C gateway log match the recorded hash. The origin of 40 extra bytes is unknown. Both the log and manifest were preserved. No target writes or path switch occurred.

**I0 PARTIAL** — 本机严格深度签名校验及 Gatekeeper 评估均返回 1。56 对补丁备份与当前同名对象内容不同，尚无可信原厂副本用于差异归因。已核验 14 项私有恢复材料的内容，另存原始元数据。同盘副本继承的部分属组不同，尚未演练恢复，也未形成独立介质备份。  
Strict deep signature verification and Gatekeeper assessment both exited 1. All 56 inspected backup pairs differ. Attribution requires a trusted vendor baseline. Content was verified for 14 private recovery items. Original metadata was recorded separately because some group ownership differs. The same-volume copies have no restore drill or independent-media verification.

**静态证据 / Static evidence** — Desktop 清单在依赖和 profile bundles 中引用第三方包。其默认初始化逻辑在约三秒后检查标记，缺失时可触发全局文件写入。未执行该包。静态提取的数据按空文件写入规则加换行后，31,477 字节与第 9 节哈希完全匹配。该机制可解释隔离后再生，实际进程和当时生效选项仍未知。  
The Desktop manifest references a third-party package in dependencies and profile bundles. Its default initialization schedules a marker check after roughly three seconds and can write the global file when the marker is missing. The package was never executed during inspection. The statically extracted data plus the newline used for an empty file matched all 31,477 bytes and the section 9 hash. The historical process and effective options remain unknown.

**配置与限制 / Configuration and limits** — Desktop 补丁声明 `off → none` 和 `high → high`，Headless 补丁未见相同声明。Ollama 只读目录检查确认 MiMo 摘要，采样时未加载模型。轻量候选已按仓库对象校验，未部署。实际请求字段、推理、回退、工具、GUI、微信与重启持久性均未在本轮验收。  
The Desktop patch declares `off → none` and `high → high`. The Headless patch lacks these declarations. Read-only Ollama inventory matched the MiMo digest. No model was loaded at sampling. The lightweight candidate matched its repository blob and remains uninstalled. Wire fields, inference, fallback, tools, GUI, WeChat and restart persistence remain untested in this run.

**下一步 / Next** — 先核准受保护的目标及历史差异处理方式，再执行复制与双端复核。[官方同版发布页](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.3) 未列安装附件。取得可验证的安装包后，仅在隔离环境核验签名和重启稳定性。  
Approve a protected destination and treatment of the historical discrepancy before copying and checking both endpoints. The [official release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.3) lists no installer assets. Obtain a verifiable installer and test signatures and relaunch stability in isolation.

<a id="local-round2"></a>
## 11. 第二轮分类迁移与候选完整性事件｜Round 2 Storage and Candidate Integrity

**M0 限定范围通过 / Public scope verified.** 目标物理设备、卷标识、模型目录、容量、写入者及源清单核验后，8 份已审代码共 75,107 字节经独占复制和回读验证。公开检出从远端重建，旧提交 74 个跟踪文件全部匹配，Git 完整性通过。其余 325 个源文件在内置盘留存，包括 Git 本机元数据、历史证据、来源属性待审及其他未分类文件。全部源文件保留，模型和卷设置未变。  
After device, volume, model path, capacity, writer and source checks, 8 reviewed files totaling 75,107 bytes passed exclusive copy and readback. The public checkout was rebuilt from the remote. All 74 tracked files from the earlier revision matched. Git integrity passed. The remaining 325 files stayed internal, including local Git metadata, evidence, files requiring origin review and unclassified items. All source files were retained. Model and volume settings stayed unchanged.

**差异与回归 / Exception and regression.** P5C 的唯一差异已按第 10 节长度及两份摘要精确绑定，另固定原清单摘要与文件路径。增加、截短、前缀、尾部、清单变化的负向测试均被拦截。ACL 解析缺陷先复现后修复，原先绝对链接目标会抢占源文件名匹配。改为按完整显示名逐项消费，拒绝重复或缺失项。测试含真实文件头和合成的独立 ACL 行。  
The P5C exception pins the section 10 lengths and both hashes, plus the manifest digest and file path. Append, truncation, prefix, tail and manifest mutations were rejected. An absolute symlink target previously captured the ACL of the link. The parser now consumes each full displayed name once and rejects duplicate or missing entries. Regression used real headers and distinct synthetic ACL lines.

**I0 恢复演练部分通过 / Partial recovery drill.** 14 项私有副本在隔离目录回读，33,588 个对象中校正 33,360 个属组。内容、UID/GID、模式、标志、修改时间与 ACL 比较通过。实际材料未见非空 ACL。另用含 ACL 及扩展属性的合成样本复现克隆丢失 ACL，启用显式 ACL 复制后回滚通过。33,401 个对象的系统来源属性仍有差异。未作独立灾备或生产恢复验收。  
Fourteen private copies passed content readback in isolation. Of 33,588 objects, 33,360 needed group correction. UID/GID, modes, flags, modification times and ACL comparisons matched. The actual set had no nonempty ACLs. A separate ACL and xattr fixture reproduced an ACL loss on cloning and passed rollback with explicit ACL copying. System provenance differed on 33,401 objects. Independent recovery media and production restoration remain untested.

**I1 初检与隔离请求 / Intake and isolated requests.** [官方 rc.5](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5) ARM64 ZIP 与分发索引大小、SHA-512 一致，初始严格签名及 Gatekeeper 公证检查通过。Headless 向无秘密的模拟端点发出真实流式请求。主请求携带 24 个工具，`off` 映射 `none`，`high` 映射 `high`。各有一次额外无工具请求，仅禁用会话标题模型插件后两组额外请求均消失。每条件一次，不能推断生产延迟或实际模型推理表现。  
The [official rc.5](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5) ARM64 ZIP matched the feed size and SHA-512. Initial strict signature and notarized Gatekeeper assessment passed. Headless emitted streaming requests to a credential-free mock. Main requests carried 24 tools and mapped `off` to `none` and `high` to `high`. Each included one extra tool-free request. Disabling only the session-title LLM plugin eliminated both extras. One trial per condition gives no production latency or actual model acceptance.

**I1 FAIL** — GUI 隔离启动在系统注册阶段失败。两次独立 Desktop Host 测试收到就绪事件且测试指令哈希不变，但测试期间系统另行启动了没有隔离参数的候选实例，其 Host 引用了生产 Desktop profile。随后检测到解包标记与 56 对补丁。再次核实官方 ZIP 后，原归档备份及 56 个备份文件与原厂内容逐字节一致，56 个对应现文件均已不同。严格签名及 Gatekeeper 复验均退出 1。没有捕获具体文件写入进程，不能据此推定外泄或修改者身份。停止使用该解包副本，生产应用未替换。  
The isolated GUI launch failed during OS registration. Two Desktop Host trials reached readiness with stable fixture instructions, but a separate OS launch during the test started the candidate without isolation arguments. Its Host referenced the production Desktop profile. An unpack marker and 56 patch pairs then appeared. Against the reverified official ZIP, the archived resource and all 56 backup files matched vendor bytes. All 56 corresponding active files differed. Strict signature and Gatekeeper reassessment both exited 1. The writer was not captured. Attribution and data disclosure remain undetermined. The extracted copy is excluded from further use. Production was not replaced.

**装配与后续 / Composition and next steps.** 基础层启用 Native Executor 与 PTC Runtime，PTC Executor 默认关闭。Desktop Standard 预设装配 Workflow，须保留运行时依赖。官方权限预设要求 sandbox 与 approval 匹配。包内存在 macOS Computer Use 组件，未验证 GUI 实操。下一轮先隔离系统重启路径和生产配置，并保护候选包免受写入。R1–R3、P9 仍未验收。  
The base layer enables Native Executor and PTC Runtime, with PTC Executor disabled by default. Desktop Standard assembles Workflow and requires the runtime. Official permission presets require matching sandbox and approval settings. The package contains macOS Computer Use components. GUI execution remains unverified. Isolate OS relaunches and production profiles and protect the candidate against writes before retrying. R1–R3 and P9 remain pending.

<a id="local-round3"></a>
## 12. 第三轮进程退出、归因与真实推理｜Round 3 Exit, Attribution and Real Inference

**现场处理 / Containment.** 核对账户、启动时间、可执行文件、父子关系和进程组后，仅向第二轮候选主进程发送一次 SIGTERM。约 1.9 秒后主进程和 Host 均退出。连续监测 100.7 秒无再生，后续检查未见旧候选。Ollama 和网关监听 PID 前后一致。  
After checking ownership, start times, executable paths, parentage and process group, the operator sent one SIGTERM to the round 2 candidate parent. Both parent and Host exited within about 1.9 seconds. No recurrence appeared in 100.7 seconds of monitoring or subsequent checks. Ollama and gateway listener PIDs were unchanged.

**归因 / Attribution.** 系统日志显示，处理先前 GUI 崩溃的 ReportCrash 进程通过 LaunchServices 请求 CoreServicesUIAgent 启动应用。新实例没有测试环境，实际 Host 使用生产 Desktop profile。官方程序按显式配置、DSH_HOME、用户默认目录的顺序解析根路径。单实例锁不保证 profile 隔离。生产 profile 注册了第三方包，静态初始化链可进入引擎修改流程。该包的本地审计记录将 apply 动作、旧候选路径与现场 Host PID 关联，报告 68 项应用、10 项已存在。引擎报告同时记录了解包和替换。操作数与第 11 节文件数口径不同。  
System logs link the earlier GUI crash handler, ReportCrash, to a LaunchServices request through CoreServicesUIAgent. The new instance lacked the fixture environment. Its Host used the production Desktop profile. Root resolution prioritizes explicit configuration, DSH_HOME and then the default user directory. The single-instance lock does not isolate profiles. The registered third-party package can reach an engine modification path during startup. Its audit connects an apply event to the observed Host PID and old candidate path, reporting 68 applied operations and 10 already present. The engine report also records extraction and replacement. Operations and section 11 file pairs are different measures.

证据支持应用层归因。没有内核级逐文件写入记录，也不能确定用户是否点击了“重新打开”。已检查的 LaunchAgent 和守护进程清单中未发现直接启动旧候选或该插件的条目。现代登录项查询超时，不能排除所有持久化途径。  
The evidence supports application-level attribution. No per-file kernel write trace or proof of a user clicking Reopen was available. Inspected LaunchAgent and daemon manifests had no direct candidate or plugin startup entry. The modern login-item query timed out, leaving persistence coverage incomplete.

**可信候选范围 / Candidate scope.** 从再次核对官方 SHA-512 的 rc.5 ZIP 新建只读映像。Desktop Host 一次初启和两次重启均就绪并正常关闭，进程实际打开隔离 profile，测试指令保持不变。全程 50 条完整性记录中 7,621 个条目的树摘要一致，严格签名和 Gatekeeper 公证检查通过。测试后卸载并重新只读挂载复核，再卸载。未运行图形窗口。生产旧版仍未通过完整性门槛。  
A fresh read-only image was built from the rc.5 ZIP after rechecking the official SHA-512. Desktop Host reached readiness and shut down cleanly on initial boot and two restarts. Live descriptors showed the isolated profile and fixture instructions stayed unchanged. All 50 integrity records matched the 7,621-entry tree digest and passed strict signature and notarized Gatekeeper checks. The image was detached, remounted read-only for verification and detached again. GUI windows were not tested. Production remains untrusted.

**真实 Headless / Live Headless.** 15 个全新会话，五组各三轮。用隔离 profile 的随机请求头、实际进程文件与会话 request/context 交叉核对。只转发到回环 Ollama，模型为已核对摘要的本地 MiMo 9B，实际上下文 65,536，候选输出上限 1,024。团队模式关闭，串行请求，固定短标记，拦截工具调用。基准为 Off、24 工具、标题模型关闭、无全局指令。每个变体只改一项。  
Fifteen fresh sessions covered five conditions with three trials each. A per-profile request challenge, live file descriptors and session request/context events supported routing attribution. Only loopback Ollama received inference requests for the digest-checked local MiMo 9B at 65,536 context and a candidate output limit of 1,024. Team mode was off. Requests were serialized and tool calls blocked for a fixed short marker. Baseline used Off, 24 tools, no title model and no global instructions. Each variant changed one factor.

| 条件 / Condition | 主回答正确 / Correct | 完整结束 / Complete | 上游 HTTP 200 / Upstream | 首 SSE 中位秒 / Median s | 首正文中位秒 / Median text s | 总耗时中位秒 / Median wall s | 最大秒 / Max s |
|---|---:|---:|---:|---:|---:|---:|---:|
| 基准 / Baseline | 3/3 | 3/3 | 3 | 3.006 | 3.006 | 6.993 | 33.114 |
| High | 3/3 | 3/3 | 3 | 2.877 | 18.086 | 22.257 | 25.837 |
| 标题开启 / Title on | 2/3 | 0/3 | 5 | 2.895 | 2.895 | 5.915 | 11.588 |
| 8 工具 / 8 tools | 3/3 | 3/3 | 3 | 3.046 | 3.046 | 6.392 | 16.110 |
| 轻量指令 / Lightweight instructions | 2/3 | 2/3 | 3 | 4.986 | 4.986 | 10.926 | 12.860 |

共 18 次代理请求、17 次上游 HTTP 200。主回答正确 13 次，全部请求完整结束 11 次。两次非预期工具调用在执行前拦截，分别发生于标题开启和轻量指令组。另两次标题流回传断开。单次额外请求未转发。失败耗时计入表中，缺失的 token 统计留空。每轮系统压力峰值代码为 2，采样窗口内系统换入 / 换出合计约 111 / 489 MiB，不能全归给模型。  
There were 18 proxy attempts and 17 upstream HTTP 200 responses. Thirteen main answers were correct and 11 trials completed all requests. Two unexpected tool calls were blocked before execution, one each in title-on and lightweight trials. Two title streams disconnected on return. One additional request was not forwarded. Timings include failures. Missing usage values remain unknown. System pressure peaked at code 2 in each trial. System swap-in and swap-out within measured windows totaled about 111 and 489 MiB. These totals cannot be attributed solely to inference.

工具从 24 个减至 8 个，输入从 5,869 降到 2,123 token。两组首轮均无缓存命中，总耗时分别 33.114 与 16.110 秒。后续命中缓存，三轮结果不足以推断长期速度。High 的首分片多为推理内容。建议普通任务继续评估 Off、关闭自动标题和精简工具，复杂任务保留完整工具。轻量指令尚未达到连续三次成功。禁止据此切换生产。  
Reducing tools from 24 to 8 lowered input from 5,869 to 2,123 tokens. Initial uncached trials took 33.114 and 16.110 seconds respectively. Later cache hits and small samples limit latency conclusions. High streamed reasoning before visible text. Continue evaluating Off, disabled title generation and fewer tools for routine tasks, retaining the full toolset on demand. The lightweight instructions did not meet the three-success gate. No production cutover is authorized.

<a id="local-round4"></a>
## 13. 第四轮测试器与真实工具｜Round 4 validator and live tools

**历史审查**　第三轮汇总校验了正文、进程退出、请求数、HTTP 状态及已记录错误。它没有独立要求 SSE 完整结束及工具合法性。保留第三轮原始文件与当时的 11/15 计数，该数字不能证明通过第四轮门槛。  
**Historical review**　The prior summary checked the answer, exit status, request count, HTTP status and recorded errors. It lacked independent SSE terminal and tool checks. Preserve the original 11/15 result under its original definition. It cannot establish compliance with round 4.

**测试器**　先在旧版运行 11 个用例，8 个失败。修复后扩展至 17 个，全部通过。每个 SSE 流必须收到完整的 `[DONE]` 事件与匹配的结束原因。中间步只放行参数、路径和顺序均获准的 `tool_calls`，最后一步要求 `stop`。拒绝截断、非法调用、缺失终止和错误正文。分别记录协议、任务、工具、进程、传输和指令稳定性。响应头发出后不二次发 HTTP 错误，异常时关闭连接。先缓存验证再交付，首片时间是上游测量。  
**Validator**　Eight of 11 initial tests failed on the previous code. All 17 expanded tests passed after repair. Each SSE stream requires a complete `[DONE]` event and matching finish reason. Only authorized intermediate `tool_calls` with checked arguments, paths and order can precede the final `stop`. Truncation, illegal calls, missing termination and wrong replies fail. Protocol, task, tools, process, transport and instruction stability are distinct. The proxy closes connections without a second error response after headers. It buffers before delivery, so first-event timing is upstream.

**复现与纠正**　初次固定回复第二次误选 bash，已拦截。T2/T4 工具遇到 `sandbox_apply` 拒绝，在相同外层策略下对照单层与嵌套执行复现。T3 首条参数不在许可范围。T5 两次文件和随机值吻合，正文多余，均保留失败。V2b 明确固定回复和原文规则。T2–T4 只在独立标准账户的受限进程中选用官方 `danger-full-access` 会话预设。外层 macOS 沙箱仍限制文件、网络及服务，代理按任务核准命令。没有修改生产权限。T3 明确查询 kernel release，T5 收紧单行输出格式，判定保持不变。  
**Diagnosis and correction**　An unintended bash request in the second marker trial was blocked. T2/T4 hit a reproducible nested sandbox denial. T3 initially proposed an out-of-scope command. Two T5 attempts matched on disk but included extra prose and remain failures. V2b clarifies literal replies. Only T2–T4 selected the vendor `danger-full-access` session preset under an outer macOS sandbox in a separate standard account. File, network, service and per-task command restrictions remained in place. Production permissions were untouched. T3 clarified kernel release and T5 specified a single line. Acceptance criteria stayed fixed.

**Headless · rc.5**　共 22 个真实会话，代理记录 53 次推理请求，16 次会话通过、6 次未通过。下表为改正后的连续组，15 个新会话共 36 次请求、21 次实际工具调用。每组首请求缓存均为 1,790 token，首片及总耗时均取三个会话中位数。表中 token 为三次会话合计。每个会话只提交一次任务，工具结果回传另计模型请求。  
**Headless · rc.5**　Across 22 live sessions, the proxy recorded 53 inference requests, with 16 sessions passing and six failing. The final consecutive sets below comprise 15 fresh sessions, 36 requests and 21 tool calls. The first request in each session had 1,790 cached tokens. Times are session medians and tokens are totals over three sessions. Every session received one task. Returning tool results required further inference requests.

| 任务 / Task | 通过 / Pass | 请求 / Requests | 输入 / In | 输出 / Out | 缓存 / Cached | 首片 / First SSE (s) | 总时长 / Total (s) |
|---|---:|---:|---:|---:|---:|---:|---:|
| T1 固定回复 / Literal | 3/3 | 3 | 6681 | 15 | 5370 | 2.464 | 5.835 |
| T2 bash uname -s | 3/3 | 6 | 13310 | 101 | 12050 | 3.872 | 5.888 |
| T3 自选内核查询 / Kernel release | 3/3 | 6 | 13433 | 116 | 12107 | 4.065 | 6.992 |
| T4 主机与模型 / Host and model | 3/3 | 6 | 13950 | 326 | 12384 | 6.391 | 11.488 |
| T5 随机值 / Sentinel | 3/3 | 15 | 36757 | 375 | 34361 | 3.815 | 14.634 |

T4 的只读代理实时核对 Ollama 已载模型名、摘要及上下文并返回模型名。T5 校验 glob → read → write → read 的调用 ID、参数、结果、原文件、新文件与独立随机值。八个工具中，bash、glob、read、write 实际执行。edit（局部替换）、grep（内容搜索）、read_image（图像读取）、working_directory（工作目录）只核对注册，未实测。保留按需完整工具。  
T4 used a read-only bridge to verify the loaded Ollama name, digest and context before returning the observed model name. T5 checked call IDs, arguments, results, source, copy and independent random value. Four of eight tools ran live. Registration alone was confirmed for edit, grep, read_image and working_directory. The full toolset remains available on demand.

独立账户使用 257 字节 V2b，Off 实发 none，模型保持 MiMo 9B Q4_K_M 和 64K，团队及自动标题关闭。30 条 Headless 完整性记录符合基线。单独让本地端点返回 503，记录到 6 次请求、退出码 1，无成功答复。网络策略限制外连，未证明生产无回退。  
The standard account used the 257-byte V2b candidate. Off sent none. MiMo 9B Q4_K_M retained 64K with team mode and model titles disabled. All 30 Headless integrity records matched. A separate local 503 test recorded six requests, exit 1 and no successful response. Outbound traffic was restricted. Production fallback remains unverified.

**Desktop · BLOCKED**　已创建独立非管理员测试账户，验证启动器在原账户拒绝执行。尚无测试账户前台图形登录证据。完整窗口、创建会话、模型选择、Off / High 的显示与报文、Standard 和权限、正常退出及两次重启、系统重新打开、启动后指令与应用完整性、T6 Computer Use 与 TCC 均未验收。第三轮 Host 结果不替代 GUI。  
**Desktop · BLOCKED**　A separate standard account was created and the launcher rejected the production user. A foreground test login has yet to be observed. The full window, session creation, model selection, Off / High display and wire values, Standard and permissions, normal quit and two restarts, system reopening, post-launch instruction and application integrity, T6 Computer Use and TCC are unverified. Prior Host results cover only the Host.

<a id="local-round5"></a>
## 14. 第五轮图形账户与原生宿主｜Round 5 GUI account and native host

**只读候选**　重新核对 ZIP（SHA-512）、DMG（SHA-256）和只读挂载内 7,621 项应用清单。主包与内置 ARM64 `DSH Computer Use.app` 均通过严格签名、团队标识、Gatekeeper 及公证检查。检查后正常卸载。helper 的标识为 `com.deepseek.harness.computer-use`，二进制 SHA-256 为 `2deebd193dc20c325b72836d1c1f2a70ccfb3e0a33cd367f5bf7ac59fdc9d881`。  
**Read-only candidate**　Rechecked the ZIP SHA-512, DMG SHA-256 and 7,621-entry application manifest on a read-only mount. The main app and bundled ARM64 `DSH Computer Use.app` passed strict signature, team identity, Gatekeeper and notarization checks. The image was detached. The helper identity and executable hash above are the comparison baseline for the live instance.

**Computer Use**　rc.5 随附的 `dsh-cua-bundle` 说明及配置将 Computer Use 设为默认关闭的实验插件，限定 PTC 会话。Standard 与 PTC 分开验收。运行时 helper 可能从独立副本启动，需先比对真实路径、进程身份、签名和哈希，再由用户在本机确认辅助功能、屏幕录制与目标应用授权。用无敏感内容的 TextEdit 或 Finder 任务核对请求、工具操作和独立回读。  
**Computer Use**　The bundled rc.5 documentation and configuration describe an opt-in experimental plugin scoped to PTC. Verify Standard separately. A standalone helper copy may run. Check the actual path, identity, signature and hash before the user grants Accessibility, Screen Recording and target-app access locally. Correlate requests and real actions with independent verification in a non-sensitive TextEdit or Finder task.

**第五轮 / Round 5** 第五轮已核实独立标准账户的前台登录。只读 Desktop 出现窗口并启动 Host，实际应用数据与 profile 的联合校验未通过，候选已正常退出。退出后签名、公证、清单、V2b 及九项核心配置通过复核。后续两次在启动前停止。模型选择、Off / High 报文、权限、两次重启、系统重开、运行中的 helper、TCC、T6 及 P9 均未通过完整验收。生产保持 HOLD。

Round 5 verified a foreground standard-user login. The read-only Desktop showed a window and started its Host. Combined application data and profile verification failed and the candidate quit normally. Post-exit signatures, notarization, manifest, V2b and nine core settings matched. Two later attempts stopped before launch. Model selection, Off / High requests, permissions, two restarts, system reopen, the running helper, TCC, T6 and P9 are still unverified. Production remains on hold.

**第五轮 / Round 5 · PARTIAL**　[Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5) 纳入当前操作原则。可信本地任务按正常用户权限直接使用宿主，原生 CLI 优先，MCP 次之，需要时使用 GUI。独立测试账户、只读介质及外层沙箱用于验收和故障归因。生产保留系统权限、远程身份认证、高影响操作批准和本地推理优先，禁止自动付费回退。  
Apply the operating principles in [Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5). Trusted local tasks use native host permissions, preferring CLI, then MCP, then GUI as needed. The standard test account, read-only media and outer sandbox serve validation and diagnosis. Production retains OS controls, remote authentication, high-impact approval, local inference and no automatic paid fallback.

保留 MiMo 9B、64K、V2b、Off、关闭自动标题和团队模式。普通任务精简工具，按需启用完整工具和 High。第四轮 T1 总时长中位数 5.835 秒对应 1,790 个缓存 token，不能推广到冷启动、无缓存或工具任务。密码本、自动登录、账户分级和凭据变量暂缓。[原生 Runner 方案](NATIVE-RUNNER-FEASIBILITY-2026-12-12.md)仅做研究，未注册或启用。  
Retain MiMo 9B, 64K, V2b, Off, disabled model titles and teams. Use slim tools for routine work, with full tools and High on demand. The round 4 T1 median of 5.835 seconds involved 1,790 cached tokens. Cold starts, cache misses and tool tasks require separate measurement. Password vaults, automated login, identity tiers and credential variables are deferred. The [native runner proposal](NATIVE-RUNNER-FEASIBILITY-2026-12-12.md) remains research only.

### 现场时间线与测试器修正｜Observed sequence and validator fixes

1. 登录后，主程序与 Host 从测试账户只读路径启动。检测到可见窗口，Host 参数指向测试 profile。检查器假定应用数据目录名为 `DeepSeek Harness`，退出后确认测试账户实际生成的是 `@deepseek-ai/dsh-desktop`。旧版只记录组合失败，无法还原当时每项打开文件的状态。未取得实际模型报文。  
   After login both processes ran from the test account’s read-only mount. A window was visible and the Host arguments selected the test profile. The verifier assumed a `DeepSeek Harness` app data folder. The observed directory was `@deepseek-ai/dsh-desktop`. The combined failure did not preserve each live file check. No model request was captured.
2. 原厂程序将 JSON 形式的配置保存为 YAML。使用安全解析重新核对。空入口文件与第三轮干净模板的哈希相同。九项原配置无变化。新增的 `ui-chat` 记录含名称及两个显示字段 `transcriptView`、`performanceUsage`，对应包内官方组件。第二次在启动前因严格结构检查停止。没有发现新第三方依赖或全局指令变化。  
   The app saved JSON-form settings as YAML. A safe parser confirmed the empty root file matched the round 3 template and all nine original settings remained intact. An extra `ui-chat` entry carried a name and two display fields from the bundled UI component. Strict shape checks halted the second attempt before launch. No additional third-party dependency or instruction drift was observed.
3. 第三次先保全测试配置，再固定上述两个显示选项。预热期间出现 `PermissionError`，未启动 GUI。复用挂载点时漏切工作目录，冷加载路径尝试相对写入共享目录。原记录没有文件名，离线复现支持该解释。新版明确写入测试账户私有目录，拒绝符号链接，逐项核对数据目录和 profile。四项日志测试与八项离线 GUI 测试通过，包括模拟生命周期。实机复测仍待完成。  
   The third attempt preserved the test configuration and set two explicit display preferences. Warmup hit `PermissionError` before GUI launch. Reusing the mount left the shared directory as the working directory for a relative cold-load log. The original receipt lacks a filename. An offline reproduction supports this diagnosis. The revision uses a private path, rejects symlinks and separates app data and profile checks. Four logging tests and eight offline GUI tests including a simulated lifecycle passed. Live verification is pending.
