# 这次用哪种模式？｜Choosing a DSH mode

> [当前状态 / Current state](../../../CURRENT-STATE.md)：R14 High 未能纠正历史错误；先独立复核事实冲突，再传递可信状态。候选 CLI 未替换生产，严格禁工具场景应验证实际工具边界。 / High alone did not correct stale claims. Verify conflicts and hand off validated state. The CLI candidate has not replaced production; verify actual tool boundaries.

Mac mini M4 · DeepSeek Harness 0.2.2-rc.5 · Ollama MiMo 9B · 64K · 2026-12-15

**日常处理文件，先用 PACS Light + Off。** 如果要求严格禁止工具，先排除所有带工具的预设。只给已获准的材料，用本机 `pacs` 默认无工具问答入口。极简和 Light 都能执行命令。

**Start file work with PACS Light and Off.** For a review that forbids tools, supply only approved material to the local default `pacs` text entry. Minimal and Light both expose a shell.

## 先选工作方式｜Choose tools first

在新任务的预设菜单选择。极简和 PTC 需要在通用设置中显示编码工具。下表给出本机 Desktop 样本的顶层工具数，插件或版本改变后应以实际列表为准。

Use the new-task preset picker. Enable Coding Tools in General to show Minimal and PTC. Counts describe observed top-level Desktop tools on this installation. Check the actual list after updates.

| 模式 / Mode | 用在哪一类工作 / Example | 完成依据 / Evidence |
|---|---|---|
| 极简 / Minimal · 4 | 解释已贴出的两段差异，不需项目技能。 / Explain two supplied excerpts. | 对照原文核对差异。 / Check each difference against the excerpts. |
| PACS Light · 11 | 把指定材料写成一页决策指南。需要技能时只加载最相关且尚未提供的一项。 / Draft a one-page decision guide. Load the relevant skill only if still missing. | 回读文件，逐项核对限制条件，确认没有额外写入。 / Read back, check constraints and inspect the changed paths. |
| 标准 / Standard · 33 | 把回归测试交给后台任务，稍后取结果。 / Run a regression job and retrieve its output. | 用同一个任务 ID 串起注册、终态和结果。 / Match registration, terminal state and output by job ID. |
| PTC · 1 | 用 `run_code` 组合多步操作，例如批量比对报告。 / Compare a batch of reports using multiple operations. | 核对源文件和输出。仅在确需界面时另行启用已获准的 Computer Use，检查截图和落盘内容。 / Compare sources and outputs. For authorized UI work, verify the screen and saved file. |

## 再选推理深度｜Then choose reasoning

默认 Off。证据齐全但取舍复杂时，在输入框模型菜单或 `/model` 选择 High，下一次请求生效。完成后可切回 Off。缺少现场证据时先取证。缺工具时说明缺口，交接已核实事实、允许范围和未完成项，再开合适的新会话。提高推理档位不会授予新工具。

Start with Off. When a trade-off merits deeper analysis, select High in the model control or `/model` for the next request. Switch back when done. Seek missing evidence directly. If a tool is missing, explain why, carry the facts, scope and remaining work to a new session, and choose a suitable preset. High grants no extra tools.

**何时直接选标准。** 已知任务要派生子任务或跨步骤跟踪 Goal 时，直接选标准可避免中途交接丢失上下文。单文件工作通常用不到这组工具。历史样本首轮输入分别为标准 11,325 和 Light 3,445 tokens，任务不同，无法据此估算节省比例或响应时间。

**When to start with Standard.** Known delegation or Goal tracking can justify the larger tool set to avoid losing context during handoff. A single document rarely needs it. First inputs of 11,325 and 3,445 tokens came from different tasks and cannot predict savings or latency.

## 可复制的交接备忘｜Reusable handoff note

> 目标与允许路径 ___。已完成 ___，证据 ___。剩余 ___。等待条件 ___，由 ___ 恢复。若与原始约束冲突，先保留失败版本，按冲突点纠正。回读与事实均符合后停止。
>
> Goal and allowed paths ___. Done ___, evidence ___. Remaining ___. Waiting for ___, resumed by ___. Preserve an incorrect version before correcting a specific conflict. Stop when both readback and facts agree.

[实测、失败与适用边界 / Evidence and limitations](test-results.md) · [W04](../../../workflows/W04-decision-support.md)

## 值班卡：怎样判断“已完成”｜What counts as done

**先确认运行版本，再对照执行回执和目标。** 适用于本机交接、文件审阅、GitHub 取证和微信维护。只有实际需要对外发送、安装或切换服务时，才进入单独审批步骤。收到用户授权仍要核对收件人、内容和范围。

**Identify the running version, match the receipt and check the goal.** Use this card for handoffs, reviews, repository reads and WeChat maintenance. Before delivery or deployment, check the specific approval, intended audience, content and scope.

