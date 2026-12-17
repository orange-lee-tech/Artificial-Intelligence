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
