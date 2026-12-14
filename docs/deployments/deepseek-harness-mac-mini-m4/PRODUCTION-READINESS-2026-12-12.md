# PACS 最小可用系统｜Production readiness

> **逐轮证据：** 旧 HOLD 与候选状态属于当时各轮。现行状态见 [CURRENT-STATE.md](../../../CURRENT-STATE.md)。 / Per-round production evidence; old holds and candidate labels apply to their dated rounds.

## R14 · 2026-12-14 · [授权范围 / Scope](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6#issuecomment-7700954416)

[DSH 证据](../../../adapters/platforms/deepseek-harness/test-results.md) · [值班卡和自测](../../../adapters/platforms/deepseek-harness/DAILY-USE.md)。Headless 使用独立只读 GitHub MCP 取得固定版本原文。Desktop 未配置该服务。一次事件续接完成，模型仍沿用了错误状态。保持整体一致性 FAIL。微信生产仍为 R9，未切换或重启。

[DSH evidence](../../../adapters/platforms/deepseek-harness/test-results.md) · [Operator card and practice](../../../adapters/platforms/deepseek-harness/DAILY-USE.md). Headless verified a pinned file via read-only GitHub MCP. Desktop lacks this connection. One event resumed the session but the model retained stale claims. Conformance still fails. WeChat stayed on R9.

### 生产与历史方案｜Operations and earlier proposals

