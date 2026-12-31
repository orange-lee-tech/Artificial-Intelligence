# PACS 第十一批工程记录 | Round 11 engineering record

2026-12-31 · [基线 / Baseline b9c5ec2](https://github.com/orange-lee-tech/Artificial-Intelligence/commit/b9c5ec2d0188d0a4fa2854de4223c0bbc2593ef5) · [当前状态 / Current state](../CURRENT-STATE.md) · **DSH PARTIAL · 整体 FAIL · 未上线 / Isolated only**

## 1　先看成果 | What actually ran

用户问“到哪儿了？”时，阻塞中的替身流没有取消，修订号不变。第二项从“草稿完成”改为“待核对”，第一项仍为“接口已核验”。磁盘只留下两版。插算结果为 4736，恢复两次均回读 v2。终止后“继续”没有复活原任务。

The status question left the blocked stream and revision intact. Only item two changed, from draft complete to pending verification. Both resumptions reread v2. The arithmetic result was 4736. Only two files existed after termination, and a subsequent request to continue did not reopen the task.

[对话夹具](../tools/pacs-dialogue-lab.mjs)交替使用模拟微信和本机入口。下表按实际响应节选，通知列是累计已确认的合成控制回执。直接问答也在收件日志中，未向外发送任何正文。每行均核对同一任务焦点、可见状态、修订、限制、文件摘要、通知身份和流占用。中途增加一轮显式恢复。

The [dialogue fixture](../tools/pacs-dialogue-lab.mjs) alternates synthetic WeChat and local management inputs. Counts show cumulative simulated control acknowledgements. Direct responses are logged separately. No document was transmitted. Checks cover focus, state, revision, restrictions, actual files, notifications and stream occupancy. One explicit resume was added.

| 本人输入摘要 / Request | 实际反馈与依据 / Observed response and evidence | 修订 / Rev | 回执 / ACKs |
|---|---|---:|---:|
| 整理项目简报，先看周报草稿 / Draft a weekly report | 已核验并保留 v1。/ v1 saved and verified | 1 | 2 |
| 到哪儿了？ / Progress? | v1，流计数仍为 33 / Same v1 and 33 stream starts | 1 | 2 |
| 更正第二项，其他不变 / Correct only item two | 旧修订提案拒绝，v2 已核验 / Stale proposal denied, v2 verified | 3 | 4 |
| 先别发，继续整理 / Continue without sending | 不发送正文。/ Body delivery prohibited | 4 | 5 |
| 等一下，先算 128 × 37 / Calculate first | 4736。周报已暂放。/ Parked at v2, slot released | 5 | 6 |
| 接着刚才的 / Resume | 回读 v2，保留禁发 / v2 reread, sending still barred | 6 | 7 |
| 先放放，晚点再说 / Pause | 已暂停，保留 v2 / Paused at v2 | 7 | 8 |
| 恢复刚才的周报 / Resume the report | 再次回读，无重复写入 / Reread without rewriting | 8 | 9 |
| 这份周报算了，做好的留着 / End work, keep drafts | 先受理，三次未结清，第四次确认终止 / Three pending observations before settlement | 9 | 11 |
| 继续 / Continue | 要重新委托一份周报吗？ / Asks about a fresh commission | 9 | 11 |

两版均为 UTF-8 无末尾换行。独立 Python 观察者在宿主退出后、控制库重开后两次检查文件集合、正文及 SHA-256。私有交付件另从现场文件逐字节复制核对，未从答复重建。

Both UTF-8 files lack a trailing newline. An independent Python observer checked names, contents and SHA-256 after host exit and again after restart. Private copies were verified byte for byte against the files.

| 文件 / File | SHA-256 |
|---|---|
| v1 | `2019494799234bff10f110e7972b2d3637eb76be728de11d4129f1243e900b3a` |
| v2 | `ebf2ff513f92878cfd92761afd9919bf14ec9501d909b5947180f96374b05d9f` |

## 2　真实路径与取舍 | Actual path and design choices

旧路径由夹具先决定 `newTopic`、短号、代次或回复，再交给控制器。旧分类仅认识少量固定字串。版本、正文、审批对象和子任务由脚本传入。旧的同人慢消息、游标提前推进、保留消息后唤醒、过早停机通知及误取消新绑定，在固定源码和替身上再次复现。没有观察线上消息，也没有证据说明真实微信发生重复发送。

The former driver supplied topic, binding, version, body, approval and child metadata. Pinned source methods with stubs still reproduced same-sender blocking, early cursor advancement, wake after retained input, premature acknowledgement and cancellation of a replacement. No live messages were inspected. Duplicate WeChat sends were not established.

本批沿用[同一个控制器](../tools/pacs-round10.mjs)，保留原双向脚本验证显式审批和在途 v3 拦截。新路径只给身份令牌、平台消息键、正文。合成适配器预置两个入口属于同一所有者和会话。新对话不填意图、任务号、代次、回复关系或预期结果。显式回复只在独立分支测试中由合成传输提供。没有另建智能体循环或并行微信消费者。

One [controller](../tools/pacs-round10.mjs) remains. The old two-way checks exercise scoped consent and interruption of an in-flight v3. The new conversation supplies only a route token, message key and plain text. The synthetic adapter maps two peers to one owner and thread. No intent, task number, generation, reply or expected result is passed. Additional tests supply explicit reply metadata. There is no second agent loop or channel consumer.

1. **收件 / Intake**　独立 `intake` 可在另一进程提交正文与游标。附件、引用、转发不能授权。收件先持久化，执行门内按序处理待应用项。业务锁及控制写锁被占时，独立进程先存更正和停止，旧票被拒后才放行慢附件。收件库自身写失败不能回已收到。<br>
   A separate process deposits input and cursor before attachment processing. Quoted, forwarded and attachment payloads carry no control authority. Pending input drains before effects. A failed inbox write cannot be acknowledged.
2. **指代 / Binding**　[有限中文规则](../tools/pacs-dialogue.mjs)处理询问、否定、反问、引用、更正、改口、补充、暂停、终止和乘法。身份和会话先过滤，显式绑定取交集。明确对象仅影响目标。多义时冻结候选、用名称澄清。后台暂停不抢前台焦点，已终止代次不能被恢复。<br>
   [Bounded Chinese rules](../tools/pacs-dialogue.mjs) handle common requests, corrections, negation, questions and arithmetic. Identity and thread precede explicit bindings. Ambiguity holds candidates for clarification. Background pauses preserve focus. Closed generations cannot resume.
3. **权限 / Authority**　纯查询不换修订。控制在同一门内撤销旧票，延迟分类期间不能提交。一次性草稿策略仅限指定主体、简报摘要、当前版本、修订和期限，逐行检查允许的更正。先写同步临时文件，记录意图，最后再次检查并独占链接、回读。补充待核对，不能擅自套用旧模板。明确禁发独立于禁写，`simulatePreview` 仅更新本地模拟记录，要求当次本人、端点、修订、版本、摘要及有效期。真实发送器未接通。<br>
   Queries retain revisions. Control invalidates earlier grants before deferred classification. The lab policy pins the owner, source digest, revision, version, expiry and permissible line changes. Staging, intent, final checks, exclusive linking and readback are separate. Additions await review. Body preview is a bound, local simulation only.
4. **交还与恢复 / Yield and resume**　确定性乘法直接求值。替身流在受控退出后才允许下一流，原生工具可并发。恢复重新读取已核验版本、下一步和禁发标记。重启撤销执行许可，未决文件不自动重做。被驳回的高风险权限不能靠“继续”恢复。<br>
   Multiplication is deterministic. One stream yields before another starts. Native tools can overlap. Resume reads the verified draft, next step and restrictions. Restart revokes grants. Ambiguous effects never retry automatically.

## 3　故障复现与修复 | Reproduction and repair

[精确回归](../tools/pacs-round10.test.mjs)先在固定源码归档运行。新增 11 组中 8 组失败，3 个对照通过，退出 1。附件的观察程序单独运行会退出 0。根因是每次 `save` 都创建排队回执，即使只是保存证明。测试只覆盖连续领取和重启，遗漏两者之间的写入。

The [first regression set](../tools/pacs-round10.test.mjs) failed 8 of 11 checks on the pinned archive, exit 1. The observation-only probe returned 0. Every task save recreated the queued receipt, including saves between claim and restart.

| 反例 / Counterexample | 原行为 / Before | 本批实测 / After |
|---|---|---|
| 无事件、查询、重复证明、更早证明 / None, query, duplicate, older | 二次领取 / Second claim F F T T | F F F F，原通知仍在 sending / Original still sending |
| 新话题标志夹带停止 / Stop marked as new | 新建任务，旧票写入 / Created job, old write succeeded | 原任务 stopping，旧票被拒 / Original fenced |
| 同消息键不同正文 / Changed payload | 只报冲突，旧票写入 / Conflict alone, old write succeeded | 存冲突，同一主体会话待核对 / Collision persisted and scoped hold |
| “到哪儿了？” / Progress | 变只读，原票失效 / Lost original permission | 只查证据，原票有效 / Query preserves grant |
| 补充、放放、算了 / Addition, pause, termination | 一律只读 / All read-only | 分别记补充、挂起、结算 / Separate paths |
| 较新证明到达后出现已见旧序异文 / Old sequence contradicts prior observation | 只看最新序号 / Only last sequence compared | 对所有已见序号查重，矛盾待核对 / Full seen-sequence check |
| 文件改名或内容被改 / Artifact drift | 可能沿用旧终态或抛错 / Stale result or exception | 查询及领取前回读，局部 review / Local review before status or claim |
| 已领取后只回退任务库 / Rewind task DB after claim | 消息计数未变化 / Inbox count unchanged | 任务写入序号与收件锚点不符，拒绝打开 / Revision witness rejects rewind |

任务存储、内容版本和投递尝试分别记账。`notices` 绑定通知身份、目标、任务代次、内容版本和尝试。实质变化创建新版本。旧发送转待核对，已确认事实保留。回执必须同时匹配通知、尝试和目标。可信观察者的来源、实例和代次由宿主提供。无权证明第三方平台的恰好一次送达。

Job state, notice versions and transport attempts are distinct. Notice identity, target, generation and attempt bind each acknowledgement. Corrections preserve prior deliveries. An in-flight predecessor requires reconciliation. Observer identity is trusted inside the lab. No guarantee is made about third-party delivery.

- 32 个竞争请求经单宿主串行门只领取一次。两个独立进程退出实验都在写入领取后以 73 退出。模拟平台记录分别 0 和 1，业务文件各 1，通知各领取 1，重启均不重发。迟到确认只更新旧项。正常确认正例、跨任务和跨代拒绝通过。<br>
  Thirty-two competing requests yielded one claim. Two crash drills exited 73 after claiming. Platform writes were zero and one. Each generated one file and one claim. Neither retried. Late acknowledgements cannot confirm a correction.
- [证据记录](../tools/pacs_round11_records.py)按批次及 model、repository、recovery 隔离，独占链接并回读。12 路争用唯一成功，重名失败且原字节不变。第十批同名覆盖的恢复件只登记来源、模式、时间、大小和摘要，仍标恢复件。未重新校验或打开模型。<br>
  [Evidence records](../tools/pacs_round11_records.py) separate batches and purposes. Exclusive publication and readback preserved the original through a collision and a twelve-writer race. The reconstructed historical record retains explicit provenance. No model was opened.

## 4　原生执行边界 | Native execution boundary

[隔离启动](../tools/pacs_round10_host.py)复用[原沙箱](../tools/pacs_round9_host.py)，验证安装版 0.2.2-rc.5 的私有 HOME、白名单和拒绝外部读取、派生进程及网络监听。使用[原生工具](../tools/pacs-round10-host.mjs)与确定性替身。一个 CLI 进程依次跑原双向、普通话语段和丢回执任务。流由测试代码确定性生成，草稿从原生读取返回值和修订形成。只能证明执行链。

The [launcher](../tools/pacs_round10_host.py) reuses the [sandbox](../tools/pacs_round9_host.py) and checks the installed 0.2.2-rc.5 profile. One process ran both historical directions, the dialogue and a lost response. The stub consumes actual native tool output. Only execution logic is validated.

| 边界 / Surface | 实测和限制 / Evidence and limits |
|---|---|
| 原生核心 / Native core | AgentLoop、Session、原生 executor、两种注册工具。guard 核对会话、调用身份和参数，工具体再次消费同一执行对象。/ One-use execution reference checked at guard and tool body. |
| 原生子任务 / Descendants | 受信测试宿主调用 startActivation 及进程内 spawn 自动建两兄弟。流串行，两读工具阻塞重叠，两写均拒。drainDescendants 后均 aborted。未测模型自行委派。/ Two host-initiated siblings, overlapping blocked reads, two denied writes, both aborted. No autonomous delegation. |
| 后台与直调 / Jobs and direct calls | 原生 jobs-local 注册内存任务，跨会话读取拒绝，stopping 后 killed。普通及后台各一次直接调用写工具体均拒绝。/ In-memory native job, cross-session denial, cancellation and two direct-call denials. |
| 文件服务 / File service | sandbox-policy 只读，fs-sandbox 的创建、覆盖、编辑、补丁、移动、删除全部返回 FS_SANDBOX_DENIED。工具写入仅走临时版本门。/ All six default service mutations denied. Lab publication stays separately gated. |
| 禁用 / Disabled | 实验中不注册 shell、通用文件工具、模型可调用的任务委派、后台工具、外部插件、真实通道或推理提供方。/ No general shell, file tools, model-facing delegation, job tools, external plugins, live channels or inference providers. |
| 仅静态或未验 / Static or open | 白名单外调用点只作源码边界判断。任意插件自带 Node 文件调用、显式更宽策略、PTC、其他原生执行器、真实 Desktop 接管、平台交付和断电共同回滚未验。/ Arbitrary plugin code, broader policies, PTC, other executors, Desktop control, live delivery and joint rollback remain open. |

独立固定 30 句，6 类各 5 句。初测 21/30。按错停、漏停、错绑、重复执行、无谓澄清、恢复错误排序，失败分别为 3、2、3、0、0、1。漏停两条都挡住了原票，但错误进入只读。错绑包括后台任务抢焦点。改后同组失败均为 0。再测短否定、改口、首条禁发和提交前收紧。修复后原组属于回归集，不推断开放域或模型准确率。

Thirty held-out phrases were frozen before scoring. Initial failures by category were 3 false interruptions, 2 missed pauses, 3 binding or focus errors, 0 duplicate executions, 0 unnecessary clarifications and 1 resume error. Both missed pauses still blocked old writes. The repaired rules pass the same set. It is now a regression set, with no generalization claim.

仍需追踪的失败包括早期原生插件漏声明 jobs 依赖、一次错误恢复未选中的任务、采样时误将复核点作为下一常规间隔起点。分别补齐注入、限制解除歧义的条件、按常规点计算间隔并复跑。SQLite 仍有实验性警告。

Earlier failures included missing job injection, premature restoration of another task, and measuring the next regular interval from a check point. Corrected and reran each. Node still reports its SQLite experimental warning.

## 5　独立采样 | Independent sampling

[一次性采样器](../tools/pacs_round11_sample.py)在现有账户从独立终端启动。下列命令按需分别使用，`stop` 仅要求本次采样器退出。默认输出在本人主目录下 `.pacs-samples`，子目录独占，结果可重算校验。未封存保留原始记录，不能当作完整结果。

Run the [one-shot sampler](../tools/pacs_round11_sample.py) from an independent terminal on the current account. Use the commands separately. Stop affects only this run. Private, exclusive runs under `.pacs-samples` support re-verification. Incomplete records do not count.

~~~sh
S="$PWD/tools/pacs_round11_sample.py"
/usr/bin/python3 -B "$S" start
/usr/bin/python3 -B "$S" status
/usr/bin/python3 -B "$S" stop
/usr/bin/python3 -B "$S" result
~~~

正式段各 30 分钟，每 10 秒一次，共 181 常规点和 45 个约一秒后复核点。每四个常规点加复核为一窗，最后一点检查连续性。每段另有两组约 95 秒高频，每次采完等 0.14 秒，每四点复查活动。首次保持 Codex 开启约 34 分钟，状态进入 `transition` 才由本人保存工作并退出。等待最多 30 分钟，连续观测不在运行至少 60 秒才进入第二段。其他应用尽量不变。未退出则不造第二段。

Each arm uses 181 regular points over 30 minutes, 45 checks one second after every fourth point and two 95-second high-rate runs. Wait 0.14 seconds between high-rate samples and check activity every fourth point. Keep Codex running until transition at about 34 minutes. Only the owner exits it. The worker requires 60 seconds of observed absence within a 30-minute transition. Keep other apps stable.

A 为 free + purgeable + file-backed，I 为 free + purgeable，不相加。沿用 A ≥ 6400、I > 512 MiB、压力 1、无新增换出、交换增量 ≤ 16、压缩物理增量 ≤ 512 MiB，检查计数回退。只读进程名、足迹和本机监听。按 PID 互斥统计 Codex 与 ChatGPT，共享宿主变动、其他应用变动、推理迹象或睡眠缺口会妨碍成对归因。未读取网关任务库，未识别的推理不能排除，数值通过不授权加载。

A already includes I. The original resource thresholds remain unchanged. PID groups are disjoint. Host, app, inference or timing changes can invalidate comparison. Only process names, footprints and local listener information are sampled. Gateway tasks were excluded. No observation grants model admission.

短演练 `start --drill` 的启动者退出后，17 点父进程均为 1，跨度 4.593 秒。重复启动被拒。主动停止留 2 点，第二点注入采样异常留 1 点，均可回读。虚拟时钟两段各 45 个完整窗口，专测缺口、超时、过早退出和窗口内部计数回退。**真实对照两段均未测。** 没有退出 Codex，没有新增模型窗口。第九、十批关闭记录保持原状。历史第十批 0/45 不能代替本次对照。

The detached drill recorded 17 points over 4.593 seconds after launcher exit. Duplicate launch failed. Manual stop preserved two points and an injected error preserved one. Virtual clocks exercised both 45-window arms and invalid conditions. **Both real arms remain unmeasured.** Prior windows remain closed.

## 6　复验与撤回 | Reproduction and rollback

Node v22.22.3，SQLite 3.53.1，系统 Python 3.9.6。正式套件 292/292、31/31，均退出 0，失败、跳过、取消均 0。原生 CLI、历史探针、无权重租约和固定语言集单列。120 次合成停止的本机封闭中位、P95、最大约 0.655、1.050、1.191 毫秒，含模拟证明结算约 5.612、6.407、7.050 毫秒。无真实平台、网络和模型耗时。

Node v22.22.3 with SQLite 3.53.1 and system Python 3.9.6 passed 292 and 31 tests respectively, exit 0 with no skips. Native, historical, lease and language probes are separate. The 120 local synthetic timings exclude platform, network and model latency.

~~~sh
node --test --test-concurrency=1 tools/*.test.mjs tools/pacs-now/*.test.mjs
/usr/bin/python3 -B -m unittest discover -s tools -p 'test_pacs_round*.py'
/usr/bin/python3 -B tools/pacs_round10_host.py --isolated "$LAB_STOP"
/usr/bin/python3 -B tools/pacs_round10_lease.py --isolated "$LAB_STOP"
/usr/bin/python3 -B tools/pacs_round9_host.py --isolated
node tools/pacs-round8-probe.mjs "$MONITOR" "$CONTROLLER" "$LOOP" "$BRIDGE"
~~~

后四条均退出 0。使用本批专用且尚不存在的停止标记路径，历史四份源码只读并按摘要验证，见[第八批](PACS-ROUND8.md)。无权重租约五项均无残留进程或监听，父进程故障注入按预期退出 73。历史探针通过表示复现旧问题。第十批实验库无生产用户，本批仅使用新建临时库，无旧库原地迁移。

The final four commands also returned 0. Use a fresh private stop path and [pinned historical sources](PACS-ROUND8.md). All five lease drills left no child or listener. The injected parent exit was 73. Passing a historical probe means the flaw reproduced. Use fresh lab stores only. No migration was performed.

撤回可停用隔离入口，复核后仅逆向应用本批补丁。生产无需回滚。继续保留单消费者、人工接管、QQ 暂停和原保护。下一步是同账户有效对照和真实接入前的独立门禁验证。真实模型试验、微信切换、后台常驻及远端发布均需符合各自授权。**不满足无人值守条件。**

Stop using the lab entry point or review and reverse just this patch. Production requires no rollback. Keep the single consumer, local takeover, paused QQ and existing guards. Next obtain a valid paired observation and verify actual effect boundaries. Inference, live transport, persistence and publication require their own authority. **Unattended operation is not accepted.**

### 2027-01-01 提交前补测 | Pre-commit addendum

上文 292 项为初次交付记录。复查另加四项，修复前全部失败。等待“暂停哪一份”时，“周报先别发”或“周报先别写”曾在随后选中月报时丢失。现在限制立即进入周报检查点，选择月报后仍然生效。“周报不发，月报先别写”和“周报先别发给别人，月报先放放”按明确目标分别处理。此分句规则仅覆盖受测的明确限制，不推断复杂复合委托。修订后 Node 296/296、Python 31/31，固定语言集与隔离宿主复验通过。工程版本管理授权见[当前状态](../CURRENT-STATE.md)。

The original 292-test run is preserved above. Four new tests first reproduced lost restrictions during clarification and wrong binding of restrictions across two named tasks. Each targeted limit now survives selection of the other task. The clause rule covers explicit restrictions only. The updated Node suite passed 296/296 and Python passed 31/31. The frozen set and isolated host replay passed. See [current state](../CURRENT-STATE.md) for repository authorization.
