# PACS 第十批 B+ 工程报告｜Round 10 B+ engineering report

2026-12-31 · [固定基线](https://github.com/orange-lee-tech/Artificial-Intelligence/commit/a1de659d52633296ea5e346d68b1ed2e3cf58a8d) · Mac mini M4 16 GiB · macOS 26.2 · **DSH PARTIAL · 整体 FAIL**

## 首页判断｜Four decisions

1. **无模型控制与完整任务在隔离条件下通过。** 模型不可用时可以建单、查询、冻结、撤销、停止及超时回执。替身模型在同一真实 DSH 宿主内通过两个方向的读、写、更正、停止、回读和恢复。两次各留下 v1 和 v2，均无 v3。<br>
   Model-free controls and both synthetic route orders passed. Each task retained exactly two verified versions.
2. **受限工具边界通过，整机无人值守尚未通过。** 本次两个工具受控。原生自动子任务、其他插件、外部副作用、共同回滚与真实 runner 失去直接监督者的恢复都没有同等证明。<br>
   Only two tools were controlled. Automatic agents, plugins, joint rollback and direct supervisor loss with a real runner lack equivalent evidence.
3. **有实测依据判断当前环境难以准入，缺少下调实机门槛的依据。** 30 分钟内原策略与预定离线预算分别通过 0/45。施工客户端仍在运行，用户办公状态未知。未来专用登录环境须重新测量。<br>
   The existing desktop and the offline scenario both missed all 45 windows. A dedicated login needs a new baseline.
4. **MiniCPM5-2B 两组准入均被拒，加载 0 次。** 没有短答、首答耗时、生成速度、峰值或模型工具能力结论。模型未获准入与推理失败分开计数。<br>
   Both admission windows failed. Zero loads and zero answers. Model capability remains unknown.

## 10A–10B　控制优先、封闭许可与结算｜Control and settlement

在基线归档副本复现附录 11 条记录，逐行相同。保留旧测试并加入[精确断言](../tools/pacs-round10.test.mjs)。[旧入口](../tools/pacs-round8.mjs)仅做兼容修正，[新控制器](../tools/pacs-round10.mjs)是独立候选，不串联两套授权。

The fixed archive matched all eleven lines. The older interface retains compatibility fixes. Only the new controller owns task facts in the new lab.

| 输入与故障 / Input | 旧结果 / Before | 新结果 / After |
|---|---|---|
| 已绑定 /stop、停止、/pause / Bound stop or pause | 封闭或暂停 / Held | 维持，预授权和单项审批均无新增效果 / No new effects under either grant type |
| 先停一下 / Pause | 备注后写入 / Wrote | 暂停，可重新核准 / Requires fresh consent |
| 先别写文件，改成查看。以及现在先别动，等我确认 / Ambiguous changes | 预授权可写 / Wrote | 写入冻结，原审批同样作废 / Both grant types frozen |
| 只读，不要写入文件。 / Read only | 冻结 / Held | 维持禁写 / Still blocked |
| /status、底层未绑定 /stop / Status or unbound stop | 查询或拒绝，原许可仍有效 / No revocation | 维持，正例仍可写。上层解析可信绑定后才可提交控制 / Trusted binding required |
| 先证明无效果，再否认终态或收件未清 / Contradiction | stopping 与 stopped-no-effect 同时存在 / Diverged | 兼容接口统一 unknown，新账本统一 review / Unknown or review across all views |

入口由受信适配器持有模拟身份与账号、会话映射。新话题显式建单，自动签发短号、随机内部 ID 和事件序号代次。按回复、短号、代次取交集。裸停止只作用于唯一关联，歧义冻结同一会话候选并列号，无关联反馈 unbound。附件、引用、转发、陌生对象均不能冒充本人。真实适配器如何可信区分新话题和更正仍待验，默认相关未知输入冻结。

The trusted adapter issues synthetic identities. Replies, short IDs and generations must agree. Ambiguity freezes related candidates only. Direct unknown instructions hold writes. New topics require trusted separation from corrections.

收件库在同一事务持久化事件和合成游标，任务库保存唯一任务事实及模拟待发状态。提交和收件按同一收件锁串行化，先消费未应用事件，分类前递增修订并封闭许可。业务写锁独立。控制库写忙时先收件，后续无法取得锁就不发布。收件库自身不可写时不能确认接收，传输层须保留未确认事件。收件尚未持久化的网络消息无法撤回已经越过提交点的效果。

Intake stores each message and cursor together. Publication drains committed events before applying a reservation. Business locks do not own the gate. An unavailable inbox cannot acknowledge delivery. Network messages cannot reverse an earlier commit.

确认由模拟本人在模型外给出，逐次绑定内容、版本、代次、修订、实例和期限。仅持有一次性预占引用才能发布。先在临时文件写入并同步，登记意图，临提交再次检查，独占硬链接创建新版本，回读 SHA-256。落盘后故障保留未知意图，禁止自动重试。已有版本不覆盖。终止后只能新建。没有断电持久性或外部网络动作原子性证明。

The fixture owner confirms exact bytes, version, generation, revision, instance and expiry. A single-use reservation stages synced bytes, journals intent, rechecks access and links a new name exclusively. Unknown results never retry. Power-loss durability is unproven.

观察证明只接受绑定来源、实例与代次。旧序可忽略，无法排序、同序冲突和新矛盾保留证据，查询、结算、待发和重启统一待核对。证明来源由实验内可信调用者持有，未做跨进程身份认证。更换实例后封闭旧许可，未决先对账，再单独确认。恢复旧任务库或卷路径缺失时拒绝。全部证据一同回滚、同用户恶意直接篡改和多主写入仍不支持。

Observer evidence requires the matching source, execution and generation. Only demonstrably older observations are ignored. Conflicts persist across restart. Trust is local. A missing volume or older task snapshot fails closed. Coordinated rollback and malicious local modification are outside scope.

## 10C–10D　真实执行与替身边界｜Native execution

[隔离启动](../tools/pacs_round10_host.py)复用安装版 0.2.2-rc.5 CLI 与原生 AgentLoop、Session、Tools 和 native executor。临时 HOME、独立 profile、白名单插件，启动前验证越界读取、建子进程和监听被拒。生产 Desktop 未改动。模拟微信与 Desktop 进入同一个 CLI PID，各自从空目录建单。模型是确定性流，微信和 Desktop 身份、消息、投递均为合成数据。没有第二套智能体循环。

The installed CLI ran the native loop and executor with private state, an allowlist and probes for file access, network and child creation. Both simulated entries used one process. No second agent runtime was built.

[剧本](../tools/pacs-round10-host.mjs)先模拟模型不可用，核对等待原因和停止受理，再另起正常任务。两方向均从“读取项目简报，整理一份进度草稿”开始。原生读取合成简报，模型从返回消息提出 v1，模拟本人确认后写入。另一入口更正“第 2 项改为待核对，先别写文件”，旧稿被挡。修改参数被拒，重新确认后 v2 将“草稿完成”改为“待核对”。第三版写入临时文件时先暂停再终止。父任务已退出、子任务仍运行时保持 stopping。两者终止且收件为空后才报告已存两版、无未决项。

A separate offline job tested status and cancellation. Each primary job read a brief and proposed a draft. The opposite entry corrected item two and froze publication. After new consent v2 recorded pending review. Parent exit alone left the task stopping until the child drained.

两个方向各派发 2 次读和 6 次写工具。写入顺序为成功、撤回拦截、更正拦截、参数变动拦截、成功、在途停止拦截。宿主退出后由 Python 核对文件名、正文、数量和摘要，另启 [Node 恢复进程](../tools/pacs-round10-recover.mjs)模拟回执失联，然后再次读盘。只恢复投递核对，无新增文件。单独注入链接已创建但应答丢失，真实文件存在，恢复仍待核对。

In each direction six native write dispatches yielded two saves. Revocation, correction, argument drift and in-flight stop blocked four. An independent process checked filenames, contents and hashes before and after recovery. A separate lost acknowledgement left a real file in review.

| 路径 / Path | 实证和边界 / Evidence |
|---|---|
| 原生工具与部分失败 / Native batch | 两项 schema，lab_read 仅合成简报，lab_write 仅私有版本。读批次中一个成功、一个越界拒绝，并发峰值 2 / Two schemas. One read succeeded and one was denied |
| 并发兄弟 / Siblings | 实测原生并发读。未证明任意并行写工具共享全局门禁 / Two concurrent reads. No general parallel-write proof |
| 子任务 / Child | 建单后手工创建真实关联 Agent，验证父先停、子迟退和迟到许可拒绝。自动派生、递归调度未测 / Real manual child drained late. No automatic spawning test |
| PTC、MCP / PTC and MCP | 隔离白名单未加载。各自的调用与外部效果均未测 / Excluded and untested |
| 后台任务 / Background | 未注册常驻项或原生后台调度，迟到工作只覆盖夹具 / Fixture work only |
| 插件直调 / Direct plugins | 实验插件为受信适配器。绕开工具直接调用文件或外部 API 不受账本自动约束，生产须禁用或逐项纳管 / May bypass the ledger. Restrict or mediate each path |
| 真实 Desktop 与微信 / Live clients | 入口替身。原安装版方法探针仍复现保留收件后唤醒、提前报停及误取消新绑定，禁止据此切换生产 / Synthetic only. Installed code still reproduces stale replay and mistaken cancellation |

以 120 个本机已认证合成停止事件计时，均先持有有效预占。收件至冻结完成的中位、P95、最大分别为 0.541、1.163、1.752 ms，至替身观察者最终结算为 5.045、5.937、6.927 ms。漏收 0，越权效果 0。本机 P95 达到 1 秒内目标。未计入微信网络、真实附件和推理延迟。

120 authenticated local stops, zero missed and zero unauthorized effects. Freeze median, P95 and maximum were 0.541, 1.163 and 1.752 ms. Settlement took 5.045, 5.937 and 6.927 ms respectively. No network or model latency included.

## 10E　守护与恢复｜Supervision

[无权重租约演练](../tools/pacs_round10_lease.py)由独立观察者核对直接父子关系、启动标识和随机回环监听，先收一次真实夹具应答。正常关闭、监督父进程异常退出、控制断连、模拟证据路径不可用、心跳失效五例均确认进程及端口消失。父进程退出码 73，子进程在管道 EOF 后自行退出。没有注册系统服务。

Five observed cases covered normal exit, parent exit 73, disconnect, missing storage and heartbeat loss. The cooperative child exited on pipe closure. No persistent service was installed.

另以本批自建无权重子进程复演正常回收、错误启动标识拒绝信号、压缩硬停、监控线程退出、心跳超时、总超时、人工锁存停止和重复标记拒绝。PID 复用只用错误启动标识模拟。首轮观察器未区分 lsof 的文件描述符与 PID，校正后重测。沙箱初版连指定文件都拒绝，改为默认拒绝私有区读取、仅精确放行权重及独立空工作目录。数值演练同步调整派生字段与原始页数据，阈值未改。真实 runner 不具备已证明的自退出租约，不能直接继承替身失联结论。

Separate dummy drills covered signal identity, compression, monitor loss, heartbeat, deadline, manual stop and duplicate start. PID reuse was simulated. The listener parser, sandbox read exception and derived fixture fields were corrected and retested with unchanged thresholds.

## 10F　内存测量与离线预算｜Memory evidence

北京时间 13:30:39 到 14:00:39。独立低频段 1800.016 秒。181 个常规点及 45 个复核点。间隔 9.9906–10.0083 秒，墙钟与单调间隔最大偏差 0.033 秒，未见睡眠缺口，无漏样。每四个常规点加约一秒后第五点，共 45 个互不重叠窗口，末点仅作连续性核验。未见本机已知推理进程冲突或网关运行中任务标记。仅核对进程名、监听、聚合忙闲，不能排除未识别后端。未采集窗口标题、用户文档、聊天或进程私有参数。施工会话存在，办公状态未知。

The low-rate series spans 1800.016 s with 181 regular samples and 45 checks. No gaps or known competing inference. Foreground use is unknown. No private arguments, chat or window titles collected.

现场页 16 KiB，64 页为 1 MiB。I = free + purgeable。A = I + file-backed。A 已包含 I。scheduler 沿用前批估算，16,384 减去 active、inactive、speculative、wired 与压缩器物理占用之和，再加 purgeable 与 file-backed。此列不参与放行。常规点分布如下，单位 MiB，压力为等级，累计计数为页。

16 KiB pages. I includes free and purgeable pages. A includes I and file-backed pages. Scheduler is a historical estimate excluded from admission. MiB except pressure and cumulative page counters.

| 指标 / Metric | 最小 Min | P05 | 中位 Median | P95 | 最大 Max |
|---|---:|---:|---:|---:|---:|
| pressure | 1 | 1 | 1 | 1 | 1 |
| free | 55.94 | 77.34 | 257.19 | 446.17 | 454.86 |
| purgeable | 32.41 | 66.02 | 198.11 | 232.25 | 429.00 |
| filebacked | 3898.86 | 3933.97 | 4121.98 | 5227.72 | 5291.03 |
| immediate | 96.45 | 157.73 | 469.36 | 647.62 | 655.14 |
| available | 4098.73 | 4181.95 | 4720.73 | 5444.94 | 5514.05 |
| scheduler | 4633.12 | 4720.31 | 5263.70 | 5985.11 | 6057.62 |
| wired | 1853.42 | 1876.89 | 1935.95 | 2202.34 | 2252.25 |
| compressor | 1668.23 | 1672.67 | 1929.83 | 1978.34 | 1979.38 |
| swap | 411.75 | 411.75 | 411.75 | 411.75 | 411.75 |
| swapin | 539400 | 539400 | 539419 | 539419 | 539419 |
| swapout | 791346 | 791346 | 791346 | 791346 | 791346 |
| pageout | 215388 | 215388 | 216111 | 216111 | 216111 |
| codex_sum | 2022.86 | 2039.29 | 2211.48 | 2330.06 | 2481.28 |

按五点平均值找最差窗，A 为第 13 窗 13:38:39–13:39:10，均值 4175.53，最低 4098.73。I 为第 4 窗 13:32:39–13:33:10，均值 135.27，最低 98.91。两者并不同时最差。

Lowest five-point means occurred in different windows. A averaged 4175.53 MiB in window 13 and I averaged 135.27 in window 4.

| 五点联合判据 / Joint rules | 前 30 窗拟合段 / Fit | 后 15 窗保留段 / Held out | 合计通过 / Admitted | 拒绝拆分 / Rejected |
|---|---|---|---|---|
| 旧 guard / Original | 0/30 | 0/15 | 0/45 | 仅 A 15，A 与 I 30 / A alone 15, both 30 |
| once.check 数值规则复刻 / Numeric replica | 0/30 | 0/15 | 0/45 | 仅 A 15，A 与 I 30 / A alone 15, both 30 |
| 新增字段与计数检查，原门槛 / Strict validation | 0/30 | 0/15 | 0/45 | 仅 A 15，A 与 I 30 / A alone 15, both 30 |
| 离线情景 A ≥5753 且 I >936 / Offline | 0/30 | 0/15 | 0/45 | 全部双项不足 / Both 45 |

前段原规则仅 A 不足 6，双项不足 24。保留段分别为 9、6。无入选时段。单独保留 A 时仍为 0/45，仅看 I 可达 15/45。第九批十点两项单看均 0/10，本次不沿用旧样本。旧判据与离线情景拒绝原因在 15 窗不同。异常或缺失计数、计数回退由新检查拒绝，旧数值规则未覆盖全部字段。没有根据验证段改参。

Original A alone failed 6 fit and 9 held-out windows with I sufficient. Both failed 24 and 6. No joint admission. No refitting. Invalid data and counter regression are rejected separately.

| 连续高频对照 / High rate | 秒 / 点 / Seconds / points | 间隔 P50 / P95 / 最大秒 / Median / P95 / max s | 最大完成间隔秒 / Max completion gap s | 正常 / 预警 / 限制 / 硬停 / OK / warn / limit / stop |
|---|---|---|---|---|
| 14:00:39 起 | 94.872 / 516 | 0.1687 / 0.2442 / 0.2579 | 0.2581 | 0 / 515 / 1 / 0 |
| 14:02:14 起 | 94.976 / 515 | 0.1690 / 0.2431 / 0.2474 | 0.2467 | 0 / 515 / 0 / 0 |

每次采样后等待 0.14 秒，每四次复核活动边界。两段各 129 次活动检查。压力均 1，交换占用 411.75，累计换出不变。两段 I 最低 246.08 和 316.27。无模型也出现一次限制，不能当作真实加载误停率。采样间隙仍可能漏峰。

Each sample preceded a 0.14 s wait. Both series included 129 boundary checks. Pressure stayed at 1, swap at 411.75 MiB. One limit without inference cannot establish a false-stop rate.

| 独立分段，各 3 点中位 MiB / Three-sample medians | A | I | 压缩器物理 / Physical compressor | wired | Codex 相关进程足迹合计 / Codex footprint sum |
|---|---:|---:|---:|---:|---:|
| 现有环境 / Current | 4492.09 | 368.83 | 1837.47 | 1953.38 | 2232.78 |
| 加入隔离控制 / Control | 4457.27 | 333.23 | 1837.47 | 1954.64 | 2232.85 |
| 再加空闲隔离 DSH / Control plus idle host | 4387.59 | 260.00 | 1837.42 | 1945.83 | 2231.11 |
| 二者退出 / After exit | 4515.44 | 392.59 | 1837.42 | 1959.05 | 2209.73 |

短分段受背景波动和共享页影响，不将差值归因于单个应用，也不能相加推算可释放量。以后若批准专用低权限登录，先复核解锁、卷身份和本机接管，再分别测空登录、控制、空宿主、受控模型和退出恢复。保留相同窗口及高频方法，跨日复测后再决定预算。未新建账户。

These short phases do not identify reclaimable memory. A future dedicated login should repeat empty, control, idle, active and exit phases across days. No accounts were created.

### 预算拆分与撤回｜Budget assumptions

- 只读解析本地 GGUF v3，共 381 张量。1,561,318,368 字节约 1489 MiB，mmap 情景按全量计一次。权重文件页驻留可从按需触页到接近全量，Metal 共享同一物理页不重复计，额外复制、转换归其他开销。file-backed 不是即时可用承诺。<br>
  Charge the full mapped file once. Shared physical pages count once. Actual page residency and extra backend copies are unknown.
- 实际元数据为 42 层、16 个查询头、2 个 KV 头、K/V 各 128 维。计划单槽、全层、K/V f16、上下文 4096，纯 KV 为 42 × 2 × (128 + 128) × 2 × 4096 ÷ 2²⁰ = 168 MiB。4096 可被 32 与 256 整除，按这些粒度不增加 token 数。实际分配对齐、后端填充、图和管理结构仍未知。4096 是 token 数。<br>
  42 layers, two KV heads and two 128-wide vectors give 168 MiB for one f16 slot at 4096 tokens. Both 32 and 256 divide the context. Real allocation overhead is unknown.
- [离线情景](../tools/pacs_round10_budget.py)在采样前固定。权重 1489 + KV 168 + 其他开销 2048 + 系统不可动用 1536 + 监测和退出缓冲 512，故 A ≥5753。即时部分以 KV 168 + 同时申请 256 + 缓冲 512 得 I >936。两者同时满足才计为可选。即时部分是总预算内的分配约束。<br>
  Predeclared A includes weights, KV, 2048 MiB other allocations, 1536 system reserve and 512 response reserve. I covers KV, 256 immediate and 512 reserve within A.
- 其他开销按 1024–3072 MiB 做敏感性分析，涵盖 runner、计算图、128 批和微批、临时及 Metal 缓冲、权重转换和监控。取中间情景时 A 为 5753，两端为 4729、6777。即时突发若为 128–512 则 I 需 >808 至 >1192。此区间为工程假设，缺少实测峰值或可信硬上界。禁止据此放行。<br>
  Varying assumed overhead from 1024 to 3072 moves A from 4729 to 6777. Varying burst demand moves I from 808 to 1192. These scenarios cannot authorize a load.
- 低频 32 秒内 A、I 最大背景恶化约 772、382 MiB。高频 1 秒内最差下降约 134、134 MiB，13 秒内约 152、161 MiB。前者对照心跳，后者对照定向退出等待上限。预留 1536 与 512 在这批无模型样本有余量，真实加载退出时额外增长仍未知。撤回只需停用情景比较，无生产参数可回滚。<br>
  Background declines over 32 seconds reached 772 and 382 MiB. High-rate declines over 1 and 13 seconds were below 135 and 162 MiB. Stop using the comparison to withdraw it.

## 10G　2B 准入和模型状态｜2B admission

复用[指定修订](https://huggingface.co/openbmb/MiniCPM5-2B-GGUF/tree/8ad02b786ab81e33d465e1c80562640c55ab2877)的 Q4_K_M。观测前逐块全量 SHA-256 为 ec2d5801640099e97d8d7e8003ad4d81f336e757811f03a26173dddf386602fd。临窗复核文件身份、大小、时间、设备和 inode。随附 llama-server 1.2.0-dev 构建 3ea58b123，摘要 1e836702a97a48c08b9c98f528d4dbc00062b832cd1d99a3a142fd1f0e3c1407 与已验记录一致。沙箱核对帮助、版本、GGUF 头、不可写及旁路拒读，未复制权重。

The cached file was fully hashed and its identity rechecked. The bundled runner matched its recorded digest. Only metadata, help, version and sandbox probes were exercised.

预定独立回环、禁止网络外连、离线、无预热、mmap、单槽、4096 tokens、每轮最多 192、双线程、批和微批均 128、f16 KV、Jinja、thinking off、无系统工具。原保护为 A ≥6400 且 I >512 MiB，压力 1，无并发推理及新增换出。交换占用较固定基线增长 >16 或压缩物理增量 >512 MiB 拒绝或硬停。I ≤512 或压缩增量 ≥256 预警，I ≤256 或增量 ≥384 限制新负载。硬停优先，计数回退、异常、失联、人工停止均保守退出。心跳上限 1 秒，总时限 95 秒。第七批回放首个预警、限制、硬停依次为 70、71、88。恰好 512 与再多一页、16 与超限均有断言。

The plan used a single isolated loopback slot and 192 output tokens. Admission retained A ≥6400 and I >512. Pressure change, new swap-outs, swap growth over 16 or physical compressor growth over 512 stop work. I at 512 and 256 or growth at 256 and 384 trigger warning and limit. A one-second heartbeat and 95-second deadline remain. Historical replay matched 70/71/88.

两组共用新鲜基线，间隔约一分钟，均四次约十秒间隔加复核。所有点压力 1、交换 411.75 MiB，换出无增长，无已识别并发推理。下表仅列汇总，原始轨迹不上库。

Both five-point windows shared a fresh baseline one minute apart. No competing activity, pressure change or swap-out growth.

| 组 / Group | 本地时间 / Time | A MiB | I MiB | 压缩器 / Compressor MiB | A 通过 / Pass | I 通过 / Pass |
|---|---|---|---|---|---|---|
| 1 | 14:06:01–14:06:32 | 4332.83–4407.58 | 246.36–321.69 | 1836.75–1861.55 | 0/5 | 0/5 |
| 2 | 14:07:33–14:08:05 | 4527.09–4608.70 | 445.69–531.08 | 1870.14–1870.22 | 0/5 | 3/5 |

**拒绝 2 组，实际加载 0，真实推理请求 0，运行硬停 0，人工中止 0，残留 0。** 没有启动前独占标记或 runner 日志。窗口已持久关闭，不复试。短答、成功、失败、派发前拒绝、未知、嵌套多轮和执行次数均未在真实模型上测试。渲染后首包 ≤2000 tokens、首答、吞吐、加载峰值及退出恢复也未验证。替身、原生 Host 和直连模型的证据不得互相替代。

Two denials, zero attempts, requests, runtime stops or residuals. The closed batch cannot retry. No real short answer, tool exchange, nested recall, token count or load metrics.

[同名 Ollama 层清单](https://registry.ollama.ai/v2/openbmb/minicpm5-2b/manifests/q4_K_M)的模型层为 1,561,318,208 字节，摘要 bfb18f3bd98c3fe9d41bb057d7b564de14b5b7f143860e6e8e5f10ae5553005e，短 160 字节，身份不同。仅核对本地保存的公开清单及小型模板，不下载该层。GGUF 内嵌模板 9060 字节，摘要 cc945752db555d60949b16989df4ccfeb52a313d6b4b5c5229dd786e2e9fcf1c。直连文本协议按[固定参考模板](https://huggingface.co/openbmb/MiniCPM5-2B/blob/d51d4c66ed6602a87bb6db31e61f0517e04cac22/chat_template.jinja)构造，未证明与内嵌模板完全等价。标签模板可见 Think 分支，未见 Tools 注入。直连 XML 解析、后端原生工具、Ollama 托管、DSH 消费和微信传输须逐层验收。

The public Ollama layer is 160 bytes shorter with a different digest. No second download. Template equivalence, native parsing, managed inference, DSH and live transport require independent checks.

## 10H–10I　技术跟踪｜Technical review

- [安装版探针](../tools/pacs-round8-probe.mjs)复现 2.4.10 先推进游标及慢处理阻塞。旧探针的 prepare 在保守策略下无法取得预占，改为明确的合成 work，并新增预占非空断言后重新验证。<br>
  The installed monitor still advances its cursor early and blocks. The synthetic pre-reservation probe now requires a valid work item and an explicit nonempty reservation.
- 腾讯固定提交的[收件日志](https://github.com/Tencent/openclaw-weixin/blob/2560efe620427de3c3ceb4a6a4487fe0bab58ea0/src/storage/inbound-journal.ts)、[轮询](https://github.com/Tencent/openclaw-weixin/blob/2560efe620427de3c3ceb4a6a4487fe0bab58ea0/src/monitor/monitor.ts)及[合批器](https://github.com/Tencent/openclaw-weixin/blob/2560efe620427de3c3ceb4a6a4487fe0bab58ea0/src/monitor/inbound-batcher.ts)只读核对。在隔离目录执行源方法，替换账号导入、旧游标读取和消息常量，未启动插件。游标和两事件联合落盘，重开后处理中的一条转 interrupted，另一条 pending 可取，已完成去重。首个同人任务被阻塞时，另一人可先行，同人图片与自然语言暂停合并，最后才处理独立 /stop。合成图片验证排队，未下载真实附件。<br>
  Pinned Tencent journal and batcher methods ran with stub imports. A processing record became interrupted, a pending item survived and completed messages deduplicated. Same-sender media and correction merged ahead of slash stop. No real media access.
- 首选复用单一消费者，条件是把可信收件、冻结和回执放到附件与合批之前，并验证中断对账、无旧项重放和同人控制优先级。上游无法提供这个入口时，才考虑一个轻量传输适配器替换消费者。禁止并行消费，适配器不执行推理。<br>
  Retain one consumer only if intake and control precede attachments and batching. Otherwise evaluate a single replacement transport without inference.
- 实际安装版函数与[候选校验](../tools/pacs_round8_models.py)对照。未知能力阻止切换，false 仅可选 off，off 映射 null 且 high 有效时二者可选，仅声明 off 被拒。安装版 profileOptions 在 off 下省略 reasoning，高档传 high。未发送真实 HTTP，不能由省略推断后端关闭思考。4096/192 下预留 65536 被拒，余量为 −61632。离线改用 512 时压缩触发 3276、保留 624 tokens。未写入生产。<br>
  Unknown capabilities block switches. False permits off, off-null with high permits both, off alone is invalid. The adapter omits reasoning for off. A 65536 reserve failed at 4096/192. An offline 512 reserve produced trigger 3276 and retention 624. No HTTP request or production edits.
- 4B、MiMo 与 15B 本批没有新增加载或性能证据。保留[第九批](PACS-ROUND9.md)的 MLX、LCO-GGUF 与 llama.cpp-omni 调研边界。后续先核对架构、工具解析、专家驻留和临时开销，再议模型实验。<br>
  No new 4B, MiMo or 15B inference evidence. Verify parser, expert residency and transient allocation before any future test.

## 验收、未决项与复验｜Acceptance and reproduction

**已实现并验证** 限定收件、控制、受限版本发布、冲突留证、两入口原生工具、恢复对账、无权重监督和观测。**失败或仍阻塞** 原有不受控路径反例仍存在，实机资源准入失败，全局一致性未通过。**未验证** 真实模型能力、真实微信往返、自动派生树和其他工具、常驻可靠性、日常办公与多日稳定性。

Implemented and verified the limited control, tool, recovery and monitoring paths. Existing bypasses and admission failures remain. No live channels, production reliability or daily-use claims.

开工时正式和备用副本、main 与守卫一致。收尾核对 OpenClaw 2026.6.11 配置摘要、网关回环监听、既有 Desktop、Ollama 0.40.24 进程启动标识、11434 独占监听及驻留列表为空。现有微信消费者和 QQ 暂停安排未改，未查真实消息、登录态或历史队列，未核验真实收发。不改系统账户、登录项、电源、FileVault、模型默认值或生产插件。

Both copies and main matched at entry. Gateway configuration, listener and production Ollama identity were checked. Its resident list was empty. No message, account, login, power, disk encryption or service changes.

**仍需另行决定** 先决定是否安排低权限专用登录环境测量。真实微信迁移、锁屏常驻、独立告警、72 小时及 7 天试运行、其他模型或新加载窗口均须另行批准。本地保留紧急接管。断电、磁盘未解锁、登录或微信失效时无无人恢复承诺。

A dedicated baseline is the next decision. Live migration, locked-screen service, alerts, 72-hour and seven-day trials and further loads require separate decisions. No unattended recovery guarantee after power or login loss.

Node 22.22.3 通过 260/260，系统 Python 3.9.6 通过 19/19，失败及跳过均 0。原生、守护、源码探针与观测单独统计。复验只使用临时目录和无权重夹具，后两条需对应 macOS 安装版与本批专用停止文件路径。无实机模型启动命令。

260 Node and 19 Python tests passed without failures or skips. Native and fault probes are separate. The last two commands need a private stop path. No model launch is included.

~~~sh
node --test --test-concurrency=1 tools/*.test.mjs tools/pacs-now/*.test.mjs
/usr/bin/python3 -B -m unittest discover -s tools -p 'test_pacs_round*.py'
/usr/bin/python3 -B tools/pacs_round10_host.py --isolated "$LAB_STOP"
/usr/bin/python3 -B tools/pacs_round10_lease.py --isolated "$LAB_STOP"
~~~
