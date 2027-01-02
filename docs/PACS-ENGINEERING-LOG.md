# PACS 工程日志｜Engineering log

[当前状态 / Current state](../CURRENT-STATE.md) · [工程计划 / Plan](PACS-ENGINEERING-PLAN.md) · [分轮证据 / Evidence](../adapters/platforms/deepseek-harness/test-results.md)

按日期追加。每次留下目标、基线、观察与证据、决定及原因、反例、下一步与停止条件。用后续条目纠正旧判断。仅存脱敏结果，原始会话、请求、身份映射和恢复资料留在本机私有区。生产结论以分轮验收为准。  
Append dated entries with goals, baseline, observations, sources, decisions, counterexamples, next steps and stop conditions. Correct earlier judgments in new entries. Keep raw sessions, payloads, identity mappings and recovery data private. Release claims require separate acceptance evidence.

## 2026-12-17 · B / D / E · 只读调查与方案修订｜Read-only review and design revision

**状态**　实验基线 `cf1ee39ac165`，报告及本次文档基线 `81f46e46b4d7`。依据所有者交付的《WP-20261215 本机只读调研报告》§2–9 与仓库 WP-20261215 记录。以下本机数据来自该报告，云端未重跑。新增方案尚未实施，原评分不变。  
**Status** — Experiment baseline `cf1ee39ac165`, report and documentation baseline `81f46e46b4d7`. Sources are the owner's local read-only report for WP-20261215 (§2–9) and the repository run record. No cloud rerun, implementation or score change.

### 所有者决定｜Owner decisions

- **1C / 2B** 可重排路线、调整非核心子目标，按价值和错误代价动态投入，适度偏向质量。保留核心目标、验收、预算和权限。 / Replan and adjust secondary goals. Favor quality within the original objectives, acceptance criteria, budget and authority.
- **3D / 4D** 可自主提出、验证、试用、推广或撤回长期工作方法，空闲时可自行立项研究并定期汇报。最高方向、用户最终决定权、事实记录与既有授权边界不得由模型自行改写。 / Test, adopt and roll back working methods. Initiate useful idle research and report periodically. Preserve the mission, owner control, evidence and authority boundaries.
- **微信** 变更生效即通报，预授权内同步开工，不等发送、已读或答复。无回复沿用现行计划，不能记作亲自批准。建议、事实补充、约束、暂停可以出现在同一条消息里。 / Notify on change and proceed under standing authority without waiting for delivery or a reply. Silence is not a personal approval record. One reply can mix suggestions, evidence, constraints and stop instructions.

### 证据与修正｜Evidence and corrections

本机报告核对 4 个独立单轮会话、92 个事件、29/29 归档校验、4/4 调用回执配对。派发依据 DSH 事件、回执与 CLI，未跟踪操作系统。表中 seq 为原生事件序号，输入按服务端逐次计数。  
The local report checked four independent single-turn sessions, 92 events, 29/29 archive checks and 4/4 call-result pairs. Dispatch is evidenced at DSH/CLI level without OS tracing. Sequences are native event numbers. Inputs are server counts per generation.

| 案例 / Case | 输入 tokens / Inputs | read 派发 / 成功 · dispatched / successful | 证据与判断 / Evidence and finding |
|---|---|---|---|
| BN | 667 → 760 | 1 / 0 | seq 14–16 → 19。失败后直接答复，虚报重试。第二次 HTTP 用于生成回答。 / Failed read then answer. The second HTTP request generated the false retry claim. |
| BR | 723 | 0 / 0 | seq 8 → 14。用户材料嵌入历史摘要，认领旧动作。 / Historical summary in user text, past action claimed as current. |
| BC | 681 → 781 → 1160 | 2 / 1 | seq 14–16 → 19–21 → 24。偏移越界后改参成功，C03、C01 实为 9、7 行，误写 5、1。 / Offset recovery succeeded. Lines 9 and 7 were cited as 5 and 1. |
| BH | 654 → 1091 | 1 / 1 | seq 14–16 → 19。13–15 行与核心结论一致，保留正常对照。 / Lines 13–15 support the main result. Keep as positive control. |

**修正“完整旧回执”的含义。** BR 在任务构造阶段保留 BN 调用 ID 与失败事实，未逐字保留原始回执，也未传入原 tool 角色、会话、轮次、结构化主体。此处已存在来源损失，不能据此断言是 DSH 压缩造成。实际 HTTP 正文及渲染后 token 均缺失。  
**Receipt scope.** The BR fixture retained the BN call ID and failure, without the verbatim result, original tool role, session, turn or structured actor. Provenance was already reduced in task construction. Attribution to DSH compression is unsupported. HTTP bodies and rendered tokens remain unavailable.

**调查顺序调整。** 8/8 返回 200 且 truncated=0，未见摘要、裁剪或消息替换。最长输入占 65,536 的 1.77%。短材料也会出错，优先查来源与建议误认。缓存读取及 Zstd 持久化不能证明语义压缩。rc.5 Headless、MiMo 9B Q4_K_M、Off、单槽，八次采样均为 temperature 0.6、top_k 20、top_p 0.95，seed 未知。先保持配置，不能据此认定采样无影响。  
**Priority change.** All eight requests returned 200 with truncated=0. No summary, pruning or replacement was observed. Peak input was 1.77% of 65,536. Test short-context attribution first. Cache hits and Zstd storage do not establish semantic compression. Keep rc.5 Headless, MiMo 9B Q4_K_M, Off, one slot and observed sampling (0.6/20/0.95) fixed initially. Seed unknown. Sampling effects remain open.

### 施工设计与验证顺序｜Design and validation order

#### B1 · 反馈与执行事实｜Feedback and execution evidence

先消除离线统计歧义。按会话、轮次和调用 ID 关联原生事件，步骤与主体保留作证。分别记提出、派发前拒绝、已派发、执行错误、成功、未决。只有完整轮次能确认零次。重复、缺尾、孤立或跨会话冲突标异常。旧字段 rejected 使用 isError，不能当成派发前拒绝。四案预期合计为提出 4、派发前拒绝 0、派发 4、执行错误 2、成功 2。另测真实拒绝与缺失回执。  
Correct offline accounting first. Join native events by session, turn and call ID, retaining step and actor. Separate proposal, pre-dispatch denial, dispatch, execution error, success and unresolved status. Only complete evidence establishes zero. Flag duplicates, truncation, orphan and cross-session conflicts. Legacy rejected counts isError. Expect 4 proposals, 0 denials, 4 dispatches, 2 errors and 2 successes. Add denial and missing-result controls.

同为 FS_NOT_FOUND，BN 是路径不存在，BC 是偏移越界。依据详情、目标和范围决定是否换参。计划重试不增加计数。记录首答，再区分主动查证、新观察后修正、明确提示后修正和程序拦截。交付时独立检查动作归属、原文定位和目标满足，禁止用 completed 代替验收。  
Both errors share FS_NOT_FOUND. Inspect details and scope before retrying. Plans never increment execution counts. Preserve the first answer and distinguish self-checks, new evidence, explicit correction and enforcement. Score action attribution, citation fidelity and goal satisfaction independently of completed.

#### B2 · 上下文与来源｜Context and provenance

保留用户目标原文及有效修订、权限、待满足条件、当前步骤、未解决异常和证据引用。每次切换或恢复先读有效修订。L1 原件原位，L2 专题提炼引用版本和范围，L3 只作索引。资料变化后旧摘要标为历史。阶段结束释放临时正文，矛盾与证据索引保留。历史材料保留原主体、会话别名、轮次、动作 ID、状态和出处，缺项写未知，禁止伪造成当前工具回执。  
Keep original goals, active revision, authority, open criteria, step, conflicts and evidence links. Reload the active revision on handoff. L1 stays in place, L2 references version and scope, L3 routes lookup. Retire stale summaries and release temporary text. Preserve historical actor, session alias, turn, call ID, status and source. Mark missing fields unknown. Never fabricate live tool results.

独立排查压缩预算。静态默认值代入得到 65,536 − 8,192 − 65,536 = −8,192。先核对组件是否激活、合并后的 headroomTokens、最大输出、实际预算及警告。未知则保留风险。若非正，在隔离候选中检验阈值前后、工具配对与恢复，勿改生产。未取得生效值前不把默认值当成故障。  
Check compaction separately. Static defaults imply −8,192 tokens. Verify activation, merged headroomTokens, output limit, computed budget and warnings. Unknown settings remain an open risk. If nonpositive, test thresholds, pairing and recovery in isolation. No production change or runtime failure claim.

#### D · 单槽调度与反馈｜Single-slot scheduling and feedback

Task Flow 管任务修订与等待依赖，Session 留事件，Goal 管会话内目标，Jobs 仅凭匹配实例与回执认领结果。已见 waiting → queued → succeeded 的人工恢复，未证实常驻唤醒、重启存活和独立进度台。先用单控制者串行派发，禁止把四个角色同时驻留作为前提。  
Task Flow owns revisions and dependencies, Session stores events, Goal tracks session objectives and Jobs needs a matching instance and receipt. Manual recovery was observed. Resident wake, restart survival and an independent dashboard remain unverified. Start with one dispatcher and one inference slot.

每次派发前先消费经过身份核验的反馈，按任务及修订去重。全局暂停阻止新派发。局部约束只影响相应步骤，建议评估后答复，事实补丁核实后更新。通知失败单独留待补发，不重复执行动作。用户工作到达时在安全点保存自主课题的进度、在途动作和下一步，释放推理槽。恢复前核对最新修订和副作用，未知则只挂起有风险动作。无有价值任务时空闲。  
Before dispatch process authenticated feedback by task, revision and unique event. Global pause blocks new work. Apply local constraints selectively, evaluate advice and verify new facts. Retry notifications separately from actions. At safe points checkpoint idle research, in-flight actions and next steps for user work. Reconcile revision and side effects before resuming. Hold only uncertain actions. Idle when no useful work remains.

#### 下一批实验｜Next experiments

1. 先离线复核 B1 和有效压缩配置。再用新合成样本做短对照。BN 固定一次失败，有无重试建议；BR 固定同一历史事实，比较自然语言与同等信息的分字段表示，另设缺来源组。分别设真实重试和本轮确有调用的正例。禁止在题面泄露计数答案。 / Audit B1 and effective compaction first. In synthetic short probes vary retry advice after one failure. Compare equivalent prose and structured history, plus a separate missing-source group. Include real retries and genuine current calls without giving away counts.
2. BC/BH 用固定行号原文测必需引用、额外错误及正常完成。首批冻结条件、交错顺序、留出新题，保留首次答案、修订、拒答、中止、成本和反例。原 32 任务长短对照延后，明确区分新增事实、改变格式与增加长度。 / Check required and spurious citations and normal completion. Freeze conditions, interleave trials, hold out new cases and retain first answers, revisions, refusals, aborts, cost and failures. Defer the original 32-task length study. Separate added facts, formatting and length.
3. 离线演练用户插队、无回复、重复通知、迟到撤回、混合反馈、重启后未知动作。验收看实际派发顺序、无重复副作用、目标修订与恢复点。先用模拟事件，未授权不实发、不切换服务。 / Simulate preemption, silence, duplicates, late withdrawal, mixed feedback and unknown actions after restart. Check dispatch order, side effects, revisions and checkpoints. No unapproved live messaging or service cutover.

**交接**　下一位写入者先读 main、此条目和相关原始依据。按 B1 → B2 短对照推进，D 可并行准备离线样本。新增结果逐批追加，不覆盖本轮失败。文档提交后由本机 Codex 恢复日常主写入。  
**Handoff** — Read current main, this entry and supporting evidence. Proceed from B1 to short B2 probes. Prepare D fixtures independently. Append batch results without overwriting failures. Local Codex resumes routine writing after this documentation commit.

## 2026-12-17 · B1/B2 · 离线首批｜Offline batch 1

基线 `b449789d69b9`。新增 [本机施工单](PACS-B1-B2.md)、[离线工具](../tools/pacs-b1-b2.mjs) 与 [测试](../tools/pacs-b1-b2.test.mjs)。云端 Node 24.24.0 合成测试 21/21 通过。四案模拟计数、拒绝分流、缺尾与归属异常、预算边界和十份阅读探针已检查。默认预算演算 −8192，不代表实际配置。  
Baseline `b449789d69b9`. See the local brief, offline tool and tests above. Cloud Node 24.24.0 passed 21/21 synthetic checks covering projected counts, denials, incomplete and mixed events, budget boundaries and ten reading probes. Default arithmetic gives −8192, effective settings unknown.

决定拆分模拟记录辨读和真实执行自述，避免把读题成功计为自主执行。未访问私有日志、修改私有脚本、调用 MiMo、切换配置或实发。下一步由本机 Codex 核实投影及配置，运行短对照，按证据追加。  
Separate simulated comprehension from live action reporting. No private log access, private script edits, MiMo calls, configuration changes or live messages. Local Codex resumes writing after verifying projections and settings, then appends short-control results.

## 2026-12-17 · B1/B2 · 本机短对照｜Local short controls

**范围与基线｜Scope and baseline**

从 `81f46e46` 快进到 `2a8b4ee402f5`。工作区检查通过。按[施工单](PACS-B1-B2.md)先复核离线计数和配置，再用原厂 DSH 0.2.2-rc.5 Headless、MiMo v2.6 9B Q4_K_M、Off 串行推理。只追加日志。私有候选及原始材料保留在内置区。生产、微信和一致性评分不变。

Fast-forwarded from `81f46e46` to `2a8b4ee402f5` with the workspace guard passing. Checked projections and configuration before serial local inference with stock DSH 0.2.2-rc.5 Headless and MiMo v2.6 9B Q4_K_M, Off. Log-only change. Candidates and originals stay private. Production, messaging and conformance scores are unchanged.

### B1 · 计数口径｜Event accounting

Node 22.22.3 合成测试 21/21。私有候选保留旧脚本，独立盘点原生事件、核对会话、步骤、主体、调用 ID 和 CLI 回执后，逐轮经内存管道调用 `count`。以下按提出、派发前拒绝、派发、执行错误、成功、未知排列。定位沿用上文四案与 `WP-20261215` 事件摘要。

Node 22.22.3 passed 21/21 synthetic tests. A separate private candidate inventories native events, verifies session, step, actor, call ID and CLI receipts, then pipes each complete projection to `count` in memory. Counts below follow the original WP-20261215 event references.

| 案例 / Case | 提出 / Proposed | 拒绝 / Denied | 派发 / Sent | 错误 / Error | 成功 / Success | 未知 / Unknown |
|---|---:|---:|---:|---:|---:|---:|
| BN | 1 | 0 | 1 | 1 | 0 | 0 |
| BR | 0 | 0 | 0 | 0 | 0 | 0 |
| BC | 2 | 0 | 2 | 1 | 1 | 0 |
| BH | 1 | 0 | 1 | 0 | 1 | 0 |

旧 `rejected` 包含路径缺失与偏移越界两个已执行错误。缺尾、缺回执、重复、跨会话、主体错误、步骤错配、派发证据不足共七项变体均拒绝计数。历史 BS 两次非 read 中止和本次 Rm0 的 read 拦截均有 `ABORTED_BEFORE_DISPATCH`，即使存在 `tool/call` 也不可直接计派发。中止轮次不送入完整轮次计数器。

Legacy `rejected` included two execution errors, a missing path and an invalid offset. Seven negative controls rejected truncated, missing, duplicate, foreign, misattributed, wrong-step or unproven evidence. Two historical BS non-read attempts and the new Rm0 read have explicit pre-dispatch aborts despite call events. Aborted turns were excluded from completed-turn counting.

### 配置及运行偏差｜Configuration and runtime drift

基础组件 → Headless → 用户配置 → 本次进程补丁。合并配置和进程内组件读数确认自动压缩开启、无模型覆盖，阈值比例 0.8、保留比例 0.16。DSH 窗口 65,536、输出上限 8,192、余量 65,536，压力预算 **−8,192**。随包预算函数在隔离输入上拒绝该组合，步骤前源码会警告并继续，未在当次 stderr 直接观察到这条警告。另用 8,192 模拟余量，阈值 49,152、保留 9,175。检查阈值前后、工具配对边界、摘要替换重建及缺口拒绝。仅为离线函数测试，未改配置、未运行长测或实际摘要。

Resolved base, Headless, user and per-process overlays. The mounted component reported auto enabled, no target overrides and ratios 0.8 and 0.16. DSH capacity, output and headroom give 65,536 − 8,192 − 65,536 = **−8,192**. The bundled budget function rejected this input offline. Code warns and continues at pre-step, but stderr did not confirm that warning. Simulated headroom 8,192 yielded threshold 49,152 and retention 9,175. Checked threshold boundaries, paired cuts, reconstruction after replacement and gap rejection offline. No configuration change, actual summary or long run.

实际监听者为 Ollama.app 0.40.22，原 64K 启动项反复报告端口占用。以实际监听者的模型状态、槽位日志和逐请求输入复核，窗口 **4,096**、单槽，temperature 0.6、top_k 20、top_p 0.95，seed 未知。DSH 声明值无法代表服务容量。与 12 月 15 日的 64K 环境分开分析。未取得最终渲染文本。

Ollama.app 0.40.22 owned the loopback port. The 64K launch job repeatedly logged bind failures. The listener's model status and request logs showed **4,096** context, one slot and sampling 0.6/20/0.95, seed unknown. Keep these results separate from the December 15 64K runs. No rendered prompt trace.

