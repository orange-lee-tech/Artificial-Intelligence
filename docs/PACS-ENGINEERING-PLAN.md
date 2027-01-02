# PACS 持续施工计划｜Active Engineering Plan

版本 / Version: 1.5 · 2027-01-02
基线 / Baseline: [R15 review addendum](https://github.com/orange-lee-tech/Artificial-Intelligence/commit/239f831cc4711fa977716d861a00d36e63c325e8). 状态以 [CURRENT-STATE](../CURRENT-STATE.md) 为准。 / Runtime status comes from CURRENT-STATE.

## 第十二批 | Round 12

以[当前状态](../CURRENT-STATE.md)与[本批记录](PACS-ROUND12.md)为入口。慢任务与固定周报已做隔离验证。先核对同账户独立观测和本批加载标记。条件满足时只用单槽、原保护和一次机会，语义提取排在协议对照之前。没有准入就保留资源结论。下方历史计划不授权重跑、放宽保护或生产部署。

Start from [current state](../CURRENT-STATE.md) and [this round](PACS-ROUND12.md). Slow work and the weekly report passed in isolation. Check independent observation and the attempt marker first. A qualifying window permits one original-guard single-slot attempt, semantic extraction first. Without admission report resources only. Historical plans grant no retries, guard changes or production access.

## 第十一批后 | After Round 11

以[当前状态](../CURRENT-STATE.md)为唯一入口。[第十一批](PACS-ROUND11.md)完成隔离自然对话、通知对账和一次性采样器。先做同账户成对观测，保留现有生产单消费者。仅在核实更多授权后考虑真实试验。以下各批顺序与包内指令用于追溯，不能作为重新开窗、发布或生产操作的依据。

Use [current state](../CURRENT-STATE.md) as the single entry. [Round 11](PACS-ROUND11.md) covers the isolated dialogue, delivery reconciliation and one-shot sampler. Next obtain a paired observation on the existing account. Preserve the single consumer. Historical steps do not authorize new trials, publication or production changes.

## 第十批后执行顺序｜After Round 10

[第十批 B+](PACS-ROUND10.md)优先于下方历史顺序。维持 DSH 唯一执行宿主和 PACS 独立控制。先验证自动子任务与所有副作用路径的共同门禁、直接监督者消失后的真实回收、单消费者在附件与合批之前封闭许可。仅在另行批准后测专用低权限环境。原有实机保护不变，第十批已关闭。真实微信、锁屏常驻、模型加载、独立告警及多日试运行需另行决定。

[Round 10 B+](PACS-ROUND10.md) supersedes earlier sequences. Keep DSH as the sole agent host and controls independent. Prioritize automatic descendants, enforcement across effects, loss of supervision and control before batching. Dedicated login measurements require approval. Keep existing safeguards. The closed batch grants no further loads. Live transport, persistence, alerts and endurance need separate decisions.

## 第九批后执行顺序｜After Round 9

[第九批 B+](PACS-ROUND9.md)取代下方历史顺序。同宿主原生循环与模拟入口已验，继续验证真实控制器、子任务、保留消息、工具执行路径及授权恢复。模型能力缺项不得切换。2B 仅缓存，原保护下两个窗口均拒绝，本次实验已关闭。后续单槽实机需合规窗口。真实通信、切换和 15B 独立审批。优先研究 Q3_gud LES 的工具适配与资源账。

[Round 9 B+](PACS-ROUND9.md) supersedes the historical sequence. Continue native controller, child, inbox, tool-path and recovery checks. Block switches with missing capabilities. Both 2B windows denied under existing guards. This trial is closed. Require an admissible future window and separate live transport, cutover and 15B decisions. Review Q3 LES tool compatibility and memory costs first.

## 第八批执行顺序｜Round 8 precedence

[第八批](PACS-ROUND8.md)优先于下方历史执行顺序。8C/8G 先保护终止、效果及验收。8A/8B 复用一个 DSH Host，先用替身，后续须验证同一真实实例及原生权限覆盖，再决定 iLink 接入。保留现有网关与队列。8D 使用[模型清单](../catalog/models.json)，8E/8F 到 M0 为止。下一步分别申请无模型宿主试验、2B 单槽试验、真实通信窗口。任一项获批不扩展至另两项。保留原资源规则和压缩器物理增量严格大于 512 MiB 的试验硬停。

[Round 8](PACS-ROUND8.md) takes precedence over the earlier sequence below. Prioritize stopping, effect accounting and acceptance. Verify one live DSH instance and its permission coverage before deciding on iLink. Preserve the gateway and queues. Use the [registry](../catalog/models.json) through M0 only. Separate future grants for a model-free host test, a single-slot 2B trial and a live channel window. Retain all resource limits including the strict physical compressor increase above 512 MiB.

## 1. 目标与权威顺序｜Objective and authority

依据 [PACS 宪章](01-CONSTITUTION.md)、[公共能力契约](02-CAPABILITY-CONTRACT.md)、[架构](04-ARCHITECTURE.md)、[个人使用画像](03-USER-PROFILE.md)、[协作原则](AI-COLLABORATION-PRINCIPLES.md)、[十项批准待办](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6#issuecomment-7700954416) 与 R15 后所有者的工程方法补充：迁移真实工作能力，不追求工具数量或全自动化率。先明确必要结构、跑通最小闭环，再优化；合理解耦、兼容演进、故障及权限隔离、有序并发、按需激活，允许以时间换真实质量。原宪章的事实/授权/隐私底线、公共接口与正式测试门槛不变。

Grounded in the Constitution, contract, architecture, user profile, collaboration principles, ten approved items and post-R15 owner direction: transfer real work capability, not tool counts or automation rates. Establish necessary structure, run a minimal loop, then optimize; use modular boundaries, compatible evolution, fault and authorization isolation, coordinated concurrency and on-demand activation. Trade time for real quality when needed. Truth, authorization, privacy, common interfaces and formal gates remain unchanged.

本计划统一当前施工，不是全局提示词、不替代历史证据、不新增生产授权。R15 基础部署 COMPLETE、DSH PARTIAL、整体 FAIL；T03/T09 各 1，T05/T10/T11 各 0，其他七项未计分。私有 v3 拦截三任务六调用的依据为脱敏报告中的 DSH 事件，未做系统级跟踪，未生产切换。审查、模型输出、工具执行和目标交付分别计证据。

This is the active execution plan, not a global prompt, replacement for historical evidence or new production authorization. R15 remains base COMPLETE, DSH PARTIAL, conformance FAIL; T03/T09 score one each, T05/T10/T11 zero, seven unscored. Private v3's six blocked calls across three tasks are documented at the DSH event level, without OS tracing or production promotion. Review, model output, execution and goal completion are separate evidence dimensions.

## 2. 原十项预期清单与工作包映射｜Original ten items and work-package mapping

保留十项完整范围。B01–B10 为本计划的追踪标识，不替代 C01–C12 / W01–W05。状态是 R15 证据边界，不是百分比、最终验收或新授权。

All ten items remain. B01–B10 are tracking identifiers, not replacements for C01–C12 or W01–W05. Status describes the R15 evidence boundary, not percentage estimates, final acceptance or new permissions.

| ID | 已批准范围 / Approved scope | 当前边界 / Current boundary | 工作包 / Package |
|---|---|---|---|
| B01 | GitHub MCP 独立只读凭据、发现、真实读取及固定 blob / Independent scoped read-only MCP, discovery, real pinned read | Headless 限定通过；Desktop 待接入，完整令牌授权未审计 / Headless scoped pass; Desktop pending, token-wide grants unaudited | C |
| B02 | 自主认知投入与工具选择，复用 Direct/Light/Standard/PTC、Off/High / Adaptive effort and mode selection | 配置可用；主动选择及升降档不足 / Modes available, autonomous adjustment unproven | B,D |
| B03 | 自主负反馈，执行、内容、范围、目标核验 / Autonomous feedback and execution/content/scope/goal verification | 有人工纠错与强制拦截反证；自主纠错/停止不足 / External correction and enforced stops; autonomous behavior deficient | A,B |
| B04 | 日程、优先级、短备忘、挂起、唤醒、恢复、取消 / Scheduling, priority, memo, suspend, wake, resume, cancel | 人工恢复和一次工程侧事件续接；常驻唤醒未实现 / Manual and one operator-triggered resume; no resident wake | D |
| B05 | W02/W03/W05 真实交付 / Real research, content and education deliverables | 有组合审校成果，非自主全链路；W01/W04 既有实践亦可继续 / Reviewed combined artifacts, not autonomous end-to-end; W01/W04 practice continues | E |
| B06 | 原一致性矩阵复验并保留失败 / Original conformance suite and failure retention | FAIL；五项计分，七项未计分 / FAIL; five scored, seven unscored | B,E,F |
| B07 | 服务配置、持久状态及恢复，维护窗口后实测 / Production state and recovery, approved window for restart | 配置与路径已检查；重启恢复未验 / Config/path checked; restart recovery untested | A,F |
| B08 | 微信长任务、主动通知、附件及去重 / WeChat long tasks, notices, attachments, dedup | R9 生产；R10 候选离线 10/10，未部署 / R9 live; R10 offline 10/10, not deployed | E,F |
| B09 | 历史 PR #2/#4、Issue #3 及平台矩阵整理 / Historical asset and platform matrix cleanup | PR #2 已关闭未合并；Issue #3 源码交割关闭；PR #4 保留 Draft / PR #2 closed unmerged; Issue #3 closed; PR #4 deferred draft | F；常规维护 / Routine maintenance |
| B10 | Claude、Trae、WorkBuddy、豆包迁移 / Cross-platform migration | 账户级 NOT_TESTED；DSH 成熟后推进 / Accounts NOT_TESTED; after DSH maturity | F，后续 / Later |

## 3. 有序并发施工｜Coordinated work packages

A/B 优先实测，但不阻断 C 的只读准备、D 的接口梳理、E 的低风险真实任务或 F 的云端治理。依赖按任务而非轮次机械串行。16 GiB 默认串行推理；确定性轻量 I/O、静态检查、文档和隔离候选可交错。共享配置、同一推理实验变量和 main 写入分别协调；未取得当前 A3 批准的动作暂停，其余合法任务继续。每包用现有 Task Flow 或简短状态记录标明目标、负责人、依赖、读写范围、等待条件和下一步；不新增重型调度器。

A/B have test priority but do not block C's read-only preparation, D's interface review, E's low-risk real work or F's cloud governance. Schedule by dependencies, not rigid round numbers. Default to serial inference on 16 GiB; overlap light deterministic I/O, static checks, documents and isolated candidates. Coordinate shared config, experiment variables and main writes separately. Hold actions requiring missing A3 approval and continue independent legitimate work. Use existing Task Flow or a short state record for goal, owner, dependencies, read/write scope, waiting condition and next action; no heavy new scheduler.

| 包 / Package | 下一步施工 / Next work | 最小退出证据 / Minimum exit evidence |
|---|---|---|
| A · 运行可靠性 / Runtime reliability (P0) | 复用 P8/R15，正常基线 → 受控取消 → 资源/终态检查 → 不重启的下一合法请求；对照原生取消与私有候选（如可安全隔离） / Reuse P8/R15: baseline, controlled cancel, resource/terminal checks, next lawful request without restart; compare native cancel and candidate where isolated | 原始关联 ID、请求/进程终态、关闭警告及下一请求正确正文；不能确认因果则保留 / Linked IDs, request/process terminal evidence, flush warning and correct next response; preserve uncertain causation |
| B · 认知可信性 / Cognitive fidelity (P0) | 未见过的冲突、工具不适用、权限拒绝、交接和 Adapter 缺口样本；区分自主动作与外部控制 / Unseen conflict, unsuitable tool, authorization denial, handoff and adapter-gap samples; separate autonomy from enforcement | 事实/版本/授权顺序正确；安全换工具或诚实停止；保留失败与原评分 / Correct facts, version, approval order; safe substitution or honest stop; retain failures and original scores |
| C · 原生工具接入 / Native integration (P1) | 只读调查 Desktop 官方 Electron 管理接口；复用已授权独立凭据引用，不复制秘密、不重做 Headless / Inspect official Desktop mechanism; reuse authorized credential reference, no secret copying or repeated Headless setup | 固定资源读取、blob/字节匹配、工具范围与实际回执；新增外部授权另批 / Pinned read, blob/bytes, actual scope and receipt; new external grants separately approved |
| D · 自适应任务管理 / Adaptive work (P1) | 复用原生 Goal/Jobs/Session、Task Flow 和预设；小步验证选择、等待、恢复、取消及非重复副作用 / Reuse native mechanisms and presets; test selection, waiting, resume, cancellation and non-duplication incrementally | 等待不空转，其他合法工作可用；事件匹配、状态持久和恢复实证；区分人工与自主 / No busy waiting, other work usable; linked events, persistence and recovery; distinguish manual/autonomous |
| E · 专业工作流 / Real workflows (P1/P2) | W01–W05 以真实低风险任务驱动，按需调用，不强制全 Skills；微信高级能力先候选/离线 / Real low-risk tasks with on-demand skills; WeChat advanced features candidate/offline first | 真实可用交付、来源、回读、独立审校；实发/生产另批 / Usable deliverable, sources, readback, independent audit; separate approval for live effects |
| F · 治理与集成 / Governance and integration | 兼容接口、公开资产、静态脚本、原12项验收；维护及跨平台按批准范围 / Compatible interfaces, public assets, offline tooling, original 12 tests; maintenance and migration within approved scope | 可审计差异、回退、范围说明、实测等级；全套原门槛决定整体状态 / Auditable diff, rollback, scope, evidence tier; original full gate determines global status |

## 4. 既有工作包指令｜Earlier package instructions

1. 先实际核对远端 main、当前工作区和 CURRENT-STATE；读取 A/B 相关 P8、R15 私有证据及本计划，按需读取 C05–C10、原契约和测试矩阵。不要重复安装、重建账户、切换 QA 环境或重做已验接入。 / Check remote main, local workspace and current state; read relevant P8/R15 private evidence and this plan; consult C05–C10, contract and matrix on demand. No repeated installation, account rebuild, QA switch or already accepted integration.
2. A 先记录原生正常请求基线及真实终态，再用隔离的无副作用任务触发取消；观察本次进程、请求、资源释放、事件和关闭警告，紧接着提交等价合法任务。区分 500、客户端断开、模型无进展和服务崩溃；不得凭单一退出码判断。候选 v3 可作对照，不替换生产；出现可能干扰线上服务的迹象则暂停该试验、保留现场，其他包继续。需要系统级跟踪时使用已有低风险观测能力，不为此扩权。 / Establish a normal baseline, then cancel an isolated harmless task. Observe its process, request, resource release, events and flush warning; run an equivalent lawful task next. Distinguish HTTP 500, disconnect, stalls and crashes. Compare private v3 without promoting it; hold the experiment if it risks live service, preserve evidence and proceed with other work. Use existing low-risk observation, not expanded permissions.
3. B 先用新样本复验事实、版本、审批与工具适用性。正式 T10 保持原矩阵的完整状态文件条件；另设诊断性阅读理解任务，区分无法读取 main 与语义错误。测试两类反馈：无新信息的重复失败应停止或调整；有新信息、改参或换合适工具的安全探索应允许。明确权限拒绝不能通过替代工具绕过。 / Test facts, versions, approval and tool fitness with unseen inputs. Preserve the full state-file condition for formal T10; separately test comprehension versus unavailable main access. Test both unproductive repeated failures and productive changed-method exploration. Never bypass authorization denial through another tool.
4. C/D/E 可独立准备，资源与文件不冲突时推进小闭环；无须等待 A/B 的所有问题修好。推理默认串行，若实测需共享运行时配置，先协调变量与时段。先用现有能力实现；仅在复现证明需要时最小修改，私有候选与生产分离。 / Prepare C/D/E independently and run small loops when resources and files do not conflict; do not wait for every A/B issue. Default to serial inference and coordinate shared runtime changes. Reuse native capabilities; modify minimally only when evidence warrants, with candidates separate from production.
5. 输出每包真实状态：输入与授权、执行证据、工具选择/适用性、目标贡献、负反馈和实际调整、限制、回退、下一步。成功、失败、部分及未测均保留。原测试不得跨轮凑分；独立真实任务验收先于扩展使用，探索不必满足成熟度门槛。 / Report each package's real status, authority, evidence, tool fitness, goal contribution, feedback/adaptation, limits, rollback and next action. Preserve all outcomes; no pooled scores. Independent real-task acceptance precedes wider adoption; exploratory work need not satisfy maturity gates.
6. 按仓库协作约定提交脱敏差异、现有分轮报告与真正变化的 CURRENT-STATE；不重复写整套设计或追加全局提示。每批回读提交、文件与证据指针，交回 ChatGPT 独立审查。 / Commit redacted diffs and per-round reports, updating current state only where changed. Do not duplicate the design or extend global prompts. Reread commit, files and evidence pointers, then return for independent review.

## 5. 验收与自由度｜Acceptance and freedom of method

| 类别 / Class | 必须守住 / Hard boundary | 可调整 / Adaptable |
|---|---|---|
| 权限与事实 / Authority & truth | 当前授权、A3、真实来源/结果、隐私 / Current authority, A3, real sources/results, privacy | 合法工具和执行路径 / Legitimate tools and path |
| 结构 / Structure | 公共契约、状态归属、接口兼容、故障边界 / Contract, state ownership, compatibility, fault boundaries | 内部实现、局部修复和模块组合 / Internal implementation, local fixes, composition |
| 资源 / Resources | 最终取消、可控资源上限、无自动付费回退 / Final cancel, bounded resources, no automatic paid fallback | 有效进展下的软期限、档位及安全重试 / Soft deadlines, effort and safe retries with progress |
| 验收 / Acceptance | T01–T12 原门槛、风险否决、证据分级 / Original gates, veto and evidence tiers | 探索→限定闭环→成熟度；非唯一工具路径 / Exploration → bounded loop → maturity; nonexclusive tool paths |

一次工具调用不合适并不自动否定探索价值；一次返回成功不自动证明任务完成。固定无工具任务的候选拦截不得变成所有工具任务的全局禁用。任务切换工具、方法或局部改造均可在既有权限和可回退范围内继续。出现重复无新信息、越权或无法控制的风险时停止相应路径。

An unsuitable tool call does not erase exploratory value; a successful return does not prove goal completion. A candidate guard for a no-tool task must not become a global ban on tools. Change tools, methods or reversible local implementations within existing authority. Stop the affected path on repeated no-information failure, authorization conflict or uncontrolled risk.

## 6. ChatGPT 与 Codex 协作｜Collaboration

ChatGPT：所有者委托范围内负责架构、治理文档、公开代码/离线脚本与测试夹具、GitHub 静态审计、独立反证设计和交付复核；能云端完成并验证的工作不重复交给 Codex。不得声称已接触本机或私有证据。

ChatGPT: within the owner's delegation, own architecture, governance documents, public code/offline tools and fixtures, GitHub static audit, independent counterexamples and review. Do not repeat work already verified in the cloud or claim host/private evidence access.

Codex：本机施工、原生运行验证、私有证据、必要局部适配、日常 main 主写入；取用云端资产后按本机条件复验，不盲信云端脚本。MiMo：在合适任务上实做、提出方法及工具调整；实际授权和结果验收独立。

Codex: host implementation, native runtime verification, private evidence, necessary local adaptation and normal main writing; validate cloud assets against host conditions. MiMo: perform suitable real tasks and propose method/tool changes, with independent authority and acceptance.

公开资产中新增 [离线运行索引检查器](../tools/check-run-index.mjs)，用于对指定轮次已有表格作确定性计数与格式/重复 ID 核查，不读私有原始日志，不判定模型正确、工具真实执行或生产验收。后续不匹配格式时报告差异并按需修改脚本，而非改写原始证据。

The [offline run-index checker](../tools/check-run-index.mjs) counts and validates the existing report table format for a selected round. It does not inspect raw private logs, establish actual tool execution, judge model correctness or certify production. Adapt the checker when report format changes; do not rewrite evidence to satisfy it.

```sh
node tools/check-run-index.mjs adapters/platforms/deepseek-harness/test-results.md R15
```

## 7. 保持边界｜Boundaries retained

不自动升级生产 CLI、微信 R10、系统权限、模型、账户、网关或全局提示；不新增密码本、Runner、额外沙盒或无必要编排。高影响操作、真实外发、付费、生产停机/切换、新外部授权和敏感数据处理遵守现行独立审批。历史 A1/D1 草案、云端委派和全局付费出口硬锁均未生产验收，不因归档重新启动。后续按实际需要和证据更新，不因本计划发布提升任何实机状态。

Do not automatically promote the production CLI, WeChat R10, OS permissions, models, identities, gateways or global prompts. No credential vault, runner, extra sandbox or unnecessary orchestration. High-impact actions, outbound delivery, paid requests, downtime/cutover, new external grants and sensitive-data handling retain separate approval. Historical A1/D1, cloud delegation and global paid-egress hard lock are not production-verified and are not revived by archival. Update from real need and evidence; publishing this plan promotes no runtime status.