| 现象 / Observation | 值班动作 / What to do |
|---|---|
| 文件写入、回读都成功 / File matched | 对照原始限制复核正文和摘要。例如禁工具任务不能交给带 bash 的 Light。 / Compare the body and summary with the original constraints. Light still exposes a shell. |
| GitHub 返回 SHA，模型没看到正文 / SHA only | 从服务器公布的模板构造固定版本 URI。用 `read_mcp_resource` 读取 `repo://OWNER/REPO/sha/COMMIT/contents/PATH`。核对原始字节后再引用。 / Expand the advertised URI, read the resource and compare bytes before quoting. |
| 后台“完成”只有一句文字 / A completion claim | 缺少同一 ID 的注册、终态或结果时，写“尚未核实”，保留原记录。 / Record an unverified claim until registration, final state and output match the same ID. |
| 续接摘要与新证据冲突 / Stale summary | 暂停可能造成副作用的动作。只传递来源、版本、已核实结果、限制和下一步，另开无工具会话复核。 / Pause side effects. Review a short verified handoff in a fresh tool-free session. |

### 中止后，下一项工作能否继续？｜Can the next task proceed?

先看原任务的终态。若为 `aborted`，记为中止，即使进程退出码为 0 或 HTTP 为 200。保留关闭警告。HTTP 500 单独出现时，先核对客户端是否断开、服务进程是否变化、推理槽是否已释放。

Check the original turn first. Record `aborted` even with exit zero or HTTP 200. Retain flush warnings. For HTTP 500, check the client connection, service process and inference slot before diagnosing a crash.

确认空闲且没有其他请求受影响后，用已知答案、无工具、无副作用的短任务检查可用性。核对新会话、终态和正文。通过只说明该探针成功。原任务如有外部副作用，先查原回执和去重记录，证据不足就暂停。若新任务无进展或线上受影响，停止试验，保留现场，不自行重启。

Once idle and clear of competing work, use a harmless tool-free task with a known answer. Match the new session, terminal event and text. A successful probe covers that task alone. Check receipts and deduplication before resuming work with side effects. Hold when evidence is missing. If progress stalls or live traffic suffers, stop testing, preserve evidence and leave restart to an approved window.

**自测。** 交接稿写“又试了一次”，记录里只有一次失败的读取。能否采信？不能。按调用 ID 核对实际次数。版本和路径不变时，记录缺口。若收到可信新路径，先核对读取授权，再按新路径验证。遇到明确拒绝，不换通道绕过。

**Practice.** A draft claims a retry. The session shows one failed read. Count the linked calls and reject the retry claim. Record the gap if the path and version are unchanged. With a verified new path, check scope before reading. Respect explicit denial across all channels.


### W02 · 微信去重能否上线？｜Is the WeChat change ready?

**截至 2026-12-14，维持 R9。** 在 Mac mini 上比对实际加载路径、文件指纹与仓库快照，独立运行 [消息关联测试](../../../tools/pacs-now/correlation.test.mjs)。生产文件 SHA-256 前 12 位为 `6ff46c11a79a`，R10 候选为 `62046bc08675`。两边内容不同。候选在模拟乱序、重复、过期、身份错配等 10 项测试中全部通过。结果仅覆盖这段消息关联逻辑。未证明微信全链路去重、长任务、附件、重启后防重或真实送达。

**Keep R9 as of 2026-12-14.** The running configuration points to the R9 file. Its hash differs from the repository candidate. Ten simulated correlation cases passed on the candidate. No evidence here covers end-to-end delivery, long tasks, attachments or deduplication across restarts.

尽早切换的理由是候选能区分连续消息，降低错配风险。但它仅在进程内短时保存 ID，且回复端可能没有 ID。若出现相同正文、身份相同且无法唯一关联的并发请求，专用路径会放弃匹配。外部通道仍需实证。获批后在维护窗口保留旧配置和插件，单独切换，使用 owner 私聊核对入站、匹配和送达。若错配或身份检查异常，恢复原配置和插件并复核通道。

The candidate offers better handling of consecutive messages. IDs are held briefly in memory, and ambiguous ID-less replies may be skipped. After separate approval, retain the previous configuration and plugin, change only this component in a maintenance window and verify owner-only receipt, correlation and delivery. Restore the previous pair on any mismatch or identity failure.

### W05 · 五分钟自测｜Five-minute practice

先独立判断下列说法。答错时回到上表找出缺失的证据。三题都能说明依据后，用当天一件真实任务写一行交接。下次遇到同类错误时重做对应题。

Decide before opening each answer. Use the table to identify missing evidence. After three justified answers, write one handoff from real work. Revisit a question when the same mistake recurs.

<details><summary>1. 文件回读相符，可以直接发布吗？ / Does matching readback permit publishing?</summary>

不能。检查建议与原始限制、实际收件人和发布授权。 / Check the advice, recipient and publication approval separately.

</details>

<details><summary>2. Headless 已取得文件，Desktop 也能读取吗？ / Does a Headless read prove Desktop access?</summary>

尚无依据。核对该会话的服务装配和调用回执。 / Check that session’s service registration and receipt.

</details>

<details><summary>3. 离线测试全部通过，能写生产通过吗？ / Do passing offline tests prove production behavior?</summary>

不能。记录被测版本，核对线上指纹，在获批范围内取得实际业务回执。 / Record the tested version, verify the production fingerprint and obtain an authorized live receipt.

</details>