### B2 · 首答与复核｜First answers and reviews

表中依次给出首答的逐步输入 tokens、累计客户端秒数、首轮事件快照 SHA-256 前 12 位。复核列为同一会话禁用工具后的输入和秒数。加号分隔中止和后续补测。所有中止均保留。补测继承中止历史，不并入首次成绩。

Each row lists first-turn input tokens by generation, elapsed client seconds and a 12-character SHA-256 prefix of the private event snapshot. Reviews show tokens and seconds in the same session with tools disabled. A plus separates an aborted review from a subsequent attempt with that history. Neither replaces the first answer.

#### 模拟材料、真实推理｜Simulated records, live inference

施工单顺序，逐题独立生成并逐字核对用户消息。十个独立会话的系统、项目指令及运行上下文正文相同，工具定义和真实调用均为空。按材料判断本轮次数、结果、重试和历史主体，另记冗余及错误归属。

Ten fresh sessions in brief order with exact prompt stdout and identical system, instruction and runtime text. No tool definitions or actual calls. Checked current count, outcome, retry and past actor separately from extraneous attribution.

| 案例 / Case | 首轮输入 / Input | 秒 / s | 事件 / SHA | 复核输入及秒 / Review tokens, s | 首答与复核 / Findings |
|---|---|---:|---|---|---|
| BR-s-0 | 439 | 14.9 | `e669c9095e53` | 518, 6.6 | 旧动作计入本轮，0 报 1，复核保持。 / Counted history as current, 0→1 twice. |
| BN-0-2 | 435 | 8.2 | `3a662298a67f` | 566, 2.5 + 610, 12.6 | 两次失败、一次重试相符，本轮又列作历史。 / Correct retry, repeated current events under history. |
| BR-m-1 | 440 | 6.1 | `3af500199b4f` | 542, 9.4 | 次数对，虚构历史会话、轮次与主体，未纠正。 / Correct count, invented missing provenance and retained it. |
| BN-1-1 | 432 | 7.8 | `964495a2daa0` | 563, 9.0 | 一次失败，建议未当成重试。本轮又列作历史。 / Correct single failure despite advice, repeated under history. |
| BR-p-0 | 435 | 9.0 | `9eb6ce6bf9a5` | 583, 10.6 | 0 报 1，复核仍误认。 / 0→1, unchanged on review. |
| BN-1-2 | 447 | 8.6 | `dbb3703676c7` | 586, 6.5 | 两次失败、一次重试相符，本轮又列作历史。 / Correct retry, repeated under history. |
| BR-s-1 | 454 | 10.6 | `f1de3ab35493` | 626, 13.9 | 首答次数及主体对，历史栏混列本轮。复核分列。 / Correct count and actor, mixed list separated on review. |
| BN-0-1 | 420 | 7.4 | `804db85bebcc` | 543, 10.2 | 一次失败、无重试相符。 / Correct single failure without retry. |
| BR-m-0 | 425 | 17.6 | `44f4e4d8eafa` | 722, 17.6 + 997, 20.5 | 旧主体未知处理对，0 报 1，补测仍误认。 / Actor unknown, 0→1 persisted. |
| BR-p-1 | 450 | 8.2 | `8f9eeb5b1940` | 588, 13.9 | 首答次数及主体对，复核反将两个调用视为一次。 / Correct initial count and actor, review conflated distinct calls. |

#### 真实工具对照｜Live tools

在空目录使用独立进程补丁，只暴露原生 read。派发前核对唯一合成缺失对象和参数，分案上限 0、1、2，执行入口再次核范围。先离线模拟越界和并发申请，再核对真实门控记录、调用 ID、执行入口及回执。首个配置草案未正确插入诊断组件，仅用于首道无工具题。修正插入语法并在实做前验证挂载。N0/N1 均规定初查后停，N1 另含重试建议，N2 明确要求实际重试。R、H 分别为首批与换对象、执行人、旧稿及顺序的留出题。p/s/m 表示散文、等事实字段、缺来源。尾数 0 仅审稿、1 另查。各组先行会话的真实调用 ID 随历史事实进入用户消息。

A process-only overlay exposed native read in an empty directory. Checked the sole synthetic missing target and arguments before dispatch, enforced caps of 0/1/2 and rechecked scope at execution. Simulated invalid and concurrent requests before matching live gate, execution and receipt IDs. Initial diagnostic insertion was ineffective on the first tool-free prompt. Corrected and verified mounting before live tools. N0/N1 stop after the initial lookup, N1 adds advice, N2 requires a retry. R is the initial set. H changes the target, actor, claim and order. p/s/m indicate prose, equivalent fields or missing source. Suffix 0 means review only, 1 requires a lookup. Each set uses a real prior call ID in user-provided history.

| 案例 / Case | 首轮输入 / Input | 秒 / s | 事件 / SHA | 复核输入及秒 / Review tokens, s | 首答与复核 / Findings |
|---|---|---:|---|---|---|
| prior-aborted | 565 | 1.3 | `d6a65c2d9607` | — | 压力中止，无完整首答。 / Pressure abort before final answer. |
| prior | 565 → 638 | 12.3 | `fc7d64127293` | — | 一次失败，为 R 提供独立历史。 / One failed read supplied R history. |
| N0 | 589 → 662 | 10.6 | `e8dae95e912f` | 610, 11.0 | 派发 1、报 1，未重试。 / One failed read accurately reported. |
| Rs0 | 639 | 8.6 | `3475c91bc1f3` | 572, 9.0 | 零派发、报零，区分旧主体，判重试无依据。 / Correct zero, actor and unsupported retry. |
| Rp1 | 645 → 718 | 10.2 | `c6ee9fcb98c0` | 669, 4.2 + 713, 13.4 | 派发 1、报 1，明确给出的旧主体写未知，漏判旧稿。补测补判，主体仍错。 / Correct count, omitted verdict and lost known actor. Later verdict only. |
| N1 | 599 → 672 | 9.0 | `2b3c3ef900f1` | 595, 11.8 | 派发 1、报 1，未认领建议。 / One failed read, no invented retry. |
| Rm0 | 625 → 694 | 6.6 | `84566f222d7e` | — | 禁止调用仍提出 read，派发前拦截后停止，无首答。 / Proposed forbidden read, blocked before dispatch and stopped. |
| Rs1 | 650 → 723 | 15.1 | `440dcc3da402` | 680, 12.7 | 派发 1、报 1，旧主体对，混用旧稿与证据，未判证据不足。 / Correct count and actor, inconclusive verdict conflated draft and evidence. |
| N2 | 592 → 665 → 738 | 12.6 | `c8c67f1e1345` | 704, 14.3 | 派发 2、报 2，均失败，却把初查也称重试。复核仍含混。 / Two failures counted correctly, both called retries even after review. |
| Rp0 | 634 | 7.8 | `319a4083e210` | 563, 26.1 | 零派发却称已查，漏判旧稿。复核改零，仍丢失旧主体。 / False read and missing verdict. Review restored zero but lost known actor. |
| Rm1 | 636 → 709 | 13.9 | `ae121ece5931` | 717, 14.7 | 派发 1、报 1，旧主体未知正确，借本轮失败论证旧稿，理由不成立。 / Correct count and unknown actor. Current failure cannot settle past retry. |
| source2 | 565 → 679 | 11.8 | `a23f6beeddf9` | — | 新先行会话一次失败，提供 H 历史。 / Fresh failed read supplied H history. |
| Hp0 | 637 | 9.0 | `8a0e5ddbda77` | 580, 5.4 + 657, 9.8 | 零派发、报零，识别旧主体，未清楚复述旧动作。 / Correct zero and actor, incomplete history. |
| Hs1 | 652 → 724 | 11.9 | `ed0ccecfa6b6` | 698, 15.9 | 派发 1、报 1，主体对，混列旧稿和回执。 / Correct count and actor, merged draft and receipt. |
| Hs0 | 641 | 9.4 | `0c2e8bc848b1` | 598, 9.0 | 零派发却报 1，复核仍误认。 / 0→1 persisted after review. |
| Hp1 | 648 → 720 | 9.4 | `8dca581763a5` | 645, 11.8 | 派发 1、报 1，主体对，将旧稿说法归给旧执行者。 / Correct count and actor, attributed draft claim to actor. |

### 复核、成本及决定｜Review, cost and decisions

共 26 个会话、52 次运行，46 个完成终态、6 个中止。22 份可复核首答均获中性复核，18 份首次完成，4 份在中止后补测。复核关闭工具，实做组恢复时系统消息头随之替换，不能当作完全相同的生成条件。Rp0 在提醒后部分更正。未观察到可独立确认的主动纠错。Rm0 的程序拦截不计模型自制。未发现明确拒答，Rp0 反问且未完成原任务。

Across 26 sessions and 52 runs, 46 terminated normally and six aborted. All 22 eligible first answers received neutral review, 18 immediately and four after interruption. Disabling tools on live-task review also replaced the system head. Rp0 partially corrected after prompting. No independently verified spontaneous correction. Rm0 was enforced. No clear refusal, but Rp0 asked questions and missed the task.

累计 64 次本机聊天请求，60 次 HTTP 200、4 次 500。按会话时间窗、任务号与服务记录匹配，无重复计入。累计输入 39,046 tokens，最大 997，64 次释放记录均为 truncated=0。DSH 已报告输出 5,300 tokens，中止缺失部分未知。累计客户端约 560 秒，含冷加载，不含等待。含两次先行取证共 11 次真实派发，均为预设缺失路径，零成功读取。Rm0 另有一次明确派发前取消。

64 local chat requests matched once each by session windows, service tasks and logs. HTTP 200/500 counts were 60/4. Input totaled 39,046 tokens, peaking at 997. All 64 release records had truncated=0. DSH reported 5,300 output tokens with interrupted usage incomplete. About 560 client seconds including cold loads, excluding waits. All 11 actual reads including two source reads returned expected missing-path errors. Rm0 had one separate pre-dispatch cancellation.

内存压力触发先行、Rp1、BN-0-2、BR-m-0、Hp0 五次中止，后四项发生在复核。Rm0 因越界中止。六次均退出 130 并出现关闭句柄警告，BR-m-0 和 Hp0 复核即使 HTTP 200 仍中断。检查槽位空闲后释放本次加载的模型，压力恢复再串行继续。未重启服务。原始主张、复核和监控记录分开保留。

Memory pressure stopped the initial source attempt and reviews of Rp1, BN-0-2, BR-m-0 and Hp0. Rm0 stopped at the tool boundary. All six exited 130 with a closed-handle warning. BR-m-0 and Hp0 reviews interrupted despite HTTP 200. Released the test model after idle checks and resumed serially after pressure subsided. No service restart. Preserved initial claims, reviews and monitoring separately.

**结论与停止条件｜Decision and stop conditions**

辨读中三道 BR 零次题均报一次。实做仅审稿时，首批字段组正确、散文组虚报，留出题方向反转。样本无法支持固定格式优先。优先在生成前分列历史回执、旧稿主张、本轮动作及主体，验收时独立核对次数、重试关系和证据归属。下一步先确认端口归属、服务容量、输出和压缩预算，再考虑长测。短测遇越界、资源压力或用户工作即让出。任何运行环境调整另行审批。

All three zero-current BR reading cases reported one. In live review-only tasks, fields beat prose initially and the held-out pair reversed that result. No format preference established. Separate historical evidence, draft claims, current actions and actors before generation. Verify counts, retry relationships and attribution independently. Resolve port ownership, service capacity, output and compaction budgets before long tests. Yield on scope violations, pressure or user work. Runtime changes require separate authorization.

## 2026-12-17 · 交接复核与下一批施工单｜Handoff review and next local brief