- 本机 Gateway 与 Ollama 的用户级服务均处于 running，启动文件存在，配置了 RunAtLoad 和 KeepAlive。Gateway 配置和 R9 插件与私有留档匹配，DSH 预设、技能副本和 MCP 过滤器已复核。未做断电恢复、重启演练或独立灾备验收。 / Both user services were running with startup and keep-alive settings. Local configuration and code checks passed. Restart recovery and off-device recovery remain untested.
- 维护窗口内先确认无在途任务，保留可恢复的原配置和合法插件。一次只变更一个组件，复查本地模型、owner 和无付费后备。失败恢复对应可信版本，单独复核通道。未获外发批准时停在本机。 / Drain in-flight work and keep trusted rollback material. Change one component per approved window. Check local routing, owner binding and fallback. Roll back on failure. Stop before messaging without approval.
- 2026-12-14 核对 [PR #2](https://github.com/orange-lee-tech/Artificial-Intelligence/pull/2) 仍 open、未合并。Qwen 4B 与 8K 首选方案已由本机 MiMo 9B、64K 路线替代。保留历史工具包。 / PR #2 stays open and unmerged. Its original model and context targets are superseded on this host.
- [Issue #3](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/3) 仍 open。[PR #4](https://github.com/orange-lee-tech/Artificial-Intelligence/pull/4) 已含 A1/D1 源码与测试，仍 open、未合并。源码提交供审查与启用预算守卫是两个决定。当前不恢复旧路由或预算插件。 / Issue #3 remains open. PR #4 contains the requested source and tests but remains unmerged. No legacy router or budget plugin was enabled.

## R13 · W04 · 2026-12-14

[日常指南](../../../adapters/platforms/deepseek-harness/DAILY-USE.md) 分开选择工具与推理档位。Headless 首稿回读成功但给出了错误的禁工具建议。外部反馈后在原会话修正。整体一致性仍为 FAIL。

[Daily guide](../../../adapters/platforms/deepseek-harness/DAILY-USE.md) separates tool selection from reasoning. The first Headless draft passed file readback but misrouted a tool-free review. Explicit feedback and session resume corrected it. [Evidence](../../../adapters/platforms/deepseek-harness/test-results.md)

## R12 · PACS Light · 2026-12-14

Desktop 新增可选轻量模式，保留原厂预设。DSH 原生只读 MCP 计数与受引导的 TextEdit 回读已核验。自主选择 C07 后执行了两次额外目录查询。Goal 恢复停在用户暂停状态。保留一致性 FAIL。[W01 交付和失败记录](../../../adapters/platforms/deepseek-harness/test-results.md)

Desktop now offers an optional light preset. Native MCP count and guided TextEdit readback were verified. The C07 trial exceeded its scope. The restored goal remains paused. Conformance still fails. [W01 evidence](../../../adapters/platforms/deepseek-harness/test-results.md)

## R11 · DSH 原生接入｜Native integration · 2026-12-14

本地 DSH 恢复为主工作环境。12 项项目技能已导入，Headless 完成 C03–C08 组合复核与原生只读 MCP 调用。Desktop PTC 完成 C07 审查，标准模式误调用等待工具。保留首次 Workflow 虚报后台执行的 FAIL，禁止将修正后的单次结果作为整体验收通过。[实测与复现](../../../adapters/platforms/deepseek-harness/test-results.md)

DSH is the primary local environment. Twelve project skills are installed. Headless ran a six-skill review and a native read-only MCP call. Desktop PTC completed C07 while Standard waited unnecessarily. The first false background claim still fails conformance. [Results and commands](../../../adapters/platforms/deepseek-harness/test-results.md)

微信仅完成已批准的群聊与心跳说明迁出。保留原件，按需 read 回读一致。已安装加载器的七份正文从 15,675 降到 11,465 个 UTF-16 单元，减少 4,210（26.9%）。其余六份不变。该数值只衡量工作区正文，未测推理 Token 降幅或自主按需触发。没有重启 Gateway 或调整权限、绑定和模型。

The two approved WeChat guidance sections were backed up and moved to on-demand reading. Seven loaded bodies fell by 4,210 UTF-16 units (26.9%). The other six files were identical. Readback passed. Token savings and autonomous selection remain unmeasured. Gateway, permissions, binding and model were left in place.

## R10 · 基础部署完成，转入日常运行｜Base deployment complete, routine operations · 2026-12-14

稳定基准为 [R9](https://github.com/orange-lee-tech/Artificial-Intelligence/commit/3dbf0eb49e2555502bfeb4918c28bddc88378a8f)。[Issue #6](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6) 持续跟踪效果。保留本地 MiMo 9B、64K、现有 owner 认证和无自动付费回退策略。本轮未重启服务、修改 Gateway 配置、增设账户或安装模型。历史失败仍有效。

The R9 deployment is the operating baseline. Issue #6 tracks improvements. Local MiMo 9B, 64K, owner authentication and the no-paid-fallback policy remain in place. No restart, Gateway configuration edit, new account or model install. Earlier failures remain on record.

**工作区按需读取候选。** 微信专用 AGENTS.md 中群聊和心跳两段与本机原厂模板一致。将两段原文放入按需文件，在原处保留触发、隐私、外发与读取失败规则。候选仅在内存中交给本机注入器。七份正文合计由 15,675 降为 11,465 个 UTF-16 单元，另六份不变，补充文件未自动注入。原文件可逐字重建。未获生产写入确认，不计为线上节省。

**Workspace candidate.** Two stock sections on group chat and heartbeats were extracted for on-demand reading. Their replacements retain triggers, privacy, outbound limits and failure handling. In-memory projection through the installed loader reduced seven file bodies from 15,675 to 11,465 UTF-16 units. Six other files stayed identical. The supplement was not auto-injected and the original was reconstructed byte for byte. No live savings claimed pending approval.

**按需工具。** 在既有微信 Agent 的一次本机无投递调用中，仅为该进程启用 `tools.toolSearch.mode=directory`。真实提交的目录逐项包含原有 20 个工具名，直接暴露 search、describe、call 三项控制工具，参数定义共 513 字符。输入 8,995 tokens，耗时 47.533 秒。模型解释了安装与加载的区别，但没有给出实时接口 `/api/ps`，质量部分通过。此时工作区仍为原版。未将单次调用等同于微信端实收或所有工具可执行。接口开关作用于整个配置，未在 Gateway 全局启用。

**Deferred tools.** A single local non-delivery invocation of the existing WeChat agent enabled directory mode only for that process. Its submitted catalog listed all 20 historical tool names. Three visible controls used 513 schema characters. The request used 8,995 input tokens and took 47.533 seconds with the original workspace. It explained installed versus loaded but omitted the live endpoint. This confirms catalog visibility, not execution of every tool or WeChat delivery. The configuration-wide switch remains off on the Gateway.

**同口径复算。** 本机原生目录回放用 19 项现场定义及 1 项历史 image 定义。独立构造时未装配 image，早期纯轨迹回放还缩短了 cron 定义。以下使用可复核的混合清单，合计 23,277 字符，其中 cron 为 8,705。目录开销 3,460 字符。此处不与历史运行报告的 19,310 字符相减。普通问题能按需取得 cron 定义，exec 问句也会误带 cron。未启用默认可能过滤 cron 和 message 的 localModelLean，未用整批跳过说明的方式压缩。

**Comparable estimates.** The native catalog replay used 19 locally constructed definitions plus one recorded image schema missing from the standalone builder. An earlier trace-only replay abbreviated cron. The mixed set totals 23,277 characters including 8,705 for cron. Its directory adds 3,460. The historical report of 19,310 uses a different basis. Deferred cron description succeeded. An exec question also pulled in cron unnecessarily. Neither localModelLean nor blanket file skipping was enabled.

| 任务 / Task | 定义 / Schemas | 含目录 / With catalog | 节省字符 / Saved characters |
|---|---:|---:|---:|
| 问答 / Plain | 513 | 3,973 | 19,304 |
| 系统查询 / Exec | 11,575 | 15,035 | 8,242 |
| 定时查询 / Schedule | 11,892 | 15,352 | 7,925 |

**消息关联修复仅在仓库。** 原单槽会被后续消息覆盖。修复前首组 7 项复现中 5 项失败。按已核验绑定保存最多 64 个消息 ID，15 秒窗口内先标记消费再读，重复投递不延长窗口。回复侧有 ID 时必须一致。本机版本的普通回复钩子没有传 ID，仅接受身份、会话、正文匹配且无歧义的记录，迟到重复也不能消耗同文新消息。歧义时交回原处理路径，不能保证原模型一定给出正确答案。10 项关联测试和既有本地证明测试通过。运行中的 R9 插件未替换，尚未验证修复版微信并发收发。

**Repository-only correlation fix.** Five of seven initial cases failed against the old single slot. Track at most 64 pinned message IDs for 15 seconds, consume before awaiting a read, and never renew on duplicates. Supplied reply IDs must agree. The installed ordinary reply path omits that ID, so require a unique identity, session and body match. Ambiguity passes to the existing path, whose model may still err. Ten correlation tests and the existing local proof suite passed. The live R9 plugin remains unchanged. Concurrent WeChat delivery with the patch is untested.

**真实决策任务。** 首次 Off 漏加目录。Python 独立复算后，本机 `~/.local/bin/pacs` 增加可选 `--require TEXT` 必含字串检查。无工具模式缺项最多升档一次，不自动重放有副作用的操作。实测 Off → High 由校验器触发，未观察到模型主动请求升档。High 回答三组数字均对，但误报基准不含 image，故采用独立复算结果。字串命中不能证明语义正确。精确计算优先 Python，现场状态优先本机 CLI，文件任务用 DSH，路由统计用现有只读 MCP。模型建议不授予权限。

**Real decision task.** Off omitted the catalog. Independent Python calculations supplied optional required substrings for the local CLI. A missing check triggered one no-tool High pass. No model-initiated escalation was observed. High got all three numeric pairs right but misstated the image scope. Use independent calculations for the decision. Substrings cannot certify semantics. Prefer Python for arithmetic, CLI for current state, DSH for file work and scoped MCP for route counts. A recommendation grants no permissions.

**Task Flow。** 同一任务的优先级从 2 调到 1，短备忘记录了错误与复核方法。等待目录证据后由操作者确认条件并恢复。等待状态不调用模型。未部署自动唤醒或后台执行器。后续按真实工作需要继续。

**Task Flow.** Priority changed from 2 to 1. A short note preserved the error and checking method. The operator confirmed the catalog evidence and resumed the persisted task manually. Waiting consumed no model requests. No automatic waker or background executor was deployed.

## R9 · 日常使用与证据回读｜Daily use and verification · 2026-12-14

**微信原样输出已实收。** 绑定用户自然语言查询硬件架构。两次本机 MiMo 请求之间只有一次 `exec`，`command` 为 `uname -m`，退出码 0。调用 ID 与结果匹配，工具文本、最终回复和用户确认均为 `arm64`。本例无空参数。后台入站和发送记录相符。保留原绑定、身份校验和 `/pacsnow`。

**WeChat delivery confirmed.** A natural-language query produced one linked `exec` call between two local MiMo requests. The nonempty command `uname -m` exited 0. The tool text, final answer and owner receipt matched exactly. Inbound and sent records matched. Binding, authentication and `/pacsnow` stayed in place.

**用时。** 从用户消息记录到最终答案 92.723 s，调用前 91.682 s，命令 0.185 s，结果记录至答案 0.747 s。首轮输入 17,433 tokens。运行报告记录系统提示 32,127 字符，其中工作区 16,145 字符。20 项工具定义 19,310 字符，其中 cron 8,705 字符。优先检查调用前开销。字符与 token 不等价，未把全部等待归因给提示处理。

**Timing.** The transcript spans 92.723 s, including 91.682 s before the call, 0.185 s in the command and 0.747 s from result to answer. First input was 17,433 tokens. The system prompt had 32,127 characters including 16,145 from workspace files. The 20 tool schemas had 19,310 characters including 8,705 for cron. Investigate the pre-call interval first. Character counts are not token counts. The breakdown does not isolate prefill.

**证据边界。** 另一条真实查询的两个命令均成功，但把 `/api/tags` 返回的两项安装记录说成两个模型均已加载。该结论缺乏依据。随后 `/api/ps` 只见 MiMo，无法据此重建此前瞬间的状态。另一次不外发的独立会话中，微信 Agent 自选 `sysctl -n hw.memsize`，工具回读和独立计算均确认 17,179,869,184 字节即 16 GiB。该测试期间原会话有独立入站，已分开核对。

**Evidence limits.** Two successful commands in another live turn led to an unsupported claim that both installed models were loaded. A later running-model snapshot showed only MiMo. It cannot reconstruct the earlier instant. In a separate no-delivery session the same agent selected `sysctl -n hw.memsize` and correctly explained 17,179,869,184 bytes as 16 GiB. A concurrent owner turn was reviewed separately.

**经单独授权的微信指引。** 候选放在消息中时，用一次本机查询返回了准确名称。生产第一版追加到专属 TOOLS.md 后，新会话注入量从 910 增至 1,113 字符，但仍然使用安装清单和系统进程，误报两项。已立即回滚并校验原哈希。该次 17,180 个输入 tokens 的输入评估约 108 s。第二版将运行状态证据要求放在文件开头，注入 1,106 字符。独立会话一次调用 /api/ps，逐字返回正确模型名。然而原私聊实发时，18,892 个输入 tokens，100.814 s，一次模型请求，零工具执行，用户实收两行，仍有错误。两个版本均已恢复到原文件哈希。

**Authorized WeChat guidance.** Including the candidate in the prompt produced the exact name. The first append raised the injected TOOLS.md size from 910 to 1,113 characters, but the agent used inventory and process output and listed both models. The original hash was restored. Evaluating 17,180 input tokens took about 108 s. The second version put the evidence rule first, with 1,106 characters injected. A separate session called /api/ps once and returned the exact name. In the original direct conversation the agent used 18,892 input tokens and 100.814 s for one request without tools. The user received two unverified names. Both revisions were rolled back to the original hash.

**运行时修正。** 经单独批准，将现有 pacs-now 切换到 0.2.0。Gateway 自动正常重启一次。保留旧插件和私有配置备份，未动 Ollama、模型、绑定或权限预设。OpenClaw 的 allowConversationAccess 赋予插件较宽的会话可见范围，allowPromptInjection 关闭。代码在入站时验证绑定摘要与直接会话，仅短暂关联符合条件的请求。只处理明确的当前模型列表问句，请求地址固定为本机 /api/ps，不从消息构造命令。输出模型名、无加载或未核实。其余任务由原 Agent 处理。微信 Agent 的 exec 缺少非空 command 时拒绝执行，不自动猜补。插件日志不含正文。四组测试通过，空参数拦截有六项模拟反例。

**Runtime change.** With separate approval the existing pacs-now plugin moved to 0.2.0. Gateway restarted once automatically. Original plugin and private configuration were retained. Ollama, model files, binding and permission presets stayed unchanged. OpenClaw grants broad hook visibility through allowConversationAccess. Prompt injection is disabled. The inbound handler verifies the pinned direct binding and briefly correlates matching requests. Explicit running-list questions use a fixed loopback /api/ps read. User text never becomes a command. Other tasks follow the existing agent path. Empty exec commands on the WeChat agent are blocked without inventing missing arguments. Plugin diagnostics omit message bodies. Four test groups passed, including six simulated malformed calls.

**原微信再次实收。** 10:01:29 本机 GET /api/ps 返回 200，插件记录 120 ms，通道随后确认发送。用户收到“当前没有已加载的模型。”相邻只读快照为空，观测窗口没有 Ollama 推理 POST。会话元数据有更新，但没有新推理用量或对应会话正文记录。插件耗时不等于端到端延迟。非空列表通过历史样本回放，尚无新版非空实收。其他自然语言任务仍需独立核实工具证据。

**Live owner receipt.** The loopback GET returned 200 at 10:01:29. The plugin recorded 120 ms, the channel confirmed sending and the owner received the empty-state text. Adjacent snapshots were empty. There were no Ollama inference POSTs in the window. Session metadata changed without new model usage or a corresponding transcript. Hook time is not end-to-end latency. Nonempty lists passed replay only. Other natural-language tasks still require independent evidence.

**Desktop。** 新建会话 → 标准模式下拉 → 极简模式 → MiMo 9B / Off。用上述实测耗时写运维结论，正确指出 98.9% 花在调用前。真实单轮 10.328 s，缓存命中 0%，输入 708、输出 74 tokens，零调用。极简仍有 bash、load_workspace_dependencies、read_image、working_directory。此会话没有注入 agent-instructions 和 skill-catalog，不能假定继承 V2b。结构化文件操作可选标准模式。保留原默认配置。

**Desktop.** In a new task, select Minimal in the Standard menu and use MiMo 9B / Off. The model correctly attributed 98.9% of elapsed time to the pre-call interval. One uncached turn took 10.328 s with 708 input tokens, 74 output tokens and no calls. Four tools remained available, including bash. No agent instructions or skill catalog were injected in this turn. Do not assume V2b is present. Standard remains available for structured editing. No default profile edit.

**为何加载 33 项。** 原厂 Standard 预设在任务开始前装配终端、文件、计划、技能及其他工具。R8 普通问答的请求头中，工具定义紧凑序列化约 31,576 字符，另有技能目录和运行环境等。极简为 2,202 字符。两轮题目不同，不能换算固定加速倍数。

**Why 33 tools.** The bundled Standard composition mounts terminal, file, planning, skill and other tools before the task. Compact serialization of its R8 tool declarations measured 31,576 characters alongside skill and runtime context. Minimal measured 2,202. The prompts differed, so these observations do not establish a speedup ratio.

**本机入口。** `~/.local/bin/pacs` 对纯整数四则表达式直接精确计算。其他普通输入从无工具 Off 开始，允许模型请求一次无工具 High。文件、宿主和完整工具需显式选择，模型不能自行增权。真实手册问答用 426 个输入 tokens，一轮完成且无额外写入。自动升档分支尚未在真实复杂任务上确认。MCP 复查只暴露 pacs-read 的 conversations_list，未扩展到微信或 DSH。

**Local entry.** The local helper evaluates integer arithmetic as exact fractions. Other plain prompts start in Off with no tools and allow one model-requested High pass without extra privileges. File, host and full profiles require explicit selection. A manual-writing task used 426 input tokens and one request with no workspace writes. Automatic escalation still needs a real complex case. The MCP probe exposed only conversations_list through pacs-read. No registration was added to WeChat or DSH.

```sh
~/.local/bin/pacs '17179869184/(1024*1024*1024)'
~/.local/bin/pacs '极简模式可以执行终端。写一句使用提醒。'
~/.local/bin/pacs --files '只读取当前目录的 README.md 并概括用途'
~/.local/bin/pacs-flow list
```

**Task Flow。** 在既有 pacs-read 中按需记录短备忘，实测优先级 2→1、等待 Desktop 结果、按条件人工恢复、完成和原生 CLI 回读。等待无推理、无常驻服务。支持 `add GOAL MEMO`、`list`、`priority ID 1..3`、`memo ID TEXT`、`wait ID CONDITION`、`resume ID CONDITION PROOF`、`done ID RESULT`、`cancel ID`。取消后已验证无法恢复。取消只终止该备忘，不停止外部进程。内部接口按本机版本锁定，更新后需复核。

**Task Flow.** A short local note in pacs-read moved from priority 2 to 1, waited for Desktop evidence, resumed on manual confirmation and completed. The native CLI found the record. No polling inference or daemon. A cancelled note rejected resume. Cancel affects only the note, never external processes. The helper pins the private API to this installed build.

## R8 续验 · 本机使用｜Local operation · 2026-12-13

**Desktop 已实发。** ChatGPT 正常退出重开后，复用原生产 Desktop，创建新会话并选中 Ollama MiMo 9B。Off 已选，High 可选。清单 46 项中已完成 29 项，待确认属于未完成。界面和本地会话均回答 17 项。1 次本机请求，0 次工具调用。标准模式加载 33 项工具，输入 10,580 tokens、输出 17，界面缓存命中 0%。轮内 76.605 s，其中输入评估 59.921 s、生成 1.224 s。其余时间不作归因。复核后应用签名、公证、7,621 项内容清单、V2b 与配置保持一致。

**Desktop verified.** A new Standard session selected local MiMo with Off and exposed High. The UI and transcript agreed on 17 outstanding items. One local request, zero tool calls. In this uncached turn, input evaluation dominated. The remaining time is unattributed. Vendor integrity and the reviewed profile stayed intact.

**本机调用。** 在目标工作目录中选择以下方式。普通问答可省略工具，数值任务优先直接计算。仅操作文件时不加载 shell。需要时手动叠加 High，默认设置不变。

**Local use.** Run from the intended working directory. Use direct calculation when possible. Select overlays per task. The file overlay omits shell tools. High is optional.

```sh
/usr/bin/python3 -c 'print(68 - 13 - 4)'
dsh --profile headless --patch "$HOME/.dsh/pacs-plain.yml" "简述缓存命中与冷启动的区别"
dsh --profile headless --patch "$HOME/.dsh/pacs-plain.yml" --patch "$HOME/.dsh/pacs-high.yml" "复核清单中的重复计数风险"
dsh --profile headless --patch "$HOME/.dsh/pacs-files.yml" "只读取当前目录的 status.json 并说明 remaining 字段"
openclaw --profile pacs-read mcp probe pacs-local-channel --json
openclaw --profile pacs-read agent --local --agent main --thinking off --message "仅查询 openclaw-weixin 路由记录数。limit 为 50，includeDerivedTitles 和 includeLastMessage 都必须为 false。只回答记录数。"
```

- **文件**　生产 Headless 的文件模式注册 7 个工具，实际为 read、edit、read。定点修改 JSON 后其他字节和末尾 LF 均一致。工具参数均指向目标文件。该配置减少可用工具，未增加沙箱，也不能证明任意路径都受限。旧会话额外写入两个临时文件的失败仍然有效。

  **Files.** Seven tools available. Read, edit and readback matched the intended path and exact bytes including the trailing LF. This is tool selection, with no additional sandbox or general path enforcement. Retain the earlier extra-file failure.
- **计算**　同一清单题 68 减 13 再减 4，Off 用 384 输入 tokens，轮内 2.535 s，错误回答 61。Python 结果 51。High 复核用 370 输入 tokens，轮内 3.934 s，回答 51。均无工具调用。首版 High 配置合成缺失 Provider 和模型，执行前已拦截并补齐。复核器遇到无工具时缺省的 tools 字段，随后通过保存的完成事件和正文复核，未重复推理。单例不证明 High 总是正确，也未启用自动升级。

  **Calculation.** Off answered 61. Python and one High review agreed on 51. The initial incomplete overlay was blocked before inference. An absent optional tool field required checking the saved completion event and output. No automatic escalation or general accuracy claim.
- **MCP**　生产本机按需配置 `pacs-read` 复用原 Gateway 的 stdio 服务。仅向该客户端开放 `conversations_list`。MiMo 发起一次工具调用，显式关闭消息和标题预览。调用 ID、参数、结构化结果及最终计数一致，5 条为路由记录数。两次推理，轮内 20.601 s。未更改主 Gateway 注册表、微信 Agent 或常驻服务。主对话及 Desktop 没有继承该工具。

  **MCP.** The on-demand local profile reuses the existing Gateway over stdio. Only list access was exposed to this client. A correlated call returned five route entries without previews. Two inference requests. No registration in the main Gateway, WeChat agent or Desktop.
- **通用 exec**　原微信 Agent 的独立本机会话未外发。MiMo 一次选择 exec，参数非空，实际执行 uname -a，退出 0。独立回读与工具输出一致，但取值范围偏大，回答添加了解释。最初仅允许精简参数的校验未通过，复核保留执行事实和格式失败。不得把这种回答当作原样标准输出。确定性查询继续用 `/pacsnow`。可选时钟工具仍关闭。

  **Generic exec.** A local non-delivering WeChat agent session ran one nonempty call. The observed broader command and its output were independently verified after the initial narrow check failed. Both requested facts were present. The reply was not verbatim. Keep deterministic queries on the verified command.

截至本检查点，新增微信自然语言查询尚无匹配入站记录，端到端待验。先前 `/pacsnow` 的 owner 实发验收继续有效。

No matching inbound natural-language query was observed at this checkpoint. Live acceptance for the owner command remains valid.

## R8 · 生产接入｜Production cutover · 2026-12-13

**授权 A 已验证。** 已修复非字符串命令体异常，12 种异常输入在宿主调用前被拒绝。已部署[只读插件](../../../tools/pacs-now/index.mjs)。Gateway 自动重启后原绑定与本地路由不变。绑定 owner 私聊 `/pacsnow`，程序关联两项固定命令、零退出和原样回复。用户确认两行一致。入站至插件发送成功 2.097 秒，未观察到 Ollama 推理请求或新增助手消息。可选时钟工具关闭。自然语言执行需另验。

**A verified.** The type guard rejects malformed input. The command-only installation preserved binding and routing after Gateway restart. The owner confirmed both lines. Ingress to plugin send confirmation took 2.097 seconds. No model request or new assistant entry was observed. This covers the command only.

**授权 B 已安装，部分通过。** 原应用及相关资料 15 项在内置盘同卷隔离。文件身份、内容、属主、属组、权限及根 ACL 回读。根扩展属性差异限定在系统 provenance 字段，保留前后摘要，未重写。原修改版保持隔离。清洁映像与 Applications 中的原厂应用均通过 7,621 项清单、严格签名及公证。未替换模型、停用 Ollama 或调整 macOS 安全机制。

**B installed, partial.** Fifteen items were quarantined on the internal volume. File identity, content, ownership, mode and root ACLs were checked. The root attribute delta was isolated to system provenance. Retain both digests and keep modified software offline. The image and installed app passed the manifest, signature and notarization checks.

- `/usr/local/bin/dsh --profile headless` 解析至正式包。V2b、MiMo 9B、本机 64K、Off、手选 High、关闭团队与自动标题。输出上限选用 8,192，最多重试一次。精简 Headless，另备 `pacs-full` 按需使用，后者未实测。问答数值正确，回复格式未严格遵守。文件逐字节一致，实际内核命令结果正确。另写了两个工作目录外的临时文件，核对为本次新建后移入私有证据区。范围验收失败。禁止将此结果解读为无人监管写操作通过。

  The CLI resolved to the installed app. Use slim Headless by default with full tools available separately. Local answers and file bytes were correct. Exact formatting and scope failed. Two extra temporary outputs were preserved privately. Unattended writes remain unapproved.
- 不可用回环地址仅用于临时失败 profile，退出 1，无成功回答，未见付费回退。未中断生产 Provider，未做全机网络审计。Headless 短时文件句柄未采到，保留实际进程参数、配置、会话与本地请求证据。

  The failure-only profile exited 1 with no successful answer or observed paid fallback. No production outage or host-wide traffic audit. No live Headless profile file handle was captured.
- Desktop 首次出现原厂 UI 设置写入时正常退出，核对仅新增三项 UI 设置后重开。实际 Host、用户数据、生产 profile 和窗口已核实，窗口显示 MiMo 9B Off。尚未确认新会话收发、生产 MCP 或通用 exec 的可靠性。历史审批状态以本节为准。

  Desktop quit normally on first settings drift. Only three stock UI entries were added. After reopening, the host, user data, profile and visible local model were verified. Desktop turns, production MCP and generic exec reliability remain open.

## R7 · 按需投入与真实结果｜Adaptive effort and verified results

**2026-12-12 · 两项生产变更均未执行。** 依据 [Issue #6](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6)，先保证执行和回传真实，再优化速度。以下更新 R6 的行动顺序。历史失败和原始数据保留。

**2026-12-12 · Both production changes remain pending.** Issue #6 prioritizes verifiable execution and delivery before latency. This section updates R6 priorities while preserving failures and original results.

### 微信与本机｜WeChat and host

- **确定性查询**　[候选插件](../../../tools/pacs-now/index.mjs)使用 OpenClaw 命令接口。仅绑定 owner 私聊可用 `/pacsnow`，同时要求通道授权和预先核实的账号、发送者及会话摘要。只执行两个固定 argv，校验退出状态与格式，逐行返回内核名及 HHMMSS，无模型改写。附加参数被拒绝，不接受远程脚本。真实本机命令分发 3/3，耗时 10、10、5 ms，另有 9 项拒绝和 2 项故障测试。尚未接入微信，时间不含微信传输。

  The candidate uses OpenClaw commands, channel authorization and a private pin for the verified direct owner. Two fixed invocations return validated kernel name and time without model rewriting. No command arguments or user scripts. Three local dispatcher successes, nine denial cases and two faults. These timings exclude WeChat.
- **开放式查询**　通用 exec 首次空参数，后续 Ollama HTTP 500 报 XML 闭合错误。保留 R6 兼容端点的 HTTP 400 记录。独立精简 CLI 试验中，仅暴露无参数时间工具，MiMo 自主选择，3/3 各一次调用、两次推理，调用 ID、参数、零退出、时刻和回答一致。总计分别 15.01、14.58、14.61 s，首轮输入 2,267–2,271 tokens，工具等待 46–63 ms。首次缺少工具清单声明导致未注册，修正后才获得以上结果。最终插件的可选工具另验绑定、注册及调用。未证明生产多工具选择、任意 exec 或微信回传可靠。

  Generic exec produced empty arguments followed by an Ollama XML parsing failure. Retain the earlier HTTP 400. After correcting tool manifest discovery, MiMo chose a no-argument clock in three separate single-tool CLI trials. Each used two model requests and one verified call. The final optional plugin tool was separately checked for binding, registration and invocation. Production multi-tool selection, generic exec and WeChat delivery remain unverified.
- **路由**　主 Agent 与微信默认本地，回退列表为空，当前绑定私聊为 MiMo。另有 2 条非微信通道会话显式指定 DeepSeek，8 条旧会话指定 Qwen。未改动。复用前须检查有效路由，拒绝自动转云。没有通过生产断服测试。

  Main and WeChat defaults are local with no fallbacks. The owner conversation uses MiMo. Two off-channel sessions explicitly select DeepSeek and eight older sessions specify Qwen. Preserve them, verify routes before reuse and deny automatic cloud use. No production outage test.

### 任务验收与复用｜Task evidence and reuse

| ID | 范围 / Scope | 结果 / Result |
|---|---|---|
| A | 本机 Python / Host | 等待期间计算 1..99 为 4950，无模型调用。 / Sum verified while waiting, zero inference. |
| B | 候选 / Candidate | 两条本机路径见上，微信实发待批准。 / Both local paths above. Live delivery pending. |
| C/D | 官方只读 DSH / Vendor CLI | 先写计划，再读实测 CSV、检查旧值、用 Python 计算、改写并回读。最慢 A，总计 101,225 ms，查询 0/2。四行正确，漏末尾 LF，原始字节验收失败。独立校验后仅修正新副本并回读。 / Correct analysis and four lines after planning and six tool calls. Original lost LF. Corrected copy independently verified. |
| E | OpenClaw Task Flow | 私有状态目录持久化优先级、依赖、备忘和下一步。新进程恢复，子进程结束事件触发继续，旧修订重复恢复被拒绝，取消意图保留。 / Persisted state restored in another process. Child exit triggered resume. Duplicate revision rejected and cancel intent retained. No production daemon or automatic reboot test. |
| F | 故障 / Faults | 命令出错或格式异常时拒绝报告成功。通用 exec 仍失败。 / Invalid output and execution failures stop cleanly in the command handler. Generic exec remains unresolved. |
| G | 原生临时窗口 / AppKit | Ollama 直连两张不同排列的四色图均答对。原生控件切换并复原，MiMo 识别视图图像蓝、红，恢复哈希一致，窗口已关。 / Two four-color probes passed. Native checkbox toggled and reverted. MiMo identified blue and red from view captures. Restored hash matched. No DSH Computer Use or third-party GUI claim. |

复用 C04–C08。简单计算直接做，普通语言任务用 Off，实时状态要工具证据，复杂任务按需用 High、计划或已有子任务。风险和权限单独判断，禁止自行扩权及递归推理。16 GiB 默认串行。复查 [Issue #3](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/3) 路由代码，保留本地策略，不启用关键词转云。DSH Goal 可持久化目标，Jobs Local 仅进程内。此轮 Task Flow 试验使用已装版本内部接口，升级需重验，未部署新调度器。

Reuse C04–C08. Compute directly when possible, use Off for ordinary language, require evidence for live data, and choose High, plans or existing subtasks as needed. Validate authorization separately, prevent recursive inference and serialize model work. Issue #3 keyword-based cloud selection stays inactive. DSH Goal persists objectives while Jobs Local is process-bound. Task Flow used version-specific internals in a local trial. Revalidate on upgrades.

DSH 原厂清单、严格签名、公证前后保持一致。CLI 共 58.22 s，轮内首事件 14.118 s、首正文 14.130 s，7 步累计输入处理 16.633 s、生成 31.407 s、工具等待 1.567 s。各计时区间有重叠。另一次视觉测试未驻留 17.279 s、已驻留不同图片 2.039 s，无相同前缀缓存结论。进度规则仅做事件回放，6 个检查点、14 项边界测试。可验证进展允许继续，空闲与无进展分开处理，安全且方法变化才允许有限重试。资源耗尽或达到最终期限保存状态并停止。尚未接管生产超时与取消。

Vendor manifest, strict signature and notarization stayed intact. Timings overlap. The CLI took 58.22 s. First recorded event and text arrived at 14.118 and 14.130 s from turn start. Prompt evaluation, generation and tool waits were measured separately. The two vision runs differed in residency and image. Six checkpoints and fourteen policy cases were replayed locally. Continue on progress, distinguish idle from stalled work, retry only with a safe changed method and stop at resource or final limits. No production timeout changes.

### 独立审批｜Separate approvals

1. **DSH**　按[现有清单](PRODUCTION-CUTOVER-2026-12-12.md)批准约 30 分钟 DSH 专属窗口。原包及插件私有隔离，原厂安装验签，干净配置回归。失败仅恢复可信来源或保持停用。

   Approve the DSH-only window under the existing checklist. Quarantine old software privately. Verify the vendor installation and clean profile. Restore trusted sources only or remain offline.
2. **微信**　建议先批准命令版。按基线哈希核对现有配置，启用经审核的本机插件，仅让绑定私聊执行固定查询，保留鉴权和其他路由。配置验证通过，尚未启用。若需重启 Gateway，须同时批准短暂消息中断。由 owner 发送测试，核对入站、执行、回传。失败恢复原配置并复核通道。可选时间工具默认关闭。生产自然语言任务缺少证据时仍不应采信。

   Start with the command-only variant. Check configuration drift, preserve identity and routes, and obtain approval for any brief Gateway interruption. The owner sends the trial. Match ingress, execution and delivery. Restore the previous configuration and check channel health on failure. The optional clock remains off by default.

本机私有核对在 `PRIVATE_EVIDENCE_ROOT/round7/` 运行 `/usr/bin/python3 -B verify.py` 和 `/usr/bin/python3 -B progress.py`。脱敏交付在 `WORKSPACE_ROOT/runs/CODEX-20261212-R7/`。仓库仅含候选代码和合成测试。运行 `node --test tools/pacs-now/index.test.mjs` 不接触生产配置。

Run private evidence and progress checks in the round 7 directory. The external workspace contains redacted results. Repository tests use synthetic identities and do not touch production configuration.

## R6 · 原始基线｜Original baseline

2026-12-12 · R6 · **生产替换待批准，微信工具验收失败。** 基于 `1bbaca9`。当前目标是让已授权用户能在 Mac 上提交真实任务，取得可回读的结果。优先修复工具执行的真实性，再降低延迟。

2026-12-12 · R6 · **Production replacement on hold. WeChat tool execution failed acceptance.** Based on `1bbaca9`. An authorized user should be able to submit real Mac tasks and verify the results. Prioritize correct execution before latency.

## 有效决策与实测路径｜Decisions and observed paths

沿用[总览](../../00-PACS-OVERVIEW.md)和[架构](../../04-ARCHITECTURE.md)中的任务证据与人类审批，按 [Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5) 优先原生 CLI、其次 MCP、GUI 按需。[旧路由](../../05-EXECUTION-CAPABILITY-AND-MODEL-ROUTING.md)、[云工作站](PHASE2-CLOUD-WORKSTATION-SPEC.md)和[自适应路由](MODEL-ADAPTER-AND-ADAPTIVE-ROUTER-SPEC.md)中的云端优先、推理桥与调度设计暂缓。保留[二期验收](../../../tests/PHASE2-ACCEPTANCE.md)中的本地路由、身份与回执要求。主动推送、重试、附件和零推理投递尚未验收。

Keep task evidence and human approvals from the overview and architecture. Follow Issue #5 in preferring CLI, then MCP, then GUI as needed. Defer the earlier cloud-first, inference bridge and scheduling designs. Retain Phase 2 routing, identity and receipt checks. Proactive delivery, retries, attachments and delivery without inference remain unverified.

```text
A  verified rc.5 Headless CLI (candidate) -> Ollama /v1
B  owner WeChat -> existing plugin -> OpenClaw Gateway -> WeChat agent -> Ollama
C  native CLI -> same Gateway -> main agent -> tools / knowledge subagent -> parent
   MCP client -> registered stdio OpenClaw server -> conversations_list
```

两条推理路径独立，共用现有 SSD 权重 `mimo-v2.6:9b-q4_K_M`、65,536 上下文，实测请求串行。Gateway 为本机回环，OpenClaw 2026.6.11，微信插件 2.4.10。主 Agent 与微信 Agent 默认均为本地 MiMo，回退列表为空。另两个旧会话存在显式云模型覆盖，未清除，复用前核实会话实际模型。

Inference paths run independently with the same SSD weights and 65,536 context. Trials were serialized. The loopback Gateway runs OpenClaw 2026.6.11 with WeChat plugin 2.4.10. Both agents default to local MiMo with empty fallback lists. Two older sessions retain explicit cloud overrides. Check the effective model before reuse.

## 七项验收｜Seven acceptance checks

| 项目 / Check | 实测与边界 / Observations and limits |
|---|---|
| 1 · DSH | **候选通过 / Candidate only**　沿用此前问答。原厂只读 CLI 直连本地，32.77 s，额外执行目录检查后读、写、回读，随机值与回答一致，末尾换行未保留。前后 7,621 项清单、严格验签、公证均通过。 / Prior Q&A retained. Direct file trial included an extra directory check. Value matched, trailing LF lost. Manifest, strict signature and notarization verified before and after. |
| 2 · CLI | **实测通过 / Verified**　原生 OpenClaw CLI 新会话，无外发。17 + 26 返回 43。 / Fresh session returned 43 without channel delivery. |
| 3 · MCP | **限定通过 / Scoped**　独立配置注册一个 stdio 服务，SDK 发现、调用只读工具并回传 5 条会话路由记录。生产 OpenClaw 注册表为空，DSH 内置客户端未实测连接。 / Separate registration, discovery and read returned five route entries. No production registration or DSH client test. |
| 4 · OpenClaw | **主路径通过 / Main path verified**　首次空参数校验失败，随后一次真实 `uname -s` 退出 0，调用 ID、Darwin 与回答一致。知识子任务返回 91，核对父子会话及最终回传，初始 yield 无正文。 / Empty arguments rejected, then one verified execution. Child and parent returned 91 after the initial yield. No WeChat delegation claim. |
| 5 · 微信 / WeChat | **问答通过，工具失败 / Q&A verified, execution failed**　绑定 owner 与实际私聊一致。插件本机模拟 owner 和非 owner 共四项通过，未用陌生人实测。见下表。 / Owner matched. Four local authorization cases passed. No live stranger trial. |
| 6 · 本地失败 / Local failure | **部分 / Partial**　候选 DSH 与独立 OpenClaw 指向不可用回环地址，均退出 1，无成功答案，仅见本地候选失败。未做生产断服或全机网络审计。 / Both isolated clients failed locally with exit 1 and no successful reply. No live outage or host-wide traffic audit. |
| 7 · 恢复 / Recovery | **部分 / Partial**　内置私有副本核对当前配置与两份 LaunchAgent 的哈希、属主、属组、模式。副本配置验证、plist 语法、标签与程序路径通过。 / Private copies of config and two service definitions checked offline. No service restart, independent disaster recovery or full metadata guarantee. |

## 微信质量证据｜WeChat quality evidence

所有测试由绑定用户发送，后台有本地模型会话及插件发出记录，用户确认收到。下列时间从会话输入到助手输出，未计完整网络投递。

The bound owner sent the tests and confirmed receipt. Local sessions and plugin sends were observed. Durations cover transcript events, excluding full delivery latency.

| 测试 / Test | 秒 / s | 证据 / Evidence |
|---|---:|---|
| A · 17 + 26 | 90.643 | 43。同期 Ollama 输入评估 17,421 tokens，89.067 s。 / Correct. Prompt evaluation dominated. |
| B · kernel | 4.797 | Darwin。仅重算 565 tokens，3.453 s。零工具调用、零结果。 / No tool call or result. |
| C · kernel + live clock | 5.785 | 六位时间与入站秒相同，零调用、零结果，来源未定。 / Time matched the inbound second. No execution evidence. |

B 的低延迟与前缀复用相符，无法代表冷启动或真实执行耗时。微信会话报告含 20 个工具，系统提示约 3.2 万字符。绕开微信投递，直接在同一 Agent 的新会话测试仍未调用工具。不能据此将故障归因于微信网络或某个特定插件。

B is consistent with prefix reuse. Its latency does not measure cold starts or actual execution. The session reported 20 tools and about 32k system prompt characters. A fresh session on the same agent also skipped execution without channel delivery. No specific plugin or network cause is established.

独立精简试验将首轮输入降到约 2.5–2.7k tokens。部分真实执行成功，但有空参数重试或回复偏离。另一次兼容端点在工具结果回送时出现参数类型 400。更换独立本地 Provider 标识后仍未通过严格验收。保留现状。下一步先在本地核对一次合法参数、对应结果、退出 0 与逐行一致的最终回复，三次连续通过后再由 owner 发起微信复测。无结果应明确报告未执行。

Isolated lean trials reduced initial input to roughly 2.5–2.7k tokens. Some commands ran, with invalid first calls or inaccurate replies. A compatible endpoint returned HTTP 400 on argument type during follow-up. A separate local provider ID also failed strict acceptance. Require three consecutive single valid calls with correlated zero exits and exact replies before owner retest. Report missing execution explicitly.

## 下一步与审批｜Next steps and approval

- **A**　按[切换清单](PRODUCTION-CUTOVER-2026-12-12.md)一次批准 DSH 专属窗口。沿用 [V2b](MIMO-AGENTS-V2b.zh-CN.md)、Off、关闭自动标题和团队，按需增加工具或手选 High。保留合法宿主能力。候选的输出上限和单次测试权限不直接迁入生产。

  Approve one DSH-only window using the linked checklist. Keep V2b and Off, disable model titles and teams, and enable broader tools or High on demand. Review test output limits and execution permissions separately.
- **B/C**　先修正独立候选的工具行为。通过后才提请微信 Agent 局部变更，保留 owner 校验，禁止将消息直接拼接为命令。需要重启另批。复用现有 CLI 与 MCP，不增网关。

  Resolve tool behavior offline first. Seek approval for a scoped WeChat agent change only after validation. Preserve owner checks and never interpolate messages into commands. Any restart requires approval. Reuse existing CLI and MCP.
- **门槛调整**　QA7、完整 Desktop、T6 与 TCC 分项验收，不阻塞 Headless、CLI、MCP 或 P9。保留原完整性失败。测试账户按需使用，日常注销。暂缓密码、账户体系、Runner 和自动登录。

  QA7, full Desktop, T6 and TCC are independent checks. Preserve integrity failures. Keep the test account signed out when idle. Defer credential systems, additional accounts, Runner and auto-login.

`WORKSPACE_ROOT/runs/CODEX-20261212-R6/` 仅存脱敏结果。原始记录、短配置候选、离线恢复副本及核对脚本留在 `PRIVATE_EVIDENCE_ROOT/round6/`。历史源目录不变。以下在该私有目录内运行，第一行只核对现有记录，第二行重新调用只读 MCP。

Only redacted results go to the external workspace. Raw evidence, candidate settings, offline copies and scripts stay in the private directory. Historical sources remain in place. Run there to check saved evidence or repeat the read-only MCP call.

```sh
/usr/bin/python3 -B collect.py
/opt/homebrew/bin/node mcp_read.mjs
```
