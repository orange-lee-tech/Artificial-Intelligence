# PACS 微信事件只读调查单｜WeChat incident triage

2026-12-19 · [状态 / State](../CURRENT-STATE.md) · [日志 / Log](PACS-ENGINEERING-LOG.md) · 仅调查，第四批窗口已结束。 / Investigation only. Round 4 is closed.

## 0 · 第一条回报先说现在是否还在运行｜Report live status first

本机 Codex 先只读检查时间、时区和当下状态，优先保留即将消失的状态证据。先给所有者一份简短快报，随后继续独立调查。分开列出相关工作仍在执行、已结束、未来仍可能触发、无法判断。若发现持续高负载、外发或重试，立即说明影响及可选的最小干预，不自行干预。  
Local Codex should record clock, zone and volatile state first. Report active, ended, scheduled and unknown work separately to the owner before continuing. Flag live load, outbound activity or retries promptly with a narrow containment option. Observe only.

- 对照网关会话、运行队列、工具审批、子代理、Jobs、Task Flow、调度器、相关进程树及本地推理槽。优先使用现有无副作用状态接口和日志。按任务关联，不把常驻服务、空闲连接、模型驻留或无模型驻留等同于任务状态。间隔复查，列出覆盖范围与未观测项。 / Correlate gateway sessions, queues, approvals, delegates, jobs, Task Flow, scheduler, processes and inference slots. Use existing passive evidence. Repeat observations and disclose gaps. Service presence and residency alone do not establish work.
- 禁止批准旧命令、执行截图命令、主动推理、重放、补投、外发、清空或压缩会话、暂停或删除定时任务、结束进程、重启或改配置。勿用新会话覆盖原映射。原始证据只留内置私有区，按既有守卫和权限处理。不得读取凭据或发布命令正文、联系人、原始标识和私人路径。 / No approvals, screenshot command execution, inference, replay, delivery, compaction, resets, job edits, termination, restarts or config changes. Protect original session mapping and private evidence. Exclude secrets and identifiers.

## 1 · 定位事件，避免跨会话拼接｜Locate without merging sessions

截图是调查线索，上传日及状态栏时间不代表事发时刻。在已授权微信入口的既有记录中按“查询 Harness 插件与下载地址”的语义和两次审批超时定位，再用 365 条消息、8,200 → 16,008 及随后连续恢复失败交叉确认。先查索引和元数据，只读匹配会话必要片段。缺日期或多匹配时保留候选，不扫全盘或其他聊天。  
Treat the screenshot as a lead, not a timestamp. Match the plugin inventory request and two approval timeouts against the WeChat route, then corroborate with 365 messages, the displayed count change and repeated recovery failures. Narrow by metadata first. Preserve ambiguity and avoid unrelated chats.

建立脱敏时序表，每行包含本地时间及偏移、入口与代理、会话别名、消息/任务/尝试关联、父事件、阶段、结果、证据位置和可信度。核对时间偏差、跨日、日志轮转和缺尾。区分微信显示顺序、网关接收、入队、派发、服务完成、出站排队及终端可见。  
Build a redacted timeline with clock offset, route, actor, aliases, parent, attempt, stage, outcome and evidence locator. Account for skew, rollover and missing tails. Separate display order, ingress, queueing, execution and delivery.

## 2 · 四条证据线｜Four evidence tracks

**A 停止语义。** 分别找出终止、暂停、核实后台三次意图的入站证据。查实际插件版本与路由顺序，是否命中确定性控制、进入普通对话、排队或丢失。核实取消目标、下游传播、确认回执和最后一次相关派发。停止后出现的消息按旧输出迟到、新消息触发、自动重试、重复投递或未知分类。缺少接收证据时不得宣称忽略指令。  
**A Stop semantics.** Trace the three stop, pause and verification messages individually. Establish plugin version, routing before or after model work, queueing, cancellation scope, propagation, acknowledgement and last dispatch. Distinguish late output from new turns, retries and duplicates. Missing ingress cannot prove disregard.

**B 查询与审批。** 按两个独立审批别名分别核对提议、工具种类、策略命中、到期、执行入口、进程与回执。检查是否出现替代调用、摘要或衍生请求。核对已有插件清单、安装元数据或已授权查询入口是否足以答题，以及为何出现命令路径。不得从应用内置目录的名称推定已安装、已启用或官方来源。  
**B Query and approval.** Trace each proposal, policy, expiry, execution entry and result. Check alternate attempts. Inspect whether existing inventory or permitted metadata could answer the question. Bundled names do not establish installation, activation or provenance.

**C 溢出和压缩。** 分别核对微信当时的代理、工作区、服务版本、模型、实际槽位、上下文声明、请求输出上限、有效预留和阈值。区分预检拒绝、服务端溢出、摘要调用、摘要写入、会话映射与任务恢复。核对前后计数单位、统计对象、重新注入、摘要长度、近期消息及工具配对。逐次判断是否真的尝试压缩，是否同一批记录、是否出现无进展重入。不要直接采用截图的 20,000 参数。默认代理第四批的摘要被试验脚本拦截，不能代替微信现场证据。  
**C Overflow and compaction.** Reconstruct the actual WeChat profile and effective capacity. Separate precheck, backend overflow, summary inference, persistence, mapping and resumption. Verify units, scope, reinjection and tool pairing behind both counters. Identify distinct attempts and no-progress reentry. Do not apply a generic reserve hint or infer production behavior from the blocked lab summary.

**D 小时任务。** 独立核查用途、启用状态、最近和下次运行、计数器定义及重置规则、可证失败区间、生成与投递分别的结果、重试方式、目标渠道别名和资源重叠。只有匹配的路由、任务、时间及请求证据才能关联微信事故。禁止把连续错误计数直接解释成微信消息数。  
**D Scheduled work.** Verify purpose, enabled state, recent and next runs, counter semantics, resets, failure interval, generation versus delivery, retries, route alias and overlap. Link to the incident only with corroborated identity and timing. Counter values are not message counts.

## 3 · 交付｜Deliverables

先在本机私有区保留最小必要索引与来源指纹。向所有者交付当前状态、逐事件时间线、各假设支持与反证、尚缺证据、最小修复建议及验证方法。无法证实写未知。按仓库约定只向工程日志追加脱敏结论并回读，原始内容不得出机。若确实缺少安全的公开摘要，仅本地交付。此单不授权生产施工。  
Keep minimal private provenance locally. Deliver live status, timeline, supporting and conflicting evidence, gaps, narrow remediation options and validation methods. Use unknown where needed. Append only safe findings to the engineering log under the writing agreement and verify by rereading. If no safe summary is possible, deliver locally only. No production changes.