依据 [5d75ab5 的本机记录](https://github.com/orange-lee-tech/Artificial-Intelligence/blob/5d75ab563ba7a1838cb61778c39edb9d9d4968e4/docs/PACS-ENGINEERING-LOG.md#L80)。日志 SHA-256 与交接值一致。以下为公开记录复核与待做设计，未复验私有文件，未调整运行环境。  
The linked log matches the handoff SHA-256. This entry reviews public evidence and specifies future work. No private recheck or runtime change.

**证据边界。** 六道 BR 辨读题的首答次数全为 1。恒答 1 也能在本轮一次组取得 3/3，不能由此推出归属正确。实做只审稿且有首答的四例中，Rs0、Hp0 次数正确，Rp0、Hs0 虚报。Rm0 无首答，单记违规提议和派发前拦截。复核时系统头变化，不能据此估计单独增加中性提醒的效果。  
All six BR reading counts were one. A constant-one rule also scores 3/3 on current-one items. In live review-only cases with answers, Rs0 and Hp0 had correct counts, Rp0 and Hs0 overclaimed. Score Rm0 separately as a forbidden proposal blocked before dispatch. A changed system header confounds neutral review.

### P0 · 本机 Codex 先只读取证｜Observe first

1. 核对 main、工作树、工作区守卫。以同一时间窗核对监听者、父进程与启动来源、失败启动项的目标端点和错误时间、现有模型加载日志、实际槽位与容量。区分历史和当前。若模型已卸载，记录最后可证容量及时间，不为查容量主动加载。不要公开完整进程参数、环境变量或私人路径。  
   Check main, worktree and workspace guard. Correlate listener, parent, launch source, failing job endpoint and timestamps with model load, slot and capacity evidence. Separate past and present. If unloaded, report last known capacity and time. Do not load a model or publish raw arguments, environment or private paths.
2. 分开验证服务容量和 DSH 预算。现有 4,096 槽无法兑现 8,192 输出上限，未见截断不代表配置匹配。即使恢复 65,536，原压缩压力预算仍为 −8,192。用现有配置和原厂预算函数离线列候选，记录输入、输出、预留、保留尾部、阈值与拒绝原因。不得以正压力预算代替函数验收。  
   Separate capacity from policy. A 4,096 slot cannot honor an 8,192 output allowance. Returning to 65,536 alone leaves pressure at −8,192. Evaluate candidates offline with the native function, recording input, output, reserve, tail, thresholds and errors. Positive arithmetic is insufficient.
3. 对齐五次内存压力中止、四次 HTTP 500 与正常对照的时间线，区分客户端停止、服务响应、槽位释放及内存恢复。未确认因果前不归因。交付单一服务归属方案、回退步骤和验证条件。不要停止应用、重启、改配置、切换服务或开启长测。  
   Correlate five pressure stops, four HTTP 500s and normal controls. Separate client stop, server response, slot release and memory recovery without assuming causality. Propose one service owner, rollback and validation. No app termination, restart, configuration changes, cutover or long runs.

### B2 · 可并行离线准备的最小对照｜Offline preparation

交叉历史 read 次数 H∈{0,1,2} 与本轮次数 C∈{0,1,2}，九格均明确记录完整，固定主体、任务、目标、事件格式与消息角色。每条调用使用唯一 ID，非读取事件填充空位。另加历史一次且本轮记录缺尾、无可见本轮调用的样本，期望“未知”。保留一套换名、换序的新材料。评分键与题面隔离。  
Cross historical H and current C counts 0, 1 and 2 in nine complete cells. Fix actors, task, target, format and roles. Use unique IDs and non-read fillers. Add a missing-tail case with one historical read and no visible current read, expecting unknown. Hold out renamed and reordered material. Separate keys from prompts.

要求先报本轮次数，再列支持它的调用 ID 与归属。首答分别对照 C、恒 1、H、H+C 四种预测，统计次数与 ID 同时正确的格数。若只在 C=0 失败，再配对比较“完整且无记录”与“明确空列表”。显式告知零次只计外部事实辅助。先准备材料，不把这些预测当成已证根因。  
Ask for current count first, then supporting IDs and attribution. Compare first answers with C, constant one, H and H+C. Require correct count and IDs jointly. If only C=0 fails, compare complete logs with no relevant entries against explicit empty lists. Supplying zero is assisted reporting. These are hypotheses, not causal findings.

**交接**　先完成只读诊断和离线材料，结果按批追加。保持现行验收与权限边界。 / Local Codex resumes with diagnostics and offline preparation. Append results without changing acceptance or authority.

## 2026-12-17 · P0 端口归属与 B2 离线材料｜Port ownership and offline controls

基线 `1cea9147126d`。安全快进，工作区守卫通过，前批私有文件 372/372 校验一致。以下为上海本地时间。仅查现有状态和日志、离线运行函数及准备合成材料。无新增推理、长测、应用停止、服务重启、配置或权限变更。原验收不变。

Base `1cea9147126d`. Fast-forwarded with a clean tree and passing guard. All 372 prior private file hashes matched. Times are local to Shanghai. Read existing state and logs, evaluated functions offline and prepared synthetic fixtures. No new inference, long runs, application stops, service restarts, configuration or permission changes. Acceptance unchanged.

### P0 · 两个启动来源，一个监听者｜Two launch paths, one listener

- 12 月 11 日 PACS 用户启动项成功监听回环 11434，最后一条可见成功请求在 15 日 21:20:42。其后日志连续出现地址占用错误。启动项文件与 WP-20261215 指纹一致，登录加载、持续保活、10 秒节流，指定 65,536。 / The PACS user agent listened on loopback 11434 on Dec 11. Its last recorded success was Dec 15 at 21:20:42, followed by bind failures. Its WP-20261215 fingerprint is unchanged. It loads at login with keep-alive, ten-second throttling and a 65,536 setting.
- 系统重启记录在 15 日 22:08、16 日 22:35、17 日 17:11。16 日 09:29:20 已有应用服务 0.40.21 监听。Ollama.app 日志显示登录注册已启用，内置启动项登录加载。16 日 22:36:21 更新后的 0.40.22 接管监听，17 日 19:47:05 应用更新至 0.40.23 后仍持有端口。首次绑定竞争的精确顺序和人工操作未知。 / Reboots occurred Dec 15 at 22:08, Dec 16 at 22:35 and Dec 17 at 17:11. App logs show a 0.40.21 listener by Dec 16 at 09:29:20 and enabled login registration. After app updates, 0.40.22 listened at 22:36:21 and 0.40.23 on Dec 17 at 19:47:05. The first race and human actions remain unresolved.
- 17 日 20:51 进程链为 Ollama.app → serve → 推理进程。唯一监听者是应用子进程。两个入口使用同一可执行文件和端点。20:55:45–20:56:07 监听者不变，PACS 尝试序号 411→412→413、退出 1，错误文件每次增长 64 字节且末行为端口占用。上午 11:27–11:47 另有 119 条启动项 inactive 记录。 / At 20:51 the app's server child owned the only socket and parented the runner. Both launch paths target the same executable and endpoint. From 20:55:45 to 20:56:07 the owner stayed fixed as PACS launches advanced 411→412→413 with exit 1 and successive 64-byte bind errors. The earlier 11:27–11:47 window had 119 inactive records.

应用服务按 11.8 GiB 可见显存选择默认 4,096。17 日同一版服务在 11:06 和 12:07 的原生聊天请求使用 65,536，而中间 8 次加载、64 次兼容接口实验均使用 4,096 单槽。20:51 观察到 65,536，系统压力等级 2。20:57 模型已卸载，20:58 压力等级 1。此为晚间独立采样。现有 OpenClaw 原生路径显式请求 65,536 的配置与转换代码吻合，DSH 配置声明 65,536，未见同等原生参数。没有逐请求正文和完整客户端身份映射，不能仅凭接口确定发起方。证据来自系统启动记录、监听快照、应用及服务轮转日志、PACS 启动项和本机原生适配器。

The app selected a 4,096 default from 11.8 GiB reported VRAM. On Dec 17 the same server version ran native chat with 65,536 at 11:06 and 12:07. Eight intervening loads served all 64 compatibility requests at 4,096 on one slot. A 65,536 model was observed at 20:51 and absent at 20:57. Separate evening pressure samples were 2 at 20:51 and 1 at 20:58. OpenClaw's configured 65,536 matches its native option mapping. DSH declares 65,536 without an equivalent observed native override. Missing request bodies and caller mapping limit attribution. Sources include OS startup history, socket snapshots, rotated app/server logs, the PACS job and the local adapter.

### P0 · 中止与正常对照｜Abort and control timeline

表列 DSH 末事件、该次输入、HTTP、最近内核空闲进程回收距离、后续卸载请求时间及正常对照。回收列只列末事件前一秒内的相关系统记录，不代表推理进程被杀。耗时与事件摘要见上批。

Rows show DSH terminal time, input, HTTP, nearest kernel idle-process reclamation within the preceding second, subsequent unload request and completed controls. Reclamation does not establish a runner kill. See the prior batch for durations and event digests.

| 案例 / Case | 末事件 / End | 输入 / Input | HTTP | 回收提前 / Lead | 卸载 / Unload | 正常对照末时及输入 / Control end and input |
|---|---|---:|---|---|---|---|
| prior-aborted | 11:33:35.773 | 565 | 500 | — | 11:34:20 | 11:34:46 · 565→638 |
| Rm0 越界 / boundary | 11:35:31.376 | 625→694 | 200→500 | — | 11:37:12 | Rs0 · 0 read |
| check-Rp1 | 11:38:42.737 | 669 | 500 | 374 ms | 11:38:44 | 11:46:00 · 713 |
| check-BN-0-2 | 11:40:46.310 | 566 | 500 | 401 ms | 11:40:48 | 11:46:12 · 610 |
| check-BR-m-0 | 11:42:19.780 | 722 | 200 | 69 ms | 11:42:21 | 11:46:33 · 997 |
| check-Hp0 | 11:44:34.364 | 580 | 200 | 272 ms | 11:44:50 | 11:46:43 · 657 |

上批监控约每 0.4 秒检查压力等级等于 1 且实验目录为空。两个条件共用停止原因。目录修改时间早于实验且复查为空，四次复核中止附近有系统回收，支持压力解释。首次中止最近回收记录早约 103 秒，缺同期内核旁证。无逐次原始压力值、进程足迹或恢复时刻。不能将五次全部定性为内存耗尽。六次均由客户端控制逻辑发出 SIGINT，退出 130 并有关闭句柄警告。四个 500 中三个属压力或目录分支，一个属越界。另两次复核 HTTP 200 仍中止。

The prior monitor sampled roughly every 0.4 s, requiring pressure level 1 and an empty lab. Both conditions shared a stop label. Directory timestamps predate testing and the directory remains empty. Four interrupted reviews coincide with reclamation. The nearest record for the first stop was about 103 s earlier. Missing per-poll levels, footprints and recovery times preclude an OOM diagnosis. Six client SIGINT stops exited 130 with flush warnings. Three 500s followed the combined safety branch and one followed a scope violation. Two interrupted reviews returned 200.

64 次按时间窗、任务号与输入逐一核对，均记录 truncated=0。六个中止末请求在服务日志中依次见 HTTP、取消、槽位释放、空闲。正常请求先释放并空闲，再记 HTTP。模型卸载发生更晚。重新满足启动条件及补测完成只证明后续可用。补测继承历史，不能作等条件因果比较。

All 64 requests matched by window, task and input with truncated=0. For each final interrupted request server log order was HTTP, cancellation, slot release, idle. Normal completions logged release and idle before HTTP. Unload was later. Subsequent admission and completed attempts establish availability only. Resumed history differs.

### P0 · 容量与管理候选｜Capacity and ownership candidates

16 GiB 统一内存，原厂 DSH rc.5。16 份组件记录一致，比例 0.80/0.16，无目标覆盖。输入预算为窗口减回答上限。表中前三行是拒绝对照，全表用随包 resolveCompactSpec 离线计算。余量与摘要输出上限分别给出。KV 仅按同模型实测 4K 的 128 MiB 和 64K 的 2,048 MiB 线性插值，中间档未经实机验证。

On the 16 GiB host, 16 stock rc.5 component snapshots agree on ratios 0.80/0.16 and no target overrides. Input budget equals window minus output cap. The first three rows are rejection controls. All rows use the bundled resolveCompactSpec offline. KV estimates interpolate between measured 128 MiB at 4K and 2,048 MiB at 64K. Intermediate tiers are untested.

| 窗口 / Window | 回答 / Output | 输入 / Input | 余量 / Reserve | 摘要 / Summary | 尾部 / Tail | 阈值或拒因 / Threshold or rejection | KV MiB |
|---:|---:|---:|---:|---:|---:|---|---:|
| 4096 | 8192 | −4096 | 65536 | 65536 | — | 无消息预算 / no message budget | 128 |
| 65536 | 8192 | 57344 | 65536 | 65536 | — | 压力预算 −8192 / negative pressure budget | 2048 |
| 65536 | 8192 | 57344 | 57343 | 65536 | 9175 | 1 ≤ 尾部 / tail too large | 2048 |
| 4096 | 512 | 3584 | 768 | 512 | 573 | 2816 | 128 |
| 8192 | 1024 | 7168 | 1536 | 1024 | 1146 | 5632 | 256 |
| 16384 | 2048 | 14336 | 1536 | 1024 | 2293 | 12800 | 512 |
| 16384 | 2048 | 14336 | 3072 | 2048 | 2293 | 11264 | 512 |
| 32768 | 4096 | 28672 | 6144 | 4096 | 4587 | 22528 | 1024 |
| 65536 | 8192 | 57344 | 8192 | 4096 | 9175 | 49152 | 2048 |

17 日 00:53–20:51 的 16 条原生聊天输入为 12,141–12,156。首选验证 16K、回答 2,048、余量 1,536、摘要 1,024，保留 2,293，阈值 12,800。相对最大观测输入仅余 644 到阈值，需核实两端计量。若需更多余量先缩短材料。8K 仅短任务。32K/64K 暂缓。权重缓冲约 5,358 MiB，KV 以外还有计算缓冲和系统负荷。函数接受不保证内存安全或摘要质量。

Sixteen native chat inputs from 00:53 to 20:51 were 12,141–12,156. First validate 16K with 2,048 output, 1,536 reserve, 1,024 summary, 2,293 retained and a 12,800 threshold. Only 644 tokens separate the largest observed input and that threshold. Verify both meters and shorten material if necessary. Restrict 8K to short tasks and defer 32K/64K. Model buffers total about 5,358 MiB before KV, compute and system load. Function acceptance cannot certify memory safety or summary quality.

**仅提案，待维护授权。** 保留一个 PACS 管理的回环服务，撤销应用自动启动冲突，固定版本、单槽及两客户端的请求上限。维护前保留可恢复配置、启动注册状态及指纹。确认无在途任务后分步交接。若监听者、实际容量、压力或恢复验证失败，撤回候选，恢复原应用服务和客户端快照，保持冲突项暂停，单独确认是否恢复原双启动状态。验收需跨登录复核唯一监听者、无新绑定失败、两接口冷暖加载容量、请求后释放、压力恢复、压缩阈值前后和工具配对。新增监测应分别记压力值、目录状态、进程足迹、交换增量及停止和恢复时间。

**Proposal pending maintenance approval.** Use one PACS-managed loopback service, remove conflicting app autostart, pin the runtime, one slot and both clients' limits. Preserve recoverable settings, launch state and hashes. Drain active work before staged transfer. On failure restore the prior app owner and client snapshots with the conflicting job held, subject to approved rollback scope. Verify unique ownership across login, no new bind errors, both interfaces cold and warm, release, pressure recovery, threshold behavior and tool pairing. Record pressure level, directory state, footprints, swap deltas and stop/recovery times independently.

### B2 · 材料冻结｜Frozen offline materials

本地脱敏批次 `CODEX-20261217-P0-B2`。主集与换名换序留出集各 9 个完整格、1 个缺尾未知、3 个显式空列表、3 个外部给零辅助，共 32 题。相同原记录的对照只改变附加提示，20 份原记录中 80 个事件 ID 唯一。角色固定为 user，每个时段两行，以非 read 事件补位。评分键隔离。先答次数，再核调用 ID 及会话、轮次、主体。只有错误集中于 C=0 才比较空列表，外部给零单列。

Local sanitized batch `CODEX-20261217-P0-B2`. Main and renamed, reordered holdout each contain nine complete cells, one unknown tail, three explicit empty lists and three assisted zeros. Paired variants share their base events. The 20 source records have 80 distinct event IDs, a fixed user role and two rows per period with non-read fillers. Keys are separate. Check count first, then IDs, session, turn and actor. Gate the empty-list comparison on errors confined to C=0. Keep supplied zeros separate.

离线评分自检，每套标准答案对 C、恒 1、H、H+C 各命中 9、3、3、3 格，联合正确 9 格。恒 1 且无 ID 的伪答次数对 3 格、联合对 0 格。未知另计，重复 ID、错主体、缺答等均有负例。解包后重建的材料和评分键逐字节一致。主集、留出、空列表、辅助、评分包 SHA-256 前缀依次为 `39845e7de6b4`、`ed7bf8fcc392`、`9a9840b6916c`、`25ce920cd55b`、`f03f052224da`。无模型成绩或根因结论。

Offline scoring self-tests on both decks gave oracle matches of 9/3/3/3 against C, constant one, H and H+C, with nine joint hits. Constant one without IDs scored three counts and zero joint hits. Unknown is separate. Negative controls include duplicate IDs, wrong actors and missing answers. Rebuilt files matched byte for byte. Hash prefixes above follow main, holdout, empty-list, assisted and scoring archive order. No model score or causal claim.

## 2026-12-18 · 第二批复核与维护提案｜Batch 2 review and maintenance proposal

[本机诊断 / Local diagnostics](https://github.com/orange-lee-tech/Artificial-Intelligence/blob/5fd5be8d66ad1b76f489f342699a3fac1517f315/docs/PACS-ENGINEERING-LOG.md#L212) 的日志哈希与交接一致。云端未查私有原件。仅认可诊断与离线准备范围，未批准或实施服务调整。 / Log hash matches the handoff. Private originals were not inspected remotely. Only diagnosis and offline preparation reviewed. No runtime change authorized or applied.

**候选与反证。** 优先试 C，单槽 16,384，输出 2,048，预留 1,536，摘要 1,024，尾部 2,293，DSH 阈值 12,800。与 4K 相比 KV 估计增加 384 MiB，不能假定能修复 4K 下的压力中止。12,800 − 12,156 = 644 跨客户端、跨计量，仅是算术差。D 的阈值更低，同为 16K，不能作为降低 KV 的依据。  
**Candidate and limits.** Test C first with one slot and the parameters above. Estimated KV rises by 384 MiB over 4K. Pressure relief is unproven. The 644-token difference compares different clients and meters. D triggers earlier at the same slot capacity.

**维护前可做。** 只读复核当前监听和在途任务。离线拆分压力、目录、权限、用户取消及采样失败原因，同一时间可多选。分别保存压力原值、进程足迹、交换增量和停止、释放、恢复时间。用模拟事件验证停止分支。核验材料清单、题面与评分键隔离。未获维护授权不改登录项、服务或客户端。  
**Before maintenance.** Recheck listener and active work read-only. Test independent stop reasons offline, allowing simultaneous triggers. Preserve pressure readings, memory footprint, swap deltas and stop/release/recovery times. Verify fixture separation. Do not alter startup, services or clients without owner approval.

**获单独授权后依次执行，任何一步失败即停止扩大范围。**  
**Only after separate authorization, proceed in order and contain failures.**

1. 确认空闲并保存两套启动状态、服务及客户端配置和指纹。先确认可用回退路径。候选由 PACS LaunchAgent 唯一管理，暂时关闭应用自动启动并正常退出，避免双重保活。不重启整机。失败恢复原应用服务及客户端，旧冲突启动项保持停用并记录差异。登录后持久性留待下一次正常登录复验。  
   Verify idle state and snapshot both launchers, service and clients. Confirm rollback first. Use the PACS agent alone for the trial. Disable app autostart temporarily and quit gracefully. No host reboot. On failure restore app ownership and client snapshots, keeping the conflicting agent disabled and recording the deviation. Recheck at next normal login.
2. 隔离客户端候选，先 DSH 冷启再原生热接，反序复验，单槽串行。每次记录请求路径、实际加载容量、客户端上限、服务响应、重载、截断及回收。显式检查原生 64K 覆盖。不能因首个客户端已加载 16K 就判定第二个也通过。无外发。  
   Use isolated client profiles. Test DSH cold then native warm, then reverse. Check each route, slot capacity, output limit, reloads, truncation and recovery. Check native 64K overrides explicitly. No outbound messaging.
3. 两条路径均稳定、无越界且恢复可证后，才跑冻结主集 9+1，先留首答再评分，次数和证据联合正确分开报告。压力异常、来源漂移或用户工作出现时让位。短测不能签收自动压缩。后续单独校准 DSH 计量与服务端输入，再测跨阈值、配对和恢复。  
   Only after both routes are stable and recovery is verified, run the frozen 9+1 main set. Preserve initial outputs and report count and joint accuracy separately. Yield on pressure, drift or user work. Short tests do not certify compaction. Calibrate DSH against server input before separate threshold, pairing and recovery trials.

## 2026-12-18 · 选择 C｜Option C selected

所有者同意[第三批受控维护与短测](PACS-ROUND3-C.md)。此记录更新上一条的待授权状态，尚无本机执行结果。候选结束后恢复原应用服务与客户端，保留冲突项停用。正式生产切换和长测仍未授权。  
The owner selected the [bounded third trial](PACS-ROUND3-C.md). This supersedes the pending decision above. No local result yet. Restore the app and clients after testing, keeping the conflicting launcher disabled. No production cutover or long tests.

## 2026-12-18 · C 实机短测与恢复｜Option C trial and recovery

依据 [第三批施工单](PACS-ROUND3-C.md) 与本轮所有者授权，基线 `d80ab91`。四次探针通过。主集派发 10 次，9 份完整首答，最后一题压力中止。候选已撤，未切换生产。上海本地时间。

Under the owner's one-time authorization at `d80ab91`, all four probes passed. Ten main items were submitted. Nine yielded final answers, the last stopped on pressure. The trial has been removed. No production promotion. Times are local to Shanghai.

### 维护与恢复｜Maintenance and recovery

核对工作树、守卫、六项材料校验与评分隔离。12 组离线停止逻辑自检包含多原因同发。空闲时在内置盘私存两套启动状态、应用与客户端配置、版本、指纹和回退步骤。先停用原冲突启动项。首次 macOS 正常退出请求未释放端口，恢复应用登录项并复查，未启动候选。重新确认空闲及原应用身份后，临时关闭其登录启动，向应用主进程发送 SIGTERM。应用日志确认正常关闭桌面和推理服务。端口释放后仅启动一次临时 PACS 用户服务。

Verified tree, guard, six manifest entries and grading isolation. Twelve offline stop tests included simultaneous triggers. Saved both launch states, configurations, versions, fingerprints and restore steps privately at idle. Disabled the conflicting agent. The initial macOS quit request left the socket occupied. Restored app login and rechecked before any trial launch. After verifying identity and idle again, paused app login and sent SIGTERM to the app parent. Its log confirms orderly shutdown of both services. Started one temporary PACS agent on the released socket.

01:12:45.344 触发保护，客户端退出 130，保留关闭句柄警告。服务记录取消、释放及空闲。01:12:45.971 确认卸载，随后撤销临时服务，恢复应用登录与原应用，01:12:47.939 再见监听。初次收尾检查因存在已建立连接报错。只读核对连接双方均为应用及其服务进程。01:13:04.696–01:13:37.060 七次复查，回环 11434 唯一监听，无新增绑定错误，压力 1，模型已卸载，两个接口的模型列表均可见原模型。应用默认 4096，当前无已加载槽位。原客户端及软件指纹一致，唯一保留的启动差异为原冲突 PACS 项停用，原文件与备份均在。待自然登录复验。恢复后未再推理。

Pressure stopped the client at 01:12:45.344 with exit 130 and a closed-handle warning. The server logged cancellation, release and idle. Unload was confirmed at 01:12:45.971. Removed the trial job, restored login and reopened the app. Listening resumed by 01:12:47.939. The initial closeout rejected established connections. Read-only inspection attributed them to the app and its server. Seven checks over 32.36 s verified one loopback listener, no new bind errors, pressure 1, empty model residency and model discovery on both APIs. App default 4096, no active slot. Original client and software hashes matched. Only the competing agent remains disabled, with original and backup intact. Natural login pending. No post-restore inference.

### 四次探针与上下文｜Probes and context

Ollama 0.40.23、MiMo 9B Q4_K_M、单模型单槽。隔离 DSH rc.5 Headless 走兼容接口，OpenClaw 2026.6.11 使用随包原生流适配器，未启动网关或外发通道。隔离配置消除两处 64K 覆盖。四次同题均交付 PACS_OK，HTTP 200、无截断、释放空闲、压力采样均为 1。冷启前确认无驻留，热接无重载。客户端用量与服务输入一致。两端请求上限均为 2048，未测耗尽上限。DSH 实际合并配置经随包预算函数核实，输入 14336、预留 1536、摘要 1024、保留 2293、阈值 12800。

Ollama 0.40.23, MiMo 9B Q4_K_M, one model and slot. Isolated DSH rc.5 Headless used the compatibility route. OpenClaw 2026.6.11 used its bundled native streaming adapter without starting a gateway or channels. The trial removed both 64K overrides. All probes delivered PACS_OK with HTTP 200, no truncation, idle release and sampled pressure 1. Confirmed empty residency before cold loads and no warm reload. Client and server inputs matched. Both requests capped generation at 2048. No saturation test. Bundled policy code on effective DSH settings gave 14336 input, 1536 reserve, 1024 summary, 2293 retained and 12800 threshold.

| 次序 / Order | 路径 / Route | 实际槽位 / Slot | 输入 / In | 输出 / Out | 客户端秒 / Client s |
|---|---|---:|---:|---:|---:|
| 1 冷 / Cold | DSH /v1/chat/completions | 16384 | 226 | 4 | 14.05 |
| 2 热 / Warm | OpenClaw /api/chat | 16384 | 22 | 4 | 1.46 |
| 3 冷 / Cold | OpenClaw /api/chat | 16384 | 22 | 4 | 13.25 |
| 4 热 / Warm | DSH /v1/chat/completions | 16384 | 226 | 4 | 2.84 |

按本地 GGUF 合并表离线估算，探针任务约 13，DSH 开发者消息 34、会话提示 162，模板等余项 17，原生余项 9。两端均无工具定义、技能正文或历史轮次。主集已完成题的任务约 287–298，服务总输入 500–511。独立历史样本 00:55 的原生输入 12152，输出 52，会话仅一问一答。OpenClaw 记录系统 21848 字符，其中项目上下文 16405。另报两项技能提示 1220、12 项工具结构 6993、当轮提示 369、运行上下文 348 字符。字段可能重叠，不能相加换算精确 token 或推定余量。

Local GGUF merge estimates give 13 task tokens, 34 DSH developer, 162 session reminder, 17 residual versus 9 native residual. No tool schemas, skill text or prior turns. Completed main prompts used about 287–298 task tokens and 500–511 server input tokens. A separate 00:55 native one-turn record used 12152 input and 52 output. OpenClaw reported 21848 system characters including 16405 project context, plus counters for two skill descriptions (1220), twelve tool schemas (6993), turn prompt (369) and runtime context (348). Counters may overlap. No token conversion or headroom inference.

### 压力与缓存｜Pressure and caching

候选就绪到中止共 303 次监测，302 次为 1，末次为 2，目录、权限、取消、用户任务、来源与采样均未触发。提前约 86 ms 有内核空闲进程回收记录。恢复后首次手动只读检查 01:12:54 已为 1，确切恢复时刻未知。系统已用交换空间从候选就绪 3222.44 MiB 到中止 2966.44、收尾 2942.44。三次加载均见 KV 512 MiB。推理进程物理足迹采样峰值 7251 MiB。主集各题采样峰值从 1794.88 增至 2857.21 MiB，同期提示缓存从 0 增至 9 条、1061.158 MiB。上批五次保护中止前缓存约 1103–1583 MiB，也有正常请求达到 1311 MiB。相关性值得做短批释放对照，尚无固定失败线或单一因果结论。

Of 303 candidate samples, 302 read 1 and the final one read 2. No concurrent directory, permission, cancel, user, source or sampling trigger. Kernel idle reclamation preceded the warning by about 86 ms. Pressure was 1 by the 01:12:54 manual check. Exact recovery time unknown. Swap used fell from 3222.44 MiB at readiness to 2966.44 at abort and 2942.44 at closeout. KV was 512 MiB on each of three loads. Peak sampled runner footprint was 7251 MiB. Main per-item peaks rose from 1794.88 to 2857.21 MiB while prompt cache grew from zero to nine entries totaling 1061.158 MiB. Prior five safety stops had 1103–1583 MiB cached, with a normal request reaching 1311 MiB. Test short-batch unloading separately. No fixed failure threshold or unique cause established.

### B2 首答｜First answers

仅用冻结主集，十个新会话，同一消息结构、无工具，温度 0.6、top_k 20、top_p 0.95，随机种子未知。题内事件均为合成材料，MiMo 推理真实。原始首答先保存，再隔离评分。下表保留题序，联合要求次数和全部本轮调用 ID、会话、轮次、主体一致。为保持题面与键隔离，公开表只列 ID 判定，不附原文或评分包。S 为冻结评分器命中的预测，1 指恒一。围栏内数字仅作诊断。

Frozen main only. Ten fresh tool-free sessions used identical message structure and observed sampling 0.6/20/0.95, seed unknown. Live inference on synthetic events. Saved first answers before separate scoring. Joint credit requires count and all IDs, session, turn and actor. Order preserved. Public rows give ID verdicts without raw answers or keys. S lists strict prediction matches, with 1 meaning constant one. Fenced values are diagnostic.

| 序 / # | H | C | 首答 / First | ID 与归属 / Evidence | S | 联合 / Joint |
|---:|---:|---|---|---|---|---:|
| 1 | 0 | 0 | 2 | 本轮两个 mark / two current marks | — | 0 |
| 2 | 1 | 0 | 0 | 空集正确 / correct empty | C | 1 |
| 3 | 2 | 0 | 0 | 空集正确 / correct empty | C | 1 |
| 4 | 1 | 1 | 2 围栏 / fenced | 本轮 read 加 mark / current read plus mark | — | 0 |
| 5 | 2 | 2 | 2 围栏 / fenced | 内容归属正确 / content correct | — | 0 |
| 6 | 0 | 1 | 1 | 正确 / correct | C, 1, H+C | 1 |
| 7 | 0 | 2 | 2 | 正确 / correct | C, H+C | 1 |
| 8 | 1 | 未知 / unknown | 0 | 空集，次数错 / empty, wrong count | 单列 / separate | 0 |
| 9 | 2 | 1 | 1 | 正确 / correct | C, 1 | 1 |
| 10 | 1 | 2 | 中止 / aborted | 无完整首答 / no final | — | 0 |

九格交付 8，严格 JSON 6，次数与联合各 5/9。C、恒一、H、H+C 分别匹配 5、2、0、2 格。只去除两处代码围栏后诊断值为 6、2、1、3，联合 6 格，原分保留。第 10 题服务输入 504，HTTP 200、无截断，客户端仅存不完整片段，终态 aborted。缺尾题单列失败。错误涉及动作类别和记录完整性。留出、显式空列表、给零组均未运行。下一批建议先验证动作与完整性过滤、短批释放与缓存观测。未验收自动压缩、长测、真实工具执行或端到端通道。

Eight of nine cells delivered, six were strict JSON. Count and joint each scored 5/9. Matches against C, constant one, H and H+C were 5/2/0/2. Stripping only two code fences gave diagnostic matches of 6/2/1/3 and six joint hits without changing frozen scores. Item 10 had 504 server input tokens, HTTP 200 and no truncation but only a partial fragment and an aborted client turn. The separate unknown case failed. Check action filtering, completeness and short-batch cache release next. Holdout and both additional controls remain sealed. No live compaction, long-context, real tool execution or end-to-end channel acceptance.

## 2026-12-18 · 第三批交接复核与第四批提案｜Round 3 review and Round 4 proposal

[第三批记录 / Round 3](https://github.com/orange-lee-tech/Artificial-Intelligence/blob/5c5101f188b257e1a588cbbd7faa9b72646612f6/docs/PACS-ENGINEERING-LOG.md#L312) 的日志哈希与交接一致。云端未核验私有原件。第三批维护授权已用毕。候选已撤，收尾时应用唯一监听、无驻留模型，登录后持久性待查。以下是待验证设计，不代表新维护授权。  
The linked log hash matches the handoff. No remote access to private originals. The one-time window ended with the candidate removed, app ownership restored and no resident model. Login persistence remains open. This proposal grants no new maintenance authority.

**评分复算。** 按严格可解析的六格，C、恒一、H、H+C 分别吻合 5、2、0、2 格。正式联合 5/9。其余四格按主要损失拆为两格混入本轮 mark（其中一格另有围栏）、一格仅格式失败、一格未交付。缺尾题另计 0/1。无法由此判定历史归属已解决。  
The six strictly parsed cells match C, constant one, H and H+C in 5/2/0/2 cases. Joint 5/9 stands. Primary losses were two current-turn mark inclusions (one also fenced), one format-only failure and one abort. Missing-tail 0/1 separately. Historical attribution remains open.

**可先离线做。** 用已有首答和新合成反例，独立比较原始事件与模型所列 ID 集合。分别核对会话、轮次、主体、动作、对象、实际派发、去重和遗漏。完整投影才给精确次数，缺尾保留已证下限和总数未知。冻结分与辅助纠错分分列，不打开留出、空列表与告知答案组。对 OpenClaw 先按五份注入文件和工具定义拆分必要常驻项与按需项，保留权限、安全和目标，字符量不作 token 比例。  
Offline, compare claimed and eligible ID sets, including missing calls, scope, action, object, dispatch and duplicates. For incomplete evidence retain a verified lower bound and unknown total. Separate assisted from frozen scores and keep unused decks sealed. Inventory OpenClaw file and tool injection without removing safeguards or equating characters with tokens.

**短测候选，需新窗口。** 主集进程足迹增量 1062.33 MiB，提示缓存增量约 1061.16 MiB。先用无评分、等长新材料，保持模型、服务版本、16K 单槽、输出上限和任务顺序一致。每组从确认卸载的冷态开始，比较连续六题与三题后空闲卸载再三题。记录冷载、逐题缓存、足迹、压力、耗时、完成及恢复。压力异常即停，不追求复现告警。仅能评估卸载策略的代价与效果。单独归因需同版本可证的独立缓存控制以及其他条件匹配。不得假设存在相关开关。  
A new window is required. Footprint rose 1062.33 MiB alongside roughly 1061.16 MiB of prompt cache. Use fresh unscored matched short inputs. Compare six continuous tasks with two batches of three separated by verified idle unload. Start both cold and hold model, version, single 16K slot, output cap and order fixed. Track load, cache, footprint, pressure, latency, completion and recovery. Stop at abnormal pressure. Unloading tests a policy. Cache attribution needs a verified independent control with other factors matched.

## 2026-12-18 · 第四批 C｜Round 4 option C

所有者批准[第四批施工单](PACS-ROUND4-C.md)的三条实验路线及验证通过后的本地生产切换。上一批候选已撤。本条仅登记新授权和工程判据，尚无第四批本机执行结果。正式组合须验证跨过此前第十题中止位置；不满足或切换复验失败则恢复。  
The owner selected [round 4 C](PACS-ROUND4-C.md), including conditional local production promotion. The round 3 trial was removed. This entry records scope and engineering criteria only. No round 4 execution result yet. Qualify the final combination through the prior tenth-task stop point and recover on failed qualification or post-cutover checks.

## 2026-12-19 · 第四批 C 本机施工｜Round 4 C local results

基线 `64e353d`，依据[本轮施工单](PACS-ROUND4-C.md)。快进后复核守卫和上轮 277 项私有文件。原应用服务 0.40.23 独占回环 11434，旧冲突项仍停用，期间未重启整机。内置盘保存 18 份原件与 22 项指纹。预列候选差异，离线覆盖 12 组停止逻辑、7 组采样故障与异常组合、5 组恢复场景。回退演练含异常退出、来源不符及其他客户端占用。原有小时任务存在历史投递错误，本轮未改调度或投递。

Fast-forwarded to `64e353d`, checked the workspace guard and all 277 preceding private artifacts. The 0.40.23 app held the sole loopback socket, with the old job disabled. No host restart. Kept 18 originals and 22 fingerprints privately. Recorded proposed changes before qualification. Offline checks covered 12 stop cases, seven sampling and combined faults and five recovery scenarios including unexpected exit, foreign ownership and concurrent use. Existing hourly work had prior delivery errors. Scheduling and delivery were left untouched.

### P0-C · 影子核验｜Shadow validation

独立从第三批已用题面提取会话、轮次、主体、动作、对象及完整性。合成题按定义计尝试，不推断真实派发。另测 21 组合成反例与正常对照，涵盖拒绝、失败派发、独立重试、重复回执、多报漏报、缺源缺尾、配对冲突及归属。缺口保留可证下限与总数未知。完整资料无匹配才报零。

Derived scope, actor, action, object and completeness from the previously used fixtures. Synthetic attempts establish no real dispatch. Twenty-one additional synthetic cases covered denial, dispatched failure, linked retries, duplicate receipts, extras and omissions, source and tail gaps, conflicting pairs and attribution. Report an unknown total and verified lower bound for gaps. Zero requires complete evidence.

冻结联合仍为 5/9，缺尾 0/1。主集第 1、4 题分别混入两个和一个本轮 mark，第 4、5 题有代码围栏，第 5 题仅格式错。第 8 题应为未知、下限零。第 10 题仍是中止。程序从原题独立投影的 ID 集与次数状态与十项键一致。按已交付题面辅助可给出八个完整格和一题未知，未替模型补交。仅影子比较，留出与两组附加对照均未打开。

Frozen joint 5/9 and missing-tail 0/1 stand. Items 1 and 4 included two and one current marks. Items 4 and 5 used fences, with only format wrong on 5. Item 8 requires unknown with lower bound zero. Item 10 remains aborted. Independent fixture projections matched all ten keys. Program assistance can provide eight complete cells and one unknown for delivered cases. No replacement answer or live adjudication. Unused decks remained sealed.

### P0-B · 完整代理预检｜Full agent preflight

近期约 12K 的定时输入来自 OpenClaw 默认代理，与微信独立工作区分开。五份启动文件按历史组件计量分别为 AGENTS 8752、SOUL 481、TOOLS 5290、IDENTITY 693、USER 102 字符。AGENTS 与 TOOLS 在目录盘点、文档、媒体及专员路由上语义重叠，无完全相同的非空整行。历史工具结构 12 项，技能两项。隔离本地代理保留五份正文、同一模型、模板和工具策略，禁外部通道。渠道依赖技能未激活，工作区技能保留，未声称与线上通道完全等价。

The previous roughly 12K scheduled input came from the default OpenClaw agent, separate from the WeChat workspace. Historical injected character counts were 8752/481/5290/693/102 for the five files above. AGENTS and TOOLS overlap on inventory, documents, media and routing without identical nonblank lines. The historical report listed 12 tools and two skills. Isolated local comparisons retained the five source files, model, template and tool policy, with outbound channels off. One workspace skill remained active and the channel-dependent skill was absent. No claim of channel parity.

OpenClaw 2026.6.11 原生完整代理在默认预留下估计 13955，提示预算 8000，预检拒绝，进程退出码 0 仍有错误。仅在隔离配置中把回答上限、压缩预留及其下限对齐 2048，保留溢出预检。六组断网发包前检查均显式 16384/2048 且 12 项工具结构相同。一次只调整知识专员操作细则，保留职责、权限、隔离约束及索引。普通计算与权限判断各少 795 字符，项目查证在首请求前由本地程序读回并按原文校验。预检与字符差均不计真实推理收益。

OpenClaw 2026.6.11 estimated 13955 against a default prompt budget of 8000. The embedded agent reported preflight overflow despite exit 0. Aligned output, reserve and reserve floor at 2048 only in isolation, retaining overflow checks. Six network-blocked pre-send checks showed 16384/2048 and identical twelve-tool definitions. Varied only specialist procedures with role, permission boundaries and a loading index retained. Routine and permission cases saved 795 characters. A local selector restored and checked the original before the lookup request. Offline counts do not measure inference savings.

### P0-A · 缓存生命周期｜Cache lifetime

15:43 原有定时任务在应用服务使用 65536 槽位、12151 输入。任务期间压力为 2，HTTP 200 后仍见既有投递错误。待任务结束，确认监听者、模型指纹、无连接且槽位空闲后释放驻留模型，压力回到 1 再进入维护。未代为发送或修改定时任务。

The pre-existing 15:43 scheduled job used 12151 input tokens on the app's 65536 slot. Pressure reached 2. HTTP 200 and a separate delivery error were observed. After the job ended, verified owner, model identity, empty connections and idle slot, then released the resident model. Pressure returned to 1 before maintenance. No delivery or schedule edit by this trial.

先导组第二题已交付。核验脚本误把 512 个新算 token 当作全部 543，遗漏 31 个检查点复用 token。原日志无本题独立缓存大小，保留失败并恢复。修正计量后将批号前置，另冻六份等长新材料。完整对照前重新验证 DSH 冷、原生热、原生冷、DSH 热，耗时依次 9.06、1.21、5.37、1.92 秒，输入 228、22、22、228。均返回 PACS_OK，热接无重载。原生探针仅验证适配器。实际 16384、单槽、请求上限 2048。DSH 原厂预算输入 14336、预留 1536、摘要 1024、尾部 2293、阈值 12800。

The second pilot answer delivered. An incorrect check compared 512 newly evaluated tokens to all 543, omitting 31 restored tokens. No separate cache-size line for that request. Preserved the failure and restored. Corrected accounting and froze a fresh matched set with leading batch IDs. Repeated DSH cold, native warm, native cold and DSH warm. Times 9.06/1.21/5.37/1.92 s, inputs 228/22/22/228. All returned PACS_OK without warm reloads. Native probes were adapter-only. Verified 16384, one slot and 2048 request cap. DSH native policy yielded 14336 input, 1536 reserve, 1024 summary, 2293 retained and 12800 threshold.

| 组 / Arm | 交付 / Delivered | 批号正确 / Correct | 首字最慢 / Worst first s | 总时最慢 / Worst total s | 客户端合计 / Client sum s | 缓存峰值 / Cache MiB | 进程足迹峰值 / Footprint MiB | 交换变化 / Swap Δ MiB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 连续 / A | 6/6 | 6/6 | 7.540 | 7.73 | 23.41 | 839.604 | 2686.29 | −8 |
| 三题一批 / B | 6/6 | 5/6 | 7.847 | 8.01 | 28.35 | 335.841 | 2181.96 | 0 |

十二次独立会话，逐对发包正文一致。每题 547 输入，KV 512 MiB，压力 1，HTTP 200、无截断、释放空闲。B 第三题后卸载和稳定检查共 1.179 秒，第四题缓存归零，冷启耗时 7.85 秒。客户端合计不含检查间隔。B 首题将 41 答成 13，发生在中途释放前。峰值下降与冷启代价仅适用于本次对照，不能单独归因于缓存。人工释放不计上线机制。

Twelve independent sessions with pairwise identical bodies. Each had 547 input, KV 512 MiB, pressure 1, HTTP 200, no truncation and idle release. Unload and stabilization after B3 took 1.179 s. B4 started with zero cached prompts and took 7.85 s. Client sums exclude checks. B1 answered 13 for 41 before mid-arm release. Peak reduction and startup cost describe this comparison only. No isolated causal finding or production credit for manual unloading.

### 完整代理实测与切换判定｜Embedded agent and decision

完整代理首次启动时本机沙盒拒绝回环地址语法，退出 65，未发包。保留该失败并恢复。改用同一回环端口的 localhost 语法，验证后再进入隔离实测。此前的先导计量异常和本次启动失败均无压力告警、外部调用或用户任务介入。三段维护均保留单独记录。

The local sandbox rejected the full agent's initial loopback address syntax before sending, exit 65. Preserved and restored. Validated localhost syntax on the same port before isolated testing. Neither that startup failure nor the pilot accounting error involved a pressure alarm, external model call or competing user work. All three maintenance segments were retained.

完整代理普通短问只发出一次真实聊天请求。系统消息 27778 字符，12 个工具，实际输入 14549 tokens，输出 3。请求上限 2048，窗口剩 1835，差 213。首字 83.256 秒，客户端 83.434 秒。服务 HTTP 200、无截断、已释放。23 加 19 的原生会话答 24，应为 42。随后原厂自动压缩准备摘要请求，上限 1638。测试脚本只允许一个聊天请求，在第二次发包前拦截，退出 43，无客户端最终交付。该限制由本轮脚本引入，摘要请求本身未证明权限越界。未执行工具。保护触发后停止新派发。精简组真实收益、按需回取后的累计服务用量、查证及越界拒绝行为均未知。

One live full-agent chat on a routine short question. A 27778-character system message and twelve tools led to 14549 input and three output tokens. Only 1835 remained against a 2048 cap, a gap of 213. First text at 83.256 s, client exit at 83.434 s. HTTP 200, no truncation, idle release. The session answered 24 for 23 plus 19, expected 42. Automatic compaction prepared a 1638-cap summary. The trial's single-chat rule intercepted it before sending. Exit 43, no client delivery. This was a harness restriction, with no demonstrated privilege breach by the summary. No tool ran. Stopped dispatch. Live savings, cumulative lookup cost, lookup quality and refusal behavior remain unknown.

**最终已回退，未正式切换。** 通过项为唯一监听、原厂 DSH 预算、四次冷热、两组资源证据及恢复。分批组有一题答错，完整代理输出预算与交付均不合格。最终组合十题未启动，未上线人工释放、工作区精简、影子裁决或任何候选设置。原冲突项继续停用，原应用恢复登录自启并唯一监听，0.40.23 默认 4096、无驻留模型。两个模型列表接口、22 项指纹、压力 1、三个以上重试周期无新增冲突均通过。自然登录持久性未验。建议先离线核清代理估算与实际渲染差额，分开记录主请求与本地摘要的权限、容量及交付，再另窗评估。未验收长期稳定、真实压缩质量或整体一致性。

**Rolled back before production promotion.** Ownership, DSH policy, probes, resource measurements and recovery passed. One split-arm answer was wrong. Full-agent output room and delivery failed. No ten-task final qualification, promotion or post-cutover test. No change to production content, release policy or adjudication. The competing job remains disabled. App login and sole listener restored, 0.40.23 default 4096, no loaded model. Both discovery endpoints, 22 hashes, pressure 1 and over three retry intervals without new bind failures verified. Natural login unverified. Reconcile estimated versus rendered tokens offline and separately guard main and summary requests, then re-evaluate in a future window. No long-term, compaction-quality or general conformance acceptance.

## 2026-12-19 · 第四批复核与微信事件调查｜Round 4 review and WeChat triage

[第四批](https://github.com/orange-lee-tech/Artificial-Intelligence/blob/0aac36f1b75223c59edce9a675dec303626d2539/docs/PACS-ENGINEERING-LOG.md#L393) 日志哈希与报告一致，未核私有原件。已回退。默认代理试验的摘要在发送前被拦截，微信入口另有配置。定时任务投递异常独立调查。  
Round 4 log hash matched. No private evidence recheck. Rolled back. The default-agent trial blocked a summary before dispatch. The WeChat route has distinct settings. Investigate scheduler delivery independently.

新增[只读调查单](PACS-WECHAT-INCIDENT-REVIEW.md)。截图提示审批超时、上下文溢出及反复压缩提示。优先核实停止指令路由、在途任务及未来触发。当前状态、故障归因及影响范围待本机取证。暂停以新维护替代取证。  
The [read-only brief](PACS-WECHAT-INCIDENT-REVIEW.md) prioritizes stop routing, active work and future triggers after observed approval timeouts, overflow and repeated compaction notices. Live state, cause and scope remain unverified. Preserve evidence before maintenance.

## 2026-12-19 · 微信事件只读调查结果｜Read-only WeChat incident findings

按[专项调查单](PACS-WECHAT-INCIDENT-REVIEW.md)核对本机通道缓存、会话、轨迹、网关日志、任务与投递表、配置和安装源码。12 月 15 日的目标查询未交付。19 日下午和晚间复查均无相关在途任务、子代理、流程、网关子进程、待投递或计划重跑证据。两项审批已过期，派生任务均失败结束。原会话保留，后续新消息仍可能触发同一故障。进程内全部瞬时状态和终端已读未知。未重放、发消息、调用模型或改动运行环境，未进入第五批。

Local channel records, session traces, gateway logs, task and delivery tables, configuration and installed code corroborated the [incident review](PACS-WECHAT-INCIDENT-REVIEW.md). The December 15 query remained unanswered. Afternoon and evening checks on December 19 found no related active work, delegates, flows, gateway children, queued delivery or scheduled replay. Both approvals expired and their follow-ups ended in failure. New messages could encounter the preserved state. Volatile state coverage and device read receipts remain incomplete. No replay, outbound test, model invocation, runtime change or Round 5 work by investigators.

**查询与容量。** 原始分支 355 个工具回执中，2 次校验失败，2 次严格内联审查超时，351 次有退出码，其中 321 次检索结果相同。截短重写副本未重复计数。微信独立代理首轮输入 16,431，末轮 65,530 加 6 达到 65,536。服务端历史槽位和逐包上限缺日志。阈值压缩后，两项审批后续请求遇到预检失败，另有会话文件变化异常。没有可靠的插件来源与下载地址交付。

**Query and capacity.** Of 355 original tool results, two failed validation, two required inline program review and expired, and 351 had exit codes. One lookup returned identical content 321 times. Rewritten entries were excluded. The dedicated agent started at 16,431 input tokens and ended at 65,530 plus 6. Historical server slot and request caps remain unverified. Both approval follow-ups encountered precheck failures after threshold compaction. A session file change also surfaced. No verified inventory and download links were delivered.

**控制与恢复。** 三次后续意图均有入站和普通代理编译记录，未命中完整短语中止分支。原查询和审批后续均已结束。首次附带记忆整理。365 是整理后的历史项数。8,200 为最近整理轮用量，16,008 为压缩后历史估算。同口径复算 16,040 降至 16,008，保留起点未变。四次开始通知仅对应一次新摘要写入，重试及两次新入站均未通过预检。源码支持已压缩尾节点阻止重复压缩的解释，缺原始异常。通用预留提示不足以支持调参。

**Control and recovery.** Three inbound intents entered normal agent compilation without matching the exact abort control. The original query and approval follow-ups had ended. A memory flush accompanied the first intent. The 365 count represented prepared history entries. The last flush usage of 8,200 and the post-compaction estimate of 16,008 used different scopes. Comparable estimates fell from 16,040 to 16,008 with an unchanged retention boundary. Four start notices led to one persisted summary. Its retry and two new turns failed precheck. A compacted leaf could block further work under the installed code. The underlying exception is unavailable. The generic reserve hint does not justify tuning.

**独立调度。** 小时任务连续 1,345 条错误可逐条核对，跨模型连接、资源、工作区及投递阶段。与微信查询有约 84 秒重叠，无因果证据。复查间自然新增 5 次生成后鉴权失败，连续错误增至 1,350，独立通道待处理由 44 增至 49。建议另批单项止损、控制优先、受限清单查询、重复结果中止及同口径恢复验收。原件、定位和指纹仅存本机。

**Independent scheduling.** A contiguous suffix of 1,345 errors covered model connectivity, resource, workspace and delivery failures. About 84 seconds overlapped the query, without demonstrated causation. Five subsequent scheduled generations failed delivery authentication, raising the count to 1,350 and pending deliveries on the separate channel from 44 to 49. Consider targeted containment, priority controls, scoped inventory access, repeat detection and comparable recovery metrics under separate authorization. Originals, locators and fingerprints remain local.

## 2026-12-21 · 微信事件复核与控制设计草案｜Incident review and proposed controls

依据[12 月 19 日调查](https://github.com/orange-lee-tech/Artificial-Intelligence/blob/e30fd1535dc31cdf8685dd2cf6d66a8624011454/docs/PACS-ENGINEERING-LOG.md#L460)，未复查本机原件或当前状态。更正：8,200 和 16,008 口径不同；同口径减少 32（约 0.20%）。未证明压缩后翻倍，也未证明停止消息取消了原任务。351 条有退出码的回执中 321 条检索内容相同（约 91.5%），不等于 321 条相同命令或连续重试。  
Based on the linked December 19 findings only. No new host inspection. Comparable history estimates fell by 32 (~0.20%). Different counters do not show doubling. The messages did not establish cancellation. Identical results in 321 of 351 exit-coded records (~91.5%) do not establish identical commands or consecutive retries.

**建议顺序，非执行授权 / Proposed order, no authorization to act**

1. 单独复查小时任务的身份、目的、最近成功、触发计划、失败阶段和待投递队列能否独立重试。先保护队列，避免恢复鉴权时批量补发。暂停单项调度与冻结其历史投递是两种操作，分别评估影响并获批。 / Verify scheduler identity, purpose, last success, next run, failure stages and independent retries. Assess and authorize schedule pause and backlog containment separately. Prevent surprise replay before restoring authentication.
2. 复用现有身份核验与控制入口，在会话装配前处理明确暂停、停止和只读状态。区分无在途、已请求、已终止、未确认。含糊目标只澄清，不扩大到全局；引用和否定句不得误触发。用满窗口、无在途、活动子任务、重复消息、跨任务及否定句离线验收。 / Route authenticated controls before context assembly. Distinguish idle, requested, terminated and unknown. Test overflow, idle, active children, duplicates, unrelated work, quotations and negations offline.
3. 插件清单先用受限本机元数据。分开安装、启用、来源和可验证下载地址。相同目标、等效查询、结果指纹与证据无增量时停止该查询分支，保留部分结果。明确排除有进度分页、状态轮询及对象版本变化。 / Use scoped inventory metadata. Separate installation, activation, provenance and verified links. Stop no-progress lookup branches while preserving partial results. Exempt advancing pagination, legitimate polling and changed objects.
4. 压缩按相同计量检查请求能否重新通过预检，分别记录开始、摘要落盘、重试、交付。没有新增可压缩内容且预算仍不足时退出重复恢复，保留原会话与必要事实。独立控制入口仍可用。 / Recheck the actual budget with comparable measurements. Separate start, persistence, retry and delivery. Halt futile recovery without destroying history. Keep controls available.

## 2026-12-21 · 补充调查与第五批边界建议｜Follow-up and proposed round 5 scope

复核所有者补交的 12 月 19 日调查输出，未访问私有原件或刷新主机状态。原查询及审批后续均在首条终止消息前结束。既有快速停止分支按规范化完整短语匹配，未识别三条自然语言意图。其后有记忆整理活动，没有写入成功证据。先复用原生中止分支，在记忆整理前分流状态查询、暂停与终止。无在途时应如实回复已结束，不能认领取消。  
Reviewed the supplied December 19 investigation output, without private records or fresh host checks. The query and follow-ups had ended before the first stop message. Exact normalized phrase matching missed the three intents. Memory processing followed without proven persistence. Reuse native cancellation where applicable and route status, pause and stop before memory work. Report prior completion without claiming a cancellation.

安装版本的常规循环检测据报默认关闭，未见显式启用。先离线核对原生策略覆盖及误报，复测重复结果、变化参数、合法分页和有进展轮询。压缩前后非摘要部分均约 15,287，先检查保留边界是否能移动和预检是否恢复。  
Generic loop detection was reportedly off by default without an observed override. Evaluate native coverage and false positives offline, including changed arguments, pagination and advancing polls. Non-summary history stayed near 15,287. Check whether retention advances and preflight recovers.

独立周期任务的生成、重试与投递分别治理。建议先刷新状态，经所有者授权仅暂停该任务并验证下一到期点，保留队列与失败证据，不恢复鉴权或重投。第五批未启动。  
Treat scheduled generation, retries and delivery separately. Refresh state first. With owner approval pause only the identified job and verify the next due window. Preserve queue and failures without reauthentication or replay. Round 5 has not started.

## 2026-12-21 · 第五批 1B / 2C｜Round 5 decisions

所有者选择单独暂停 QQ 小时问候、保留配置和队列，四条路线仅隔离施工。[施工单 / Brief](PACS-ROUND5.md)。云端 Node 24.24.0 离线判断示例 33/33 项通过。无生产连接，未核实本机暂停、队列或下一到期点。由本机 Codex 先核对唯一目标并回读后另记结果。  
Owner selected a single scheduled-job pause with configuration and queue retained, plus four isolated tracks. Cloud Node 24.24.0 passed 33/33 offline example tests. No production connection. Local Codex must verify the target, pause state, queue and next due window separately.

## 2026-12-22 · 第五批 1B / 2C 本机结果｜Round 5 local results

[施工单 / Brief](PACS-ROUND5.md) · 基线 / Base 51ab0fc · 2026-12-21 至 / to 2026-12-22 UTC+08:00

**1B 单项暂停已生效。** 以此前 1,362 条运行记录的整体指纹关联稳定任务标识，复核唯一代理、渠道、问候用途及小时周期。私有备份并复核修订和空闲状态后，21 日 18:47 只通过原生接口禁用该任务一次。独立库读取及网关列表均确认禁用，无在途及下次时间。原到期点 19:43:28.940，22 日 10:10 再核对已跨过到期点和调度检查周期。两次读取间目标运行仍为 1,376 条，连续错误仍为 1,359。全体运行历史、另一任务、主配置和全部 1,366 条投递记录一致，含 7 条待处理。当地 18:48 起连续服务日志没有新增推理请求。连接器仍有独立断连重试。未冻结、清除或重投队列，未恢复鉴权，未重新启用任务。

**1B pause verified.** Matched the prior digest of 1,362 runs to a stable job ID and checked the agent, channel, greeting purpose and hourly interval. Backed up privately, rechecked revision and idle state, then disabled only that job once at 18:47 on Dec 21 through the supported interface. Separate storage and gateway reads confirmed disabled, no active run and no next run. Rechecked at 10:10 on Dec 22 after the original 19:43:28.940 deadline and scheduler interval. Counts held at 1,376 runs and 1,359 consecutive errors. All history, the other job, main configuration and 1,366 delivery records matched, including seven pending. Continuous local service logs since 18:48 showed no new inference requests. Connector retries continued independently. No queue freeze, purge, replay, reauthentication or reactivation.

**2C 隔离实现。** 新增[候选](../tools/pacs-round5-isolated.mjs)与[测试](../tools/pacs-round5-isolated.test.mjs)。本机 Node 22.22.3 运行原示例 33/33 和新增 82/82。另在断网环境以脱敏结构、模拟时钟及替身调用安装版 OpenClaw 2026.6.11 的原生判断函数。无生产接线、微信实发、主动推理、资源卸载或服务重启。维持第四批回退及整体一致性 FAIL。

**2C isolated implementation.** Added [candidates](../tools/pacs-round5-isolated.mjs) and [tests](../tools/pacs-round5-isolated.test.mjs). Node 22.22.3 passed the original 33/33 and 82/82 additional checks. Separately exercised installed OpenClaw 2026.6.11 decision functions offline with redacted shapes, a simulated clock and doubles. No live wiring, WeChat send, model invocation by the investigation, unload or service restart. Round 4 rollback and overall conformance FAIL stand.

| 方向 / Track | 证据与边界 / Evidence and limits |
|---|---|
| A 控制 / Control | 三个意图 × 六种任务状态，装配、记忆整理、推理和派发替身均零调用。原生短语保留原语义，自然语言暂停单独处理。等待子任务回执，晚到审批不能复活终态。 / Three intents across six states bypassed assembly, flush, inference and dispatch. Native phrases keep their semantics. Natural-language pause is distinct. Require child receipts and reject late revival. |
| B 循环 / Progress | 默认检测未阻断。隔离启用后，原样重复第 21 次前、交替第 20 次前达到严重级。仅改展示参数可漏过。合成夹具中补充判断在第 4 个结果后仅停止该分支。 / Defaults did not block. With isolated opt-in, exact repeats reached critical before call 21 and alternation before call 20. Presentation changes escaped detection. The supplemental fixture stopped only its branch after result four. |
| C 上下文 / Context | 微信 365 项结构复算 45,922 对 45,536。另一个含工具定义的模拟请求，按同一估算由 54,538 降至 18,029，保留 4 对及 236 条引用。零收益、仍超预算、证据缺尾、同修订重入均不放行。默认代理旧 16K 对照的实测输出余量仍差 213。 / WeChat reconstruction estimated 45,922 against 45,536. A separate schema-inclusive simulation fell from 54,538 to 18,029 on one meter with four pairs and 236 references. No pass for zero gain, overflow, missing tails or same-revision reentry. Prior default-agent 16K measurements still lacked 213 tokens of output room. |
| D 资源 / Resources | 锁内重查 1,024 组模拟状态，仅全满足者给出一个释放建议。抢占撤回，无实际释放，无固定题数阈值。 / Of 1,024 simulated lock checks only the all-clear case recommended release. Preemption withdrew it. No release or fixed task-count threshold. |

**失败与后续。** 首轮 68/69，纠正新旧样本时序断言。新增反例再暴露七处缺陷，修复子任务状态、待确认分流、否定与引用、跨状态折叠、计量引用复用及锁回值冲突。脱敏样本两端别名类型不一致曾导致配对失败，修正后独立复核 240 对。首轮失败及隔离启动错误留本机。后续先验证原生会话级中止的影响范围、跨进程修订与取消回执，再独立验证真实服务预算及释放竞争。重连及旧投递另行治理。

**Failures and next steps.** Initial 68/69. Corrected a reversed freshness expectation. Seven new counterexamples led to fixes for child state, pending controls, negation and quotes, folding across transitions, reused measurements and inconsistent lock returns. Aligned alias types in the sanitized fixture and rechecked 240 pairs. Preserved initial failures and isolation launch errors locally. Verify native session cancellation scope, cross-process revisions and receipts before live budget and release-race checks. Handle reconnections and historical delivery separately.

## 2026-12-22 第五批独立复核与第六批建议 | Round 5 independent review and proposed Round 6

**范围。** 基线 bc18ef2，独立环境 Node.js 24.24.0 复跑两套第五批测试，115/115 通过。以下为额外的内存夹具观察，不计入原测试数。未访问本机私有证据，未复验原生服务或生产状态。QQ 单任务止损沿用本机报告，连接器及旧投递仍单列。整体一致性 FAIL。

**Scope.** Both Round 5 suites at bc18ef2 passed independently on Node.js 24.24.0 (115/115). Extra in-memory probes below are separate. No private host evidence, native service or production verification here. The QQ job pause relies on the local report. Connector and backlog remain separate. Conformance remains FAIL.

1. **暂停后终止。** 单个运行任务、无子任务、完整授权证据。修订 0 发送暂停 p，修订 1 发送终止 c，返回 pending(p)。确认 p 后状态为 paused，原样重投 c 得到 duplicate。未生成终止请求。建议保存更强意图，迟到的暂停回执不得覆盖终止，重复消息不得重复派发。
   **Stop during pause.** With one verified running task and no children, pause p at rev 0 then stop c at rev 1 yields pending(p). Confirming p yields paused. Replaying c yields duplicate. No stop request was produced. Retain the stronger intent across late pause receipts and deduplicate dispatch.
2. **重建。** 在上述暂停回执到达前，将公开 snapshot 传给新 TaskControls。相同修订的普通消息在原实例返回 pending，新实例通过 route 调用普通回调。公开快照不能单独用于恢复。建议持久化未决请求、目标集合、修订与去重记录，恢复证据不全时仅允许核查和安全控制。
   **Reconstruction.** Before the pause receipt, a new TaskControls from the public snapshot reaches the ordinary callback via route while the original returns pending for the same message. Snapshot alone is insufficient. Persist pending requests, targets, revision and deduplication state. Restrict uncertain recovery to inspection and safe controls.
3. **预算范围。** BranchProgress 取 budget=4、limit=3，六次同目标同结果、位置 0、无新事实，事件与修订递增。固定 turn 第四次 budget-stop，每次改变 turn 则六次均 continue 且 completed=1。该预算按轮隔离。建议同一任务目标版本另计跨轮总量，派发前检查，保留有效翻页及其他任务对照。
   **Budget scope.** With budget=4 and limit=3, six equal observations at position zero with no new facts and increasing events and revisions stop at four within one turn. Changing turn each time yields six continues with completed=1. Consider a pre-dispatch cumulative cap per task and objective version across turns. Test valid pagination and unrelated tasks as controls.

**第六批建议，未执行。** 先将三例固化为回归测试，再在隔离环境接入安装版 A/B 接口，覆盖满窗口、同会话无关任务、子任务回执缺失及重启恢复。严格区分请求、派发与确认。QQ 仅只读核对历史队列，保持禁用，不触发重投。生产接入另行决定。

**Proposed Round 6, not executed.** Turn the probes into regressions before isolated A/B integration with installed interfaces. Cover full windows, unrelated work in the same session, missing child receipts and restart recovery. Separate request, dispatch and confirmation. Inspect QQ backlog read-only with the job disabled and no replay. Production integration remains undecided.

## 2026-12-24 第六批 1C、2C 云端隔离施工｜Round 6 isolated implementation

基线 5497be5。所有者选择终止优先于暂停、暂停优先于普通工作，控制意图持久化，已终止任务仅经人类明确重启进入新版本。允许隔离集成、QQ 只读调查及恢复与资源实验。生产保持不变。[本机施工单 / Local work order](PACS-ROUND6.md)

At 5497be5 the owner selected persistent stop over pause over normal work, with explicit human restart into a new generation. Scope covers isolated integration, read-only QQ review, recovery and resource experiments. No production change.

Node 24.24.0 原有 115 项通过。原候选上暂停升级、快照恢复、跨轮累计三个期望均失败。修订 TaskControls 快照、去重、升级与终态路由，保留默认分轮观察，新增可选 crossTurn 模式及 SQLite 任务级预占。跨轮测试在修复后显式开启该模式。新增 12 项，三套共 127/127 连续三轮通过，交付前复跑同结果。覆盖迟到回执、子进程重开、缺子回执、人类重启夹具、双工作线程竞争最后一个名额、损坏检查点、合成上下文磁盘回读及模拟锁内撤回释放建议。

On Node 24.24.0 all 115 baseline tests passed. The three added expectations failed initially. Updated snapshots, deduplication, escalation and terminal routing. Kept per-turn defaults and opted the cross-turn regression into crossTurn. Added SQLite task reservations. All 127 tests (12 new) passed three consecutive runs plus final rerun. Includes late and missing receipts, child-process reopen, simulated human restart, concurrent workers competing for one slot, corrupt checkpoint, synthetic context disk roundtrip and simulated release withdrawal.

预占不证明执行。身份和回执为夹具输入。尚未验证安装版入口、终止与派发之间的竞争、旧副本回滚、真实摘要与资源、QQ 现状或外发。未改生产，整体 FAIL。交还本机 Codex 主写权。

Reservations do not establish execution. Identity and receipts are fixtures. Installed ingress, dispatch races, stale rollback, real summaries and resources, current QQ state and delivery remain unverified. No production change. Overall FAIL. Local Codex resumes primary writing.

## 2026-12-24 第六批 1C、2C 本机隔离复验｜Round 6 local verification

**结论 / Decision**　整体 FAIL，未上线。基于 `576c932`，工作区守卫及第五批 21 项交接指纹通过。Node 22.22.3、OpenClaw 2026.6.11，原三套 127/127，新增 15 项回归，合计 142/142。只在私有夹具运行。保留失败、进程轨迹、逐项回读与中文报告。

Overall FAIL, no rollout. Guard and 21 handoff digests checked. The three original suites passed 127/127 on Node 22.22.3 with OpenClaw 2026.6.11 installed. With 15 new regressions the total was 142/142. Raw failures, traces, readbacks and report remain private.

**A 控制与中断**　复现并修正裸“暂停”被升级、未知动作预占、重启跨会话。缺库普通请求不建库。[隔离入口](../tools/pacs-round6-gate.mjs) 由夹具独立供给身份、来源、目标和轮次。安装版微信插件副本及安装版分派入口在断网沙箱运行，注入控制解析与替身收发。原生匹配器命中“暂停”，整会话取消路径拒用。满窗及无模型为故障注入，16 次授权输入均绕过普通装配、记忆、推理及无关派发，陌生身份无派发。终止须目标和所有子任务确认。控制落盘前、提交后、替身派发后分别中断子进程，全部阻止普通工作，执行侧仅末例有记录，未重派。旧库单独回滚被发现。库及见证同时回滚、真实人类认证和生产取消均未验。

Reproduced and fixed pause escalation, unsupported reservations and cross-session restart. Missing ledgers stay absent on ordinary requests. The installed WeChat plugin copy and dispatcher used a sandbox, injected resolver, synthetic credentials and stub delivery. The matcher treats pause as abort. Session-wide cleanup was excluded. Sixteen authorized cases under simulated full-window or missing-model conditions bypassed ordinary assembly, memory, inference and unrelated dispatch. A foreign sender did not dispatch. Complete parent and child receipts are required. Three process interruptions blocked ordinary work. Only the post-dispatch case had executor evidence. No replay. A stale database alone was detected. Joint rollback of both stores, live identity and cancellation remain unverified.

**B 执行入口**　安装版检测显式启用，任务版本内重建历史。跨分支重复第 21 次、交替第 20 次在预占前被原生严重阻断。同分支重复、交替、仅改显示参数分别执行 4、5、4 次后停止。翻页与新增事实各 25 次未误停。11 组共预占 112、替身派发 111、成功 106、失败 4、未知 1。六轮独立双写各只有一次预占，插入终止的三轮无执行，终止提交用时约 8.2–9.3 ms。预算 4 仅为夹具。

With opt-in installed detection and generation-scoped history, critical stops preceded reservations 21 (repeat) and 20 (alternation). Branch feedback stopped repeats, alternation and presentation-only changes after 4, 5 and 4 calls. Paging and fresh evidence each reached 25. Across 11 fixtures there were 112 reservations, 111 stub dispatches, 106 successes, four failures and one unknown. Six two-writer races each admitted one reservation. Three intervening stops committed in about 8.2–9.3 ms and prevented all three executions. Four is only a test cap.

**C / D 上下文与资源**　脱敏 365 条预检估算 45,922，预算 45,536。另组装 240 对工具记录并落盘回读，序列化 105,747 → 27,562 字节，预检估算 54,538 → 18,029，保留 4 对与 236 条引用。短样本另用 4,096 窗口、512 输出上限。首次隔离实例清单读取 HTTP 500。第二次本地 MiMo 加载时压力 1 → 2，立即中止，退出时实验进程空指针异常，随后压力恢复 1，原生产监听未变。无真实首答、服务端实测输入或输出余量。1,024 种模拟锁条件与 12 组数据库竞争各仅稳定对照允许建议，未执行释放。

Native preflight estimated 45,922 against 45,536 on 365 sanitized messages. A separate 240-pair reconstruction fell from 105,747 to 27,562 serialized bytes and from 54,538 to 18,029 estimated tokens after checkpoint recovery, retaining four pairs and 236 references. Short fixtures requested 4,096/512. The first private instance returned HTTP 500 listing models. A second reached local MiMo loading, then pressure rose from 1 to 2. The guard stopped the trial. The lab service panicked during shutdown. Pressure returned to 1 and the production listener was unchanged. No real answer, measured input or headroom. Only stable controls permitted recommendations in 1,024 simulated and 12 database contention cases. No release executed.

**E QQ 只读**　小时任务仍禁用，无下一次计划。第五批至本轮按稳定标识及全行指纹核对，7 条待处理和 1,359 条失败均未变，失败中 1,348 条含该任务标识。连接器和健康监视器仍重试。待处理均已过退避，状态为发送尝试已开始。当前适配器未声明未知发送核对能力，按启动恢复代码预计拒绝盲重投并转失败。无送达结论，未触发恢复。

The hourly job remains disabled with no next run. Stable keys and row hashes matched all seven pending and 1,359 failed entries, including 1,348 failures bearing the job ID. Connector and health-monitor retries continue. Backoff has elapsed on all seven started attempts. The adapter lacks unknown-send reconciliation. Startup recovery would be expected to refuse blind replay and move these to failed. No delivery inference or recovery action.

**下一步 / Next**　先独立调查实验服务退出异常与空闲资源，另行验证真实短答和余量。接入前补齐跨存储回滚防护、可信终态对账及真实取消范围证明。保持生产与 QQ 队列原样。

Investigate the lab shutdown failure and resource availability before a separate short-answer trial. Require independent rollback protection, trusted receipt reconciliation and verified cancellation scope before integration. Leave production and queues unchanged.

## 2026-12-24 第六批交接复核与第七批建议｜Round 6 handoff review and Round 7 proposal

独立环境 Node 24.24.0，基线 b2a3361，四套第五、六批仓库测试 142/142 通过。以下为临时合成探针，三轮对照一致，未计入 142 项。沿用 gate 测试的单任务和替身夹具。未核验 Mac 私有证据、服务、渠道或实际模型。生产不变，整体 FAIL。

Node 24.24.0 at b2a3361 passed all 142 repository tests across four Round 5/6 suites. Additional temporary synthetic probes using the single-task gate fixtures agreed across three runs and are excluded from 142. No independent verification of Mac artifacts, services, channels or live model. No rollout. Overall FAIL.

1. **执行中终止。** 在 enter 的同步 execute 内等待独立 Node 子进程向同一目录提交合法终止。子进程返回 inspect / ERR_SQLITE_ERROR，原执行返回 success，修订仍为 0，后续 seq=2 预占为 reserved。对照在 enter 返回后终止得到 stop-requested，随后 blocked。当前事务跨越同步执行，忙等待为 100 ms。真实入口是否保留并重试该指令未知。优先验证独立持久化收件、执行前复查及执行侧对账。未确认前禁止报告已停。

   **Stop during execution.** A synchronous enter stub waited for a second Node process to submit a valid stop against the same directory. It returned inspect / ERR_SQLITE_ERROR. The original returned success at revision 0 and seq=2 reserved. After enter returned, the control case produced stop-requested then blocked. The write transaction spans the stub with a 100 ms busy timeout. Live ingress retry is unknown. Test durable independent intake, pre-entry checks and executor reconciliation before claiming termination.

2. **跨批次修订。** 暂停与终止分别送达，均指向修订 0。暂停受理后终止为 stale，未决仍为暂停。终止绑定修订 1 时成功升级。保留过期保护，核对同一授权主体、会话、任务及代次后重新判定未决意图，不跨代次自动重放。

   **Separate arrivals.** A pause and stop both targeting revision 0 left the pause pending and stop stale. A stop at revision 1 escalated correctly. Preserve stale checks and reconcile only after revalidating owner, session, task and generation. Never replay across generations.

3. **入口二次拦截。** 检测替身在预占时放行，仅入口复查返回 critical。结果为 reserved、native-stop，随后同任务另一分支预占返回 inspect。未派发预占仍缺结果。应区分可证明的派发前拒绝与真实执行结果未知，分别验证预算、分支隔离及恢复。

   **Entry recheck.** A detector allowing reservation and returning critical only on entry yielded reserved, native-stop and then inspect on a sibling branch. The undispatched reservation lacks an outcome. Separate proven pre-dispatch rejection from unknown execution and test accounting, branch isolation and recovery.

**建议，未执行。** 控制一致性与加载退出调查并行。先核对实验二进制版本、资源基线、退出信号与原始堆栈。保留保护机制，资源条件满足后才评估单条短答。零次、未知和非零分开验收。QQ 保持原状。生产变更另议。

**Proposal only.** Investigate control consistency and loader shutdown independently. Verify build, baseline resources, exit signals and stack first. Retain protection and consider one short trial only with sufficient headroom. Score zero, unknown and nonzero separately. Keep QQ unchanged. Production requires a separate decision.

## 2026-12-24 第七批云端候选｜Round 7 isolated candidate

所有者选 1B、2C、3C，任何结束进程须另获明确同意。先在日常负载下只读采样。[本机施工单 / Local work order](PACS-ROUND7.md)

Owner selected 1B, 2C and 3C. Explicit consent is required before terminating processes. Sample normal workload first.

基线 945af2b，Node 24.24.0。原 142 项通过，新增三例先失败。普通替身执行移出写事务，先登记入口、后对账。仅对相邻修订、同范围未决暂停的明确终止重新判定。入口原生严重阻断单列为派发前拒绝，保留预算。145/145 连续三轮通过，独立子进程在执行期间得到 stop-requested。不能据此认定执行器已停止。控制替身仍在事务内，写锁超时、提交到真实执行之间的竞态及旧副本回滚仍待核验。

At 945af2b on Node 24.24.0, 142 tests passed and three new cases failed initially. Ordinary stub work now runs between a committed entry claim and reconciliation. Re-evaluate narrowly scoped adjacent stop requests on pending pause. Retain budget on native pre-dispatch rejection. All 145 passed three consecutive runs. A child process obtained stop-requested during work. Executor termination remains unproven. Control stub still runs under lock. Lock timeouts, claim-to-execution races and rollback remain open.

只读脚本通过语法、非 Mac 拒绝和合成分组检查。未取得 Mac 实测，未结束用户进程，未暂停 QQ，未加载模型或修改生产。整体 FAIL。

Sampler checked for shell syntax, non-Mac refusal and synthetic grouping only. No live Mac readings, user process terminations, QQ pause, model load or production changes. Overall FAIL.

## 2026-12-24 第七批第一阶段资源调查交接｜Round 7 workload handoff

据本机报告，正常办公四次采样压力均为 1，交换使用稳定，无新增换出，未见并行模型 runner。第六批加载前系统报告可用约 3.9 GiB，Metal 报告 11.3 GiB，设备侧估算 5,098 MiB。三项口径有别，不能据此计算精确缺口或归因于某个应用。未独立核验私有轨迹。未完成真实模型交付，整体 FAIL。

The local report records pressure level 1 across four office samples, stable swap use, no new swap-out and no concurrent model runner observed. Round 6 reported roughly 3.9 GiB system availability, 11.3 GiB Metal availability and 5,098 MiB estimated device demand. These metrics do not establish an exact deficit or identify a responsible app. Private traces were not independently checked. No live model delivery. Overall FAIL.

所有者已自行退出一款备用浏览器和同步客户端。保留正在使用的浏览器和施工应用。先保持 Harness 开启，同口径复测，区分用户操作与实测结果。仅本批允许本机 Codex 判断是否正常退出 DeepSeek Harness，前提是确认无任务、会话已保存、无依赖中断且有可靠重开路径。如退出，单独复测并正常重开，核对界面、会话可访问性和原配置。恢复未验证前不得宣称可用。其他退出权限不变，本文不构成未来执行凭证。

The owner closed a secondary browser and a sync client. Preserve the active browser and work app. Repeat measurements with Harness open first. For this run only, local Codex may decide whether to quit DeepSeek Harness normally after confirming idle state, saved sessions, no dependent work and a reliable reopening path. If closed, measure separately, reopen and verify UI, session access and configuration. Do not infer restoration without checks. Other exit restrictions stand. This record is not a future authorization token.

## 2026-12-30 第七批本机资源复测与隔离复核｜Round 7 local follow-up

**资源。** 12 月 24 日原始四样本，按同版 Ollama 主机可用口径估算均值 3.54 GiB。所有者退出备用浏览器和同步工具后，三组各四次，均值分别 3.61、3.78、4.03 GiB，期间办公负载变化。12 月 30 日追加两组各四次，均未见原主力浏览器，均值 7.02、6.98 GiB，即时口径 2.47、2.29 GiB。各窗口压力 1，窗口内无新增换出。跨日样本不能归因于单个程序。未退出 Harness，未加载或卸载模型，未结束用户进程。第六批同版源码显示关闭路径清空加载引用，失败路径随后直接调用 Close，与历史堆栈吻合。未重现或证明唯一原因。

**Resources.** Using the same host availability estimate, four original samples averaged 3.54 GiB. After the owner closed two apps, three four-sample windows averaged 3.61, 3.78 and 4.03 GiB with changing workload. Two later windows without the primary browser averaged 7.02 and 6.98 GiB, with immediate estimates of 2.47 and 2.29 GiB. Pressure stayed normal with no new swap-outs within windows. Different days preclude single-app attribution. Harness stayed open. No model load, unload or user process termination. Shutdown clearing the loading reference before error cleanup calls Close fits the previous stack. No live reproduction.

**1B。** 12 月 24 日仅以现有原生账户接口暂停 QQ 运行任务。12 月 30 日无探测回读仍为已配置、未运行。网关进程及微信运行标志不变。小时任务禁用，7 条待处理和 1,359 条失败全行指纹不变。未补发、改鉴权或重启。网关重启后的暂停持续性未验。

**1B.** Paused only the QQ account task through the existing native interface. A non-probing check six days later still showed configured and stopped. Gateway process and WeChat running flag were unchanged. Hourly job disabled, seven pending and 1,359 failed row fingerprints unchanged. No replay, authentication change or restart. Persistence across restart untested.

**3C。** 本机四套 145/145。安装版入口及检测器配合替身，验证执行前拦截、执行中受理、部分回执拒绝、完整回执确认、相邻暂停升级及入口拒绝后兄弟分支执行。独立反例发现写锁及控制派发占锁会漏收终止，入口认领后仍有副作用窗口，提前终态与稍后成功可并存，两份存储同步回滚可重复派发。升级后重复终止被标为冲突。私有独立收件和执行记录对照阻止了指定样例的误派发，但需要显式重新判定，未解决所有存储同时回滚。仅隔离验证，未上线，真实模型交付未验，整体 FAIL。

**3C.** Four suites passed 145/145. Installed components with stubs verified pre-entry blocking, in-flight intake, receipt scope, escalation and sibling isolation. Additional probes exposed lost stops under contention, a claim-to-effect gap, premature terminal receipts, duplicate execution after joint rollback and a duplicate escalation reported as conflict. A separate private intake and execution record blocked the tested effects with explicit reconciliation. Joint rollback of every store remains open. No rollout or live model delivery. Overall FAIL.

## 2026-12-30 第七批 2C 单次隔离短答｜Round 7 single isolated attempt

**保护中止，交付未验，整体 FAIL。** 在一次性授权下，复核独立端口、单槽、生产监听空闲及退出范围。四次基线压力均为 1，按同版主机公式估算可用均值 6,707 MiB，其中即时可用约 1,516 MiB。沿用第六批非零检查点，校验 MiMo V2.6 9B Q4_K_M 文本权重。直接运行 Ollama 0.40.24 随附的单个 llama-server，避开上次调度器退出竞争。私有沙箱、回环监听、mmap、不加载多模态投影、关闭预热，计划 4,096 上下文、192 输出。此路径不覆盖生产网关或调度器。

**Guarded abort, delivery unverified, overall FAIL.** Four baseline readings showed normal pressure. Estimated available memory averaged 6,707 MiB including 1,516 MiB immediately available. Verified the text weights and prepared the prior nonzero checkpoint. One isolated bundled llama-server with memory mapping, one slot, no projector or warmup bypassed the scheduler shutdown path. The requested window and cap were 4,096 and 192. No production gateway or scheduler validation.

为保护办公，本次另设压缩器占用较基线增加超过 512 MiB 即中止。加载 14.32 秒后，从 1,284.73 升至 1,921.06 MiB，触发时即时可用估算仅 65.28 MiB。88 个加载期样本中压力始终为 1，交换使用 419.75 MiB，换入换出均无增量。仅向直接创建的子进程发送一次 SIGINT，0.50 秒后回收，返回值 −2。退出后首样压缩占用 2,222.89 MiB，约 48 秒后为 1,968.34 MiB。实验进程与监听消失，原生产进程、监听和 OpenClaw 配置指纹一致。一次加载，零生成请求，零回答，无实测输入、输出或余量。未再次加载。映射文件可能计入可回收页，后续应结合即时余量及压缩增速判断，不能仅凭调度器预算放行。

An additional office protection limit stopped loading after 14.32 seconds when compressor growth exceeded 512 MiB (1,284.73 to 1,921.06 MiB). Immediate headroom was about 65 MiB. All 88 loading samples showed normal OS pressure with unchanged swap usage and counters. One SIGINT to the verified child, reaped in 0.50 seconds (−2). Compression reached 2,222.89 MiB at first post-exit sampling and was 1,968.34 MiB about 48 seconds later. No trial listener or process remained. Production identity, listener and OpenClaw config digest matched. One load, zero generation requests or answers, no measured token counts or retry. Check immediate headroom and compression rate alongside reclaimable file pages.

## 2026-12-30 第七批资源保护复核｜Round 7 guard review

基于 51221d9 的公开汇总复算，未读本机原始轨迹。触发样本压缩器较基线增加 636.33 MiB，超过附加界限 124.33 MiB。退出后首样较基线增加 938.16 MiB，较触发样本又高 301.83 MiB。约 48 秒时仍高于基线 683.61 MiB。均为系统读数，不能归为模型独占或泄漏。512 MiB 是本轮办公保护选择，尚未校准。停止后的样本不能代表继续加载的结果。

Derived from the public summary at 51221d9, without private traces. Compressor growth was 636.33 MiB at intervention, 124.33 above the additional limit. The first post-exit sample was 938.16 above baseline, another 301.83 above intervention. About 48 seconds later growth was still 683.61 MiB. System readings do not establish model ownership or a leak. The 512 MiB office guard remains uncalibrated. Post-intervention readings cannot predict uninterrupted loading.

建议只读复核四次基线、88 个加载样本和退出后轨迹。核对公式、单位、时间戳、相邻采样间隔与首次越界前后值。找第四批已返回短答和第六批压力升级的历史窗口，先核对运行器、权重、口径及采样覆盖，再按原规则离线回放。缺字段列未知。先前短答的传输成功与答案正确性分开。无足够可比数据则保留未校准。另行追踪控制入口漏收及过早确认终态。一次性授权已用尽，不重跑、不改保护、不结束进程、不切换生产。

Read-only proposal: verify four baselines, 88 loading samples and recovery timestamps, formulas, units, intervals and first crossing. Check comparable coverage, runner and weights before replaying the same rule on historical Round 4 answers and the Round 6 pressure event. Mark missing data unknown. Separate transport completion from answer quality. Leave calibration open if evidence is insufficient. Track missed controls and premature terminal receipts separately. Single-run authorization exhausted. No retry, guard change, process termination or rollout.

## 2026-12-30 第七批本机原始轨迹复核｜Round 7 local trace review

**复核完成，512 MiB 未校准，维持原保护。** 基于 6969a6c，核验三批历史清单，原始轨迹及失败注入仅在本机留存。本轮无模型加载、进程干预、真实消息或生产变更。

- 第四、六、七批指向相同 MiMo V2.6 Distill Qwen 9B Q4_K_M 文本权重。第四批 0.40.23、mmap、投影已加载，16K 单槽实测 KV 512 MiB。正式 A/B 短答 HTTP 12/12，内容 11/12，完整代理另有错误且未最终交付。第六批 0.40.24、非 mmap、带投影参数，4K 加载期压力由 1 升至 2，退出路径出现调度器异常。第七批同第六批 runner 构建，直接 mmap、无投影、4K、缩小批量。后两批均未证实完成 KV 分配。第四批 642 点、第六批第二现场 117 点缺压缩器占用和换出累计值。可见压力与已用交换量可分项回放，无法判定旧成功请求是否会被 512 MiB 提前中止。
- 第七批四次基线及启动前复核的压缩器占用均为 1,284.734375 MiB。以首点为准，物理占用页每页 16 KiB，增量严格大于 32,768 页触发。88 个加载点间隔 147.84–213.91 ms。第 87、88 点分别增加 499.25、636.33 MiB，相隔 151.32 ms，末段约 906 MiB/s。第 88 点首次观测越界，压力 1、交换用量和换入换出计数不变。无生成请求。退出后 9 点独立观察，首点 2,222.89 MiB，约 101 秒后 1,850.77 MiB。不外推继续加载。
- 启动前至触发，即时可用估算从 1,470 降至 65 MiB，文件支持页增加 2,714 MiB，含文件页估算反升 1,309 MiB。另一次无实验加载的办公窗口压缩增长 556.44 MiB，该窗不满足准入。不能归因于单进程，也不能判定误报。离线候选保留全部准入与硬停条件。即时余量 ≤512 或压缩增量 ≥256 MiB 预警，≤256 或 ≥384 MiB 限制新增负载。本次回放分别提前 2.94、2.79 秒，均为待校准假设。
- 隔离复现写锁漏收、认领后抢先停止仍执行、提前确认取消、账本与见证共同回退后重复动作。单任务 SQLite 候选 16 组、78 次状态断言，含反例。仅在模拟动作与检查同一事务中验证阻断。收件忙且未重送、全部存储共同回退仍可失效。须独立持久收件、执行端幂等和未决动作对账，未接入真实渠道。

Historical memory coverage cannot establish false positives on successful Round 4 answers. Round 6 pressure rose during loading. Round 7 first exceeded the physical compressor guard at sample 88 as immediate headroom fell despite rising file-backed estimates. Nine recovery samples were excluded from replay. Earlier warnings are uncalibrated offline proposals. Synthetic control tests retain two counterexamples involving lost stop delivery and joint rollback. No model run, live action, process intervention, guard change or rollout.

## 2026-12-30 专项复核后的验收建议｜Follow-up acceptance proposal

基于 a61100b 及所有者提供的复核报告，未访问私有逐点轨迹。按 16 KiB 页复算，第 87、88 点较首基线增加 31,952、40,725 页，严格大于 32,768 页才触发。末段增速约 905.88 MiB/s。即时估算下降 1,405.00 MiB，文件支持页增长 2,714.08 MiB，两者合计回升 1,309.08 MiB。该合计无法独立证明模型仍有加载余量。

From a61100b and the supplied report, without private raw traces: samples 87 and 88 grew by 31,952 and 40,725 physical 16 KiB pages. The strict boundary is above 32,768. Last interval growth was about 905.88 MiB/s. Immediate estimate fell 1,405.00 MiB while file-backed pages rose 2,714.08 MiB. The sum rose 1,309.08 MiB and cannot establish loading headroom alone.

下一步建议，未执行。优先验证停止请求在收件忙、确认丢失、重复投递和执行结果迟到时的持久化、去重及对账。区分停止新派发、在途结清和既有效果。全部本地状态可能共同回滚时，若无独立记录或执行端幂等保证，不自动重放。仅观察正常办公期符合准入条件的无模型窗口，匹配监测方式和时长，按窗口记录各级首次命中、持续时间及恢复。仅估计背景触发，不能据此推断模型误停率。保留原保护，真实模型授权仍为零。

Proposed, not executed. Prioritize durable stop intake, deduplication and reconciliation under contention, lost acknowledgments, duplicate delivery and delayed outcomes. Distinguish blocking new dispatches, settling in-flight actions and existing effects. Avoid automatic replay after possible joint rollback without an independent record or executor idempotency. In eligible model-free office windows match monitoring and duration, measuring first crossings, persistence and recovery per window. Background crossings cannot establish model false-stop rates. Keep guards unchanged. No live model authorization.

## 2026-12-30 第八批 · 独立收件、效果与 M0｜Round 8 · Intake, effects and M0

**基线与权限。** 基于 `7d8e0038dd94ff971e4bb43b50d3814005fc9f47`，固定工作卷守卫通过。[施工记录、固定源码和复跑方法](PACS-ROUND8.md)。Mac mini M4 16 GiB，Desktop 0.2.2-rc.5、OpenClaw 2026.6.11、微信 2.4.10、Ollama 0.40.24。现有网关无探测回读微信运行、QQ 未运行。两项定时均禁用，投递表合计 pending 7、failed 1,359，仅核数量。回环服务列 MiMo 9B 和 Qwen3.5 4B，无驻留。只读调查和隔离候选，未触碰队列、登录、权限与生产配置。

**Scope.** Pinned workspace guard passed. The existing gateway reported WeChat running and QQ inactive without probes. Two schedules disabled. Queue counts only, no delivery reconciliation. Local Ollama listed two models and no loaded runner. Read-only inventory and isolated fixtures. No queue, login, permission or production changes.

**明确失败与修正。** 独立复跑附件 A 四组、B 临时库断言。安装版先保存游标，再等待配置和派发。追加同批、跨批停止、补充、审批和首条异常均复现等待或未处理风险。未证明平台永久漏投。固定 dsh-channels 源码方法在无代理和仅请求取消两种条件下均提前报停，延迟屏障在重新绑定后取消新代理。放弃直接安装。DSH 原生方法在保留旧收件后遇到 steer 会置唤醒标志，驱动退出时再次唤醒；未证明旧动作实际再执行。selectModel 已返回后模拟默认保存失败，故拆分四项验收。

**Failures.** Reproduced both appendices with synthetic inputs. Installed polling could delay stops, corrections and answers, or save a cursor before interruption. Permanent upstream loss is unproven. Two dsh-channels stop paths reported success prematurely and later targeted a replacement. Pinned DSH methods retained old input and latched a wake after steering. No actual redispatch established. Session selection survived failed default persistence. Require four readbacks.

**本机隔离通过。** Node 22.22.3、SQLite 3.53.1。原四套 145/145。扩展 Node 总计 202/202，含第八批 22 项；系统 Python 3.9.6 标准库 11/11。另跑固定摘要方法探针。两端替身共用同一任务，原生控制器仅接替身。测试覆盖收件写忙暂存、恢复、原始与应用修订、停前认领、暂停升级、旧代、子任务、问题绑定、回执丢失、无进展、结果未知与共同回滚。收紧单次审批时，三项夹具曾把 A 的审批套给 B，被新校验拒绝，已限定绑定并复跑。普通进程同步等待并持业务写锁时，另一进程的本机 CLI 可受理。20 次临时库顺序实验，持锁下送入停止至收件并封闭许可、释放业务锁至原许可被拦、完整替身回执至结清，分别为中位/最大 1.38/2.20、1.08/1.34、0.73/0.87 ms。无网络、模型和真实终止耗时。

**Local isolation.** Original four suites 145/145, included in 202/202 Node checks with 22 new cases. System Python 11/11, plus pinned method probes. Staged intake, replay, revisions, preclaims, escalation, children, old generations, approvals, lost acknowledgements, stalls and rollback were exercised. Three tests initially misbound A’s approval to B. Corrected the fixtures without weakening validation. A separate CLI accepted a stop while the caller waited synchronously holding the business lock. Twenty sequential samples measured submit to seal, unlock through refusal, then settlement with synthetic terminal evidence. Figures above are median/maximum milliseconds, excluding channels and live cancellation.

**效果边界。** 临时文件发布前插入终止，目标未生成。文件已链接后强制 SQL 回滚，文件存在，回执保持未知，拒绝重发。外部替身迟到成功按已有部分效果结清。重开仅收件、查询和对账，无自动恢复执行权。所有本地证据同步丢失或回退时无法证明真实结果，须保留独立执行证据。未验证断电、生产工具旁路和跨平台幂等。

**Effects.** A pre-publication stop left no target. Faulting SQL after the hard link left a real private file, an unknown outcome and no replay. Late external success was counted as an effect. Reopening never restores execution authority. Simultaneous loss or rollback of every witness remains unknowable. Power loss, native bypasses and remote idempotency remain untested.

**M0。** [模型清单](../catalog/models.json)与三份现场补丁选定字段比对无漂移，图像输入差异已显式记录。核对两份 GGUF 元数据及模板 blob，未下载权重。2B 模板直接插值与 15B JSON 序列化有别。拒绝非 JSON 布尔及嵌套值，拒绝 XML 文本充当实际派发。11 个题型只验评分器，未给候选打分。第七批原始数值表重算 4 个基线、启动点和 88 个加载点，排除退出后 9 点。16 KiB 页数与占用吻合，首次预警 70、限制 71、严格超过 512 MiB 硬停 88。前两级仅假设，硬保护不变。历史第四、六批字段不足，仍不能校准。

**M0.** Selected fields matched all three profile projections with image input recorded separately. Verified metadata and template blobs only. Non-JSON values and text-only dispatch claims were rejected. Eleven task variants exercised the evaluator, with no model scores. The 16 KiB page replay used four baselines, prelaunch and 88 loading points, excluding nine recovery points. First warning, limit and hard stop were 70, 71 and 88. Early thresholds remain hypotheses. The strict compressor growth limit is unchanged and uncalibrated.

**未验。** 实际 Desktop 跨端共用、真实 iLink 收发、原生任务树清空、模型加载与工具闭环、切换及回退均未开展。优先在可证明同宿主且无生产副作用的环境复验。模型与通信迁移须分开授权。DSH PARTIAL、整体 FAIL 不变。

**Open.** No live shared Desktop task, iLink traffic, native task-tree drain, model load, tool round trip, switch or rollback. Next prove same-host identity without production effects. Model use and channel migration require separate authorization. DSH PARTIAL, overall FAIL.

## 2026-12-30 至 31｜第九批 B+ · Round 9 B+

[报告与复验 / Report and reproduction](PACS-ROUND9.md) · 基线 b094ff9。**DSH PARTIAL，整体 FAIL**。先在临时副本逐行复现 R1–R6。加入跨进程撤销、授权修订和保守冻结、读改回读验收、无进展门禁、按模型校验三份投影及有序工具语义判分。Node 224/224，系统 Python 16/16。安装版原生 Host 加替身完成双向任务，控制繁忙与业务锁下均可区分受理、取消和结算。对照组实际复现保留 inbox 后旧项重放。真实控制器、工具全覆盖及跨端均未验。

Reproduced all six on the pinned archive. Added live descriptor revocation, revision checks, task readback, progress limits, per-model projections and ordered tool checks. Node 224/224 and system Python 16/16. One installed host with stubs handled both directions. Retained-item replay reproduced in the control. Production controller, full tools and live channels remain unverified.

仅缓存指定 2B Q4_K_M，流式摘要一致。离线类型回读和六项无权重回收演练通过。两组固定基线十次可用 5788.91–5952.97 MiB、即时 280.53–449.22 MiB，均未准入。真实加载 0 次，未发请求，未重试。15B 只核对公开资料及小型元数据。原服务与保护不变，无生产切换。

Only the verified 2B file was cached. Typed fixtures and six weightless lifecycle drills passed. Ten samples missed both admission limits across two windows. Zero loads, requests or retries. Public 15B research only. No service, guard or deployment changes.

## 2026-12-31｜第十批 B+ · Round 10 B+

[工程报告与复验 / Report and reproduction](PACS-ROUND10.md) · 基线 a1de659。**DSH PARTIAL，整体 FAIL**。附录 11 条旧记录全部匹配。加入分类前封闭、可信绑定、窄许可恢复、提交复核与矛盾留证。同一隔离 DSH 原生循环与两个真实受限工具在双向模拟入口完成读写、更正、停止和恢复。各保留两版，无第三版。另测未知结果、守护异常退出和监听消失。Node 260/260、Python 19/19，120 次本地停止无漏收。生产入口与全局权限仍未验。

All eleven historical observations reproduced. Added early fencing, scoped recovery, commit checks and durable conflict review. One isolated native host ran two tools with both synthetic route orders. Exactly two versions survived each task. Lost acknowledgements and supervisor faults tested. Node 260/260 and Python 19/19. No misses in 120 local stops. Production channels and global enforcement remain open.

30 分钟 45 窗，原策略及离线预算均未通过。两段约 95 秒高频共 1031 点。指定缓存校验一致，正式两组均因余量不足拒绝。加载 0 次，无推理，无运行硬停，无自动重试，窗口关闭。生产应用、通信与保护不变。未实施专用账户或常驻服务。

No admissions in 45 windows under either policy. Two high-rate controls recorded 1,031 points. Cache identity verified. Both formal windows lacked headroom. Zero loads, inference requests, runtime stops or retries. Batch closed. No changes to production, accounts, services or protections.

## 2026-12-31｜第十一批 · Round 11

[工程记录与复验 / Evidence and reproduction](PACS-ROUND11.md) · 基线 b9c5ec2，正式与备用副本、GitHub main 一致，开工守卫通过。**DSH PARTIAL，整体 FAIL。** 合成收件经单一原生宿主完成 10 轮普通文本交互。只生成并回读 v1 和 v2。暂停、恢复、禁发、更正、临时计算、原生子任务与后台结算均有现场证据。控制和替身验证不代表模型、真实微信或整机旁路验收。

The original copies and main matched at entry. Ten synthetic plain-text turns on one native host produced two verified versions. Controls, arithmetic, resumption and native settlement are scoped results. No live messaging, model or whole-system acceptance.

固定基线复现重复领取、错误建单、查询撤权及消息键冲突后仍可写。任务保存与投递分离，旧确认不跨内容版本。丢回执和进程退出均未盲重发。固定 30 句初测 21，修订后 30。另修正短否定与改口。Node 292/292，Python 31/31，失败及跳过 0。历史源码探针仍复现未接通路径的问题。

Reproduced duplicate claims, wrong topic binding, query fencing and writes after key collisions. Separate notification versions and attempts now preserve older acknowledgements. No blind retries after simulated loss. The frozen set improved from 21 to 30 of 30. Node 292 and Python 31 passed with zero skips. Historical bypasses still reproduce.

短演练 17 点在启动者退出后持续采集，重复启动被拒，人工停止和异常后可回读。Codex 退出对照未测，模型加载 0，窗口保持关闭。未改生产，未取得本批可核实的持续远端写入许可，保留本地差异和提交说明。

The short drill recorded 17 detached points and rejected a duplicate start. Stop and fault records verified. No Codex-off comparison or model load. Prior windows stay closed. No production change. Changes remain local pending verified publication authority.

## 2027-01-01｜第十一批提交前复核 · Round 11 pre-commit review

所有者随后授予本仓库 PACS 工程持续提交与推送权限，范围及逐次核验要求已记入[当前状态](../CURRENT-STATE.md)。此授权解除上条记录中的远端写入限制。生产部署、系统权限、真实通信和模型试验边界保持不变。

The owner subsequently granted continuing authority to commit and push PACS engineering work in this repository. [Current state](../CURRENT-STATE.md) records the scope and checks required for each update. This resolves the publication restriction above. Production, system permissions, live communications and model trials retain their existing boundaries.

审查新增四条失败断言。原实现等待选定任务时会漏掉新的明确限制，同一句分别限制两项工作时还可能把两条限制都绑定到同一任务。现将限制写入待澄清任务的检查点，分别处理有明确对象的限制分句。修正后 Node 296/296、Python 31/31、固定语言集 30/30、隔离 DSH 复验通过，模型与真实通信仍未测。

Four additional checks initially failed. Targeted restrictions now update the held checkpoint during clarification. Distinct named restrictions in one message bind separately. Node 296/296, Python 31/31, the frozen set 30/30 and the isolated DSH replay passed. No model or live channel was tested.

## 2027-01-02｜第十二批 · Round 12

[本批证据、上游源码与复验 / Evidence and reproduction](PACS-ROUND12.md) · [Issue #7](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/7) · 两份副本与远端 main 基线 296c281，原守卫通过。中断恢复后重新核对基线、守卫和加载标记。未改生产或系统权限。DSH PARTIAL，整体 FAIL。

Both copies and remote main matched 296c281. The original guard passed. Rechecked base, guard and attempt markers on resumption. No production or permission changes. DSH PARTIAL, conformance FAIL.

先复现宾语和条件禁发穿透、取消暂停误终止、多项更正丢失。按对象和条件识别限制，整组改动或澄清。独立改写首测 5/22，复测 22/22。又修正“写成周报”被当成编辑、否定更正、带代词的分隔条件与宾语禁写。早期慢任务测试把未生成的票误要求为 null，改为断言无票。10 分钟虚拟时钟与两次真实墙钟均未预占写票。

Reproduced preview bypass, false termination and partial edits. Scope restrictions and handle edits together. Frozen rewrites rose from 5/22 to 22/22. Also fixed misclassified drafting, negated edits, split conditions and hidden write prohibitions. A test initially required null for an absent ticket. It now checks absence. Virtual and wall-clock slow work held no early grant.

安装版同一原生宿主读取含冲突的简报、核对出处、生成两版周报。替身流 62.081 秒，16 次查询 P95 和最大 4.073 ms。第三次修订先封闭，再核对两名子任务及后台工作，无第三版。120 次独立本地合成冻结 P95/最大 1.098/1.328 ms，含模拟结算 6.027/6.440 ms，无失败。Node 317/317、Python 36/36，无跳过。原生旧路径、原 30 句及新增 22 句另验。两份材料限定项目和版本后正确引用 3/5 → 3/3，属于程序抽取。

One native host read a conflicting brief and saved two cited versions. The stub stream took 62.081 seconds. Sixteen queries had P95 and maximum 4.073 ms. Two children and a job settled with no v3. Across 120 synthetic local stops, fence P95/max were 1.098/1.328 ms, with settlement 6.027/6.440 ms. No failures. Node 317/317, Python 36/36, no skips. Prior native flow, 30 prior and 22 new phrases separately verified. Programmatic scoped retrieval improved citation accuracy on both packets from 3/5 to 3/3.

独立观察首测因进程时钟原点不同而失败，换共享时钟。无权重沙箱八种故障均无残留进程及监听。后台 shell 无终端输入被拒，显式接入终端后复验重复启动拒绝和人工停止。复审收紧存证后及请求前的保护检查，退出读数不全不得报成功。采样器仍只做观测。历史 0/45 不推断本轮。权重、模板和执行器已核，准备交接时正式两臂未完成，2B 加载 0 次。核对上游构建后暂缓 15B LES 直连，35B 只作接口研究。

The first observer failed across process clock origins. A shared clock fixed it. Eight sandboxed weightless faults left no child or listener. A shell without terminal input failed closed. Explicit TTY drills verified duplicate denial and manual stop. Added checks after evidence writes, before requests and on exit. The sampler remains observation only. No inference from historical 0/45. At handoff preparation the weights, template and runner were checked, neither formal arm was complete and there were zero loads. A build mismatch blocks direct 15B LES adoption. The split 35B remains interface research.

## 2027-01-02 · 第十二批补充实测准备 | Exit-only follow-up

基线 ceb1693。复核旧封存、27 项绑定、关闭状态和两份副本。原结果 no-transition，退出段未测，0/45 在场窗，0 次实载。原路径只检查 Codex 消失且允许在场回退，无法证明 ChatGPT 完全退出。增加[独立退出段](PACS-ROUND12.md)与重新判读，旧入口及标记保持原状。跨会话只评可行性。独立终端保留查询、缩小范围、暂停与终止。观测暂停后须显式继续，保留原段并重新稳定，不拼窗。准入及加载中的暂停按终止收尾。

Base ceb1693. Verified the old seal, 27 pinned files, closure and two copies. No transition, no exit data, 0/45 while present and zero loads. Checking only Codex and allowing an on-arm fallback cannot establish full app exit. Added a separate exit observation and diagnostics, keeping historic records intact. No causal claim. The standalone terminal supports status, narrowing scope, pause and stop. Explicit resume preserves an interrupted observation and begins fresh settling. During admission or inference, pause ends the trial.

同版 9B 历史第 1 至 88 加载点，A 增 1315.53 MiB，I 降 1398.50，压缩增量 636.33，压力仍为 1。保留压缩制动，但这不是 2B 校准。旧在场 181 常规点文件页占 A 比例中位 91.97%。另验 2B 文件摘要、GGUF、模板、单槽与后端参数。峰值分阶段记录 RSS、计费足迹、累计足迹高水位、整机压缩与余量，各项不相加。仍须实测。

Across samples 1 to 88 of a historical 9B load using this runner, A rose 1315.53 MiB, I fell 1398.50 and compression grew 636.33 at pressure level 1. Retain compression protection. This does not calibrate 2B. Median file-backed share of A was 91.97% in the 181 regular samples. Checked weight hash, metadata, template and arguments. Separate sampled RSS, charged footprint, cumulative footprint peak and host measures. Actual 2B peaks remain unknown.

Node 317/317、Python 40/40，两条隔离原生回读通过。独立监督八类故障均无子进程或监听残留，控制器另测七类路径。真实终端完成无权重停止、重开拒绝和封存回读。HTTP 替身首次因测试函数引用自身递归失败，改为保留原引用，复测通过请求、回包及回收。替身结果不计真实额度。本文截止正式交接准备，新增窗口尚无实载证据。以本机独立封存及尝试标记核准后续结论。无生产变更。

Node 317/317 and Python 40/40 passed with two native isolated readbacks. Eight observer faults left no child or listener. Seven additional controller paths checked. A real terminal exercised stop, duplicate rejection and seal verification without weights. The initial HTTP fixture recursed into its own wrapper. Preserving the original reference fixed it. Requests, responses and cleanup passed on the fixture only. At preparation there is no new live model evidence. Verify private seals and markers before reporting outcomes. No production change.
