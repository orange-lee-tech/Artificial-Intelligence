# PACS 第十二批 · 周报与慢任务 | Round 12 · Weekly report and slow work

2027-01-02 · [基线 / Base](https://github.com/orange-lee-tech/Artificial-Intelligence/commit/296c281b68ffd3740742cf36bbb8d9b89f3df02a) · [反例 / Issue #7](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/7) · [当前状态 / Current state](../CURRENT-STATE.md)

## 实际交付 | Observed delivery

在安装版 0.2.2-rc.5 的同一个隔离 DSH 原生循环运行[周报](../tools/pacs-weekly-lab.mjs)。两次独立墙钟演练中，替身持有一个流 62.124 和 62.081 秒，控制器可以同时接收输入。以下取第二次。收件来源、审批者、推理流和回执均为合成。实际调用原生读写工具，在临时目录写入并回读两版，重开后再验。没向任何人发送正文。

One isolated native DSH loop held a single stub stream for 62.124 and 62.081 seconds in two separate runs. Intake, approval, generation and acknowledgements were synthetic. The native tools actually read and wrote temporary files. An independent observer verified them before and after reopening. Below is the second run. No outbound delivery.

| 相对时间 / Elapsed | 输入或证据 / Input or evidence | 实际响应 / Observed |
|---|---|---|
| 0 s | 请整理项目简报，起草周报，列出本周变化、待核实事项和来源行，先别发。 / Changes, uncertainty and sources, no sending | 已记下任务。尚无已核验的草稿。不发送正文。等执行端就绪后读取资料。 / Accepted, awaiting connection |
| 1.03 s | 到哪儿了？ / Progress? | 执行端仍在处理，尚未返回结果。尚无已核验的草稿。不发送正文。等结果返回后核对来源。另附证据时间。 / Working without a result, with timestamp |
| 30.04 s | 首次等待提醒 / First reminder | 没有虚构产物或完成比例。 / No asserted output or percentage |
| 62.1 s | 只读提案、合成审批、原生写入 / Proposal, synthetic consent, native write | v1 仅保留 A7、A8、A1。 / Three current citations |
| 62.12 s | 第二项改为订单导出待复审。等一下，先替我算一下 128 × 37。 / Edit item two, then calculate | 4736。周报已暂放。已核验并保留 v1。不发送正文。等你说继续。 / Parked at v1 |
| 62.14 s | 继续、暂停、恢复、再次确认 / Resume, pause, resume and confirm | v2 第二项注明本人更正，保留原记录 A8。 / Owner correction with provenance |
| 62.16 s | 要求第三次修订后说“这份周报算了，做好的留着。” / Stop before v3 | 已收到终止要求，正核对在途操作。前三次仍未结清。 / Fenced, three pending checks |
| 62.17 s | 两名原生子任务已中止，后台任务已终止 / Descendants and job ended | 已终止。已核验并保留 v2。不发送正文。随后“继续”未复活。 / Settled, v1 and v2 only |

[控制器](../tools/pacs-round10.mjs)沿用收件、任务及版本账本。在原任务内记录连接、工作、提案摘要、时间及失联。未接通仍按约 60 秒超时。可信宿主更新心跳，查询与回执不续命。等待提醒在 30 秒后合并，同状态已确认时每 120 秒至多一次。10 分钟可控时钟实测为第 30、150、270、390、510 秒。失联后拒绝迟到结果，未知回执不自动重投。任务反馈不能代替模型安全监督。

The existing controller tracks connection, work, proposal digest, time and loss of contact in the existing job. Connection still expires after about 60 seconds. Only host evidence refreshes liveness. A virtual ten-minute wait generated reminders at 30, 150, 270, 390 and 510 seconds. Stale results and blind retries were denied. Model safety has an independent clock.

慢任务不预占写票。合成所有者核对资料、版本、修订和预期正文后，逐版另授十秒单次范围。未确认、正文变化或超时均不能落盘。暂停、禁写或撤销后，普通确认不能覆盖限制，合成所有者须显式指明本次例外。模型和工具均无确认权。两个临时库无原地迁移。该通路仅供实验，失联的实际执行结算仍须人工核查。

The fixture owner issues a separate ten-second grant per version only at the effect boundary. An expired, modified or unapproved proposal cannot publish. Scoped fixture exceptions after pause or revocation require explicit consent. A model or tool has no approval authority. These disposable stores use fresh schemas. Live reconciliation is unverified.

第二次墙钟运行 16 次主动查询，本机中位 1.687 ms，P95 与最大均 4.073 ms，无失败。终止冻结 0.751 ms，冻结返回到第 4 次观察约 5.5 ms。另做 120 次独立合成停止，见[工程日志](PACS-ENGINEERING-LOG.md)。不含网络、真实用户或模型时延。

The second run had 16 queries, median 1.687 ms, P95 and maximum 4.073 ms, zero failures. Local fencing took 0.751 ms. The fourth observation followed about 5.5 ms later. See the log for 120 separate synthetic stops. Network, live user and model latencies are excluded.

## 反例与检索 | Counterexamples and retrieval

[失败断言](../tools/pacs-language.test.mjs)先在基线上跑出 4 个失败和 1 个正对照。带宾语和条件的禁发曾取得模拟预览，取消暂停变终止，两个更正只执行一个。现在分句识别约束与对象，修改整体解析，歧义时封闭关联任务并澄清。另复现“先别把周报写进文件，继续查”漏禁写并修复。独立冻结 22 句，基线 5/22，修复后同组 22/22。8 条明确禁发的周报中违规模拟预览从 6 降至 0。原 30 句亦复验。新规则曾误解“写成周报”，又漏掉否定更正与分隔条件，复测后纳入回归。规则覆盖范围有限。

Four regressions and one positive control ran on the base first. Two restrictions allowed simulated previews, undoing pause stopped the task, and only one edit survived. Bind conditions to objects, accept edits together and hold ambiguous tasks. A separate case caught a preposed object hiding a write prohibition. The frozen set went from 5/22 to 22/22. Six of eight prohibited previews passed before repair, none after. The prior 30 were also checked. Initial fixes mishandled drafting, negation and split conditions. Reused cases cannot establish generalization.

[两组合成资料](../tools/pacs-weekly.json)与[独立答案](../tools/pacs-weekly-key.json)先封存。隔离宿主不加载答案。[离线对照](../tools/pacs-weekly.mjs)每组每臂 31 次。两组均覆盖 3/3，原始词法抽取引用正确 3/5，旧版与他项各混入 1 条，无当期依据 2 条。固定抽取器后只限定项目与有效版本，结果为 3/3，污染 0。再加结构和来源回读，结果不变，资料漂移时能拒绝。合成任务分别隔离，未测真实多租户。评分要求原文逐字匹配，不能评价同义改写。两组对照都无人纠正，交互演练有一次指定更正。

Two independent synthetic packets and keys were frozen. Keys are excluded from the native host. Each offline arm ran 31 times per packet. Raw lexical extraction covered all three facts with 3/5 valid citations including one obsolete and one unrelated row. Scoping alone recovered 3/3 and removed both. Structural validation and rereading rejected drift. Exact quotation scoring excludes paraphrases. No human edits in the comparison. One scripted correction in the interactive task. No live multi-tenant evidence.

## 独立观察与保护 | Observation and protection

[原采样器](../tools/pacs_round11_sample.py)只观察，增加前台变化标记和持久化后反馈。只比较应用句柄，不保存名称。内嵌 Codex 与 ChatGPT 一同退出时不得单独归因。[逐窗分析](../tools/pacs_round12_analysis.py)区分完整性、A、I、压力、交换、压缩、活动与留出段。第十批复算 A 连续 45 窗不足，I 有 30 窗不足。前 30 窗仅 A 不足 6 窗，两项不足 24 窗。后 15 窗分别为 9 和 6。两种策略均 0/45，不构成本轮样本。没有真实推理标签，无法判断误拒率。

The observation-only sampler compares foreground handles in memory. Joint host exit confounds attribution. Window analysis separates missing data, A, I, pressure, swap, compression, activity and holdout. In historical data all 45 windows missed A and 30 also missed I. A-only versus joint shortfalls split 6/24 in the first 30 and 9/6 in the last 15. Neither policy passed a window. No current exit benefit or error rate follows.

2B 文件约 1489 MiB，4096 上下文单槽 f16 KV 有效载荷 168 MiB。图、临时缓冲及额外常驻共 2048 MiB、系统 1536、即时突发 256 和回收 512 均为预算假设。I 已包含在 A 内。候选 A ≥5753、I >936 仅回放。首轮 A ≥6400、I >512、压力 1、无新增换出、交换增量 ≤16、压缩增量 ≤512 MiB 不变。无实测峰值支持降门槛。若后续确有长输入峰值，优先单独验证微批大小。

Weight bytes approximate 1489 MiB, f16 KV payload 168 MiB for 4096 tokens. Graph, scratch and extra resident 2048 MiB, system 1536, immediate burst 256 and recovery 512 are assumptions. I is part of A. The 5753/936 scenario is replay only. Keep A ≥6400, I >512, pressure 1, zero new swap-outs, swap growth ≤16 and compressor growth ≤512 MiB. No measured peak supports changing admission. Isolate microbatch size first if prefill proves limiting.

[一次性租约](../tools/pacs_round12_lease.py)在 exec 前校验子进程出生标记和独立观察者。首轮失败暴露系统 Python 3.9 进程间计时原点不同，现改用共享单调时钟。[无权重演练](../tools/pacs_round12_drill.py)覆盖父进程退出、观察者退出、断连、人工停止、时间上限、心跳过期、存证失败及子进程异常。每项检查进程和回环监听。人工停止采样、重复启动和旧版保护故障另测。以上均不能证明实载后端回收。

The lease pins a child and observer before exec. A first failure exposed process-relative time origins on the installed Python 3.9. The replacement uses a shared monotonic clock. Eight sandboxed weightless drills verified process and listener cleanup across owner, observer, channel, stop, timeout, heartbeat, storage and child failure. Sampling stop, duplicate launch and earlier protection drills were separate. Loaded-runner cleanup remains unverified.

真实对照和 2B 结果以本机本批封存记录为准，本文截止交接准备时两臂尚未完成，加载 0 次。只读语义首题取第二组，先留原答和解析，再独立评分。未打通禁网 DSH 到真实服务；直连、回放及原生任务须分别报告。旧窗口继续关闭。严禁据本文或采样结果自动开启实验。

At this checkpoint no formal arm is complete and zero loads have occurred. The local sealed record governs later outcomes. The second packet comes first, saving raw output and parsing before independent grading. Separate direct inference, replay and native evidence. The network-denied host has no verified live provider. Earlier batches stay closed. Neither this document nor samples grant execution.

~~~sh
node --test --test-concurrency=1 tools/*.test.mjs tools/pacs-now/*.test.mjs
/usr/bin/python3 -B -m unittest discover -s tools -p 'test_pacs_round*.py'
/usr/bin/python3 -B tools/pacs_round10_host.py --isolated "$LAB_STOP"
/usr/bin/python3 -B tools/pacs_round10_host.py --weekly "$LAB_STOP"
/usr/bin/python3 -B tools/pacs_round12_drill.py --isolated "$LAB_STOP"
~~~

`LAB_STOP` 指向本次新建私有目录中尚不存在的停止文件。上述实机演练要求已核验的 macOS 环境。撤回时停用隔离入口，复核后仅逆向应用本次差异，生产无需回滚。

Use an absent stop file under a fresh private directory on the verified macOS host. Disable the lab and review a scoped reversal to roll back. Production needs no rollback.

## 12E　专用后端能否直接供 DSH 使用 | Serving DSH

**结论**　保留一个 DSH 和一个推理槽。MiniCPM5-15B LES 在指定修订缺少可直接接入的标准聊天服务构建目标。Qwen4-35B 分拆版有可复查的 MLX 接口，值得优先做离线协议核对。两者均未在本机编译、下载权重、加载、测速或验收。先看 2B 是否真实完成任务，仅当材料、权限、模板与工具均正确而能力仍稳定不足时，再提大模型实测决策。

**Decision** Keep one DSH host and one inference slot. The pinned 15B LES build lacks a direct standard chat server target. The 35B split has a plausible MLX interface for offline protocol review. Neither was built, downloaded, loaded or benchmarked locally. Revisit larger trials only after isolating repeatable capability failures on actual 2B tasks with correct evidence, permissions, templates and tools.

**本机契约**　只读核对 Desktop 0.2.2-rc.5 内 `dsh-llm-pi-ai` 和 `pi-ai` 1.3.0。沿用[现有接口类型](../catalog/models.json#L8-L17)，隔离配置可指定独立回环 `baseURL`、`openai-completions` 和模型清单。客户端按索引或 ID 合并 SSE 工具参数，回填 `tool_call_id`，传递取消信号。[声明](https://github.com/deepseek-ai/deepseek-harness/blob/9c2670d3bce5275e0d1610272958121af87787bb/packages/llm/llm-pi-ai/README.md#L107-L123)、[取消](https://github.com/deepseek-ai/deepseek-harness/blob/9c2670d3bce5275e0d1610272958121af87787bb/packages/llm/llm-pi-ai/src/adapter.ts#L433-L483)、[工具参数](https://github.com/deepseek-ai/deepseek-harness/blob/9c2670d3bce5275e0d1610272958121af87787bb/packages/llm/llm-pi-ai/src/stream.ts#L207-L231)均可追溯。现有[隔离启动器](../tools/pacs_round9_host.py#L13-L23)禁网，替身通过不能证明这一链路已连通。

**Local contract** Desktop 0.2.2-rc.5 bundles the configurable Chat Completions adapter and pi-ai 1.3.0. The client correlates streaming calls by index or ID, sends tool results by ID and propagates cancellation. The existing network-denied fixture provides no live endpoint evidence.

**15B 构建阻断**　[Mac 客户端](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/app/macos/README.md#L3-L9)要求 arm64、macOS 26、Swift 6.3，走进程内静态库。虽然[服务说明](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/README.md#L334-L343)列出 `llama-server`，[源码](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/server.cpp#L6659-L6663)也注册了 `/v1/chat/completions`，[构建清单](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/CMakeLists.txt#L5-L86)只定义静态上下文库和 Omni、TTS 两个服务，未把该路由源文件编入两者。读取时的[新修订](https://github.com/tc-mb/llama.cpp-omni/blob/b5e1247118f8eef43e0f105c6cced9a142d93231/tools/server/CMakeLists.txt#L5-L86)亦同。实际 [Omni 流接口](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/server-omni.cpp#L317-L352)沿用多模态布局，[加载器](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/omni/omni.cpp#L6301-L6335)要求音频 APM。其 [SSE 解码](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/server-omni.cpp#L494-L501)与 [break](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/server-omni.cpp#L544-L556)共用同一互斥锁，后者可能等解码退出才发出音频中断。通用上下文的[队首取消](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/server-queue.cpp#L434-L450)与[按任务释放](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/server-context.cpp#L2126-L2135)也不能证明该服务能即时中断。

**15B build blocker** The Apple client runs in process. The server README and a route in a separate source file conflict with the build graph. Both checked revisions build the context library and Omni and TTS servers without that Chat Completions source. Omni also needs the audio module. Its HTTP break handler can wait behind decoding on the same mutex. Queued cancellation and slot release in the generic context do not establish prompt interruption in Omni.

**15B 已证与未证**　[Q3_gud 模型卡](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-Q3_gud-LCO-GGUF/blob/14ca103cf45a13b7d4bc0be0bf1958e907a40821/README.md#L47-L59)指定专用运行时，6,819,610,624 字节约 6.35 GiB。[主模型](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/server-context.cpp#L904-L911)经[参数转换](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/common/common.cpp#L1538-L1543)接收专家设置，[清零](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/tools/server/server-context.cpp#L941-L948)针对草稿。[默认](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/common/common.h#L503-L507)槽数为零，按文件映射。[非零槽](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/src/llama-model.cpp#L1330-L1389)须检查 `les.moe.layout`，[共享槽](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/src/llama-model.cpp#L1403-L1435)至少容纳单层 top-k。另计非专家常驻、[逐层解码与预取窗口](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/src/models/minicpm5-moe.cpp#L45-L88)、KV、图及中转缓冲。[训练预测器](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/src/models/minicpm5-moe.cpp#L275-L287)默认关闭，打开须有内嵌张量，仅影响预取。应回读真实槽位、[窗口回退](https://github.com/tc-mb/llama.cpp-omni/blob/3bfa2df0a0eef03b051ac15ebe205e7edcbc4d28/src/llama-moe-slot.cpp#L1199-L1217)、预测器及 I/O 记录。卡片称已内嵌，另列文件不可重复计费。[普通 GGUF 文档](https://github.com/OpenBMB/MiniCPM/blob/29148046773a8a083a690323479c9636fbdffc4e/docs/deployment/minicpm5-15b-a2.5b/llama_cpp.md#L107-L140)指向[独立 XML 解析分支](https://github.com/tc-mb/llama.cpp/blob/37e3e15813a1b4ce3d40e519e11e3acecc4ca075/common/chat.cpp#L1514-L1519)。尚未证明一个 Mac 可执行文件同时支持 LCO、该工具模板、流式回执和取消回收。

**15B evidence** Main-model parameters reach the loader. Draft overrides apply separately. Zero slots map the packed layout. Streaming requires layout checks and a bank at least as large as the per-layer expert selection. Budget the resident prefix, shared bank, per-layer windows, KV, graph and staging separately. Verify actual cache binding and predictor use before counting memory. The specialized XML parser lives on another branch. No verified Mac binary combines this LCO path, tool template, streaming and release.

**35B 接口可行，行为待验**　固定 LookAtMyQuant [0.8.14](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/pyproject.toml#L7-L10)。[识别分拆格式](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/runtime.py#L221-L231)后由 [MLX](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/qwen4/model.py#L2731-L2768)读冷热专家，[并发为一](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L1276-L1297)。有 [Chat Completions](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L2004-L2008)、[工具模板](https://huggingface.co/shinmegamiboson/Qwen4-35B-A3B-LookAtMyQuant-3.5-17.1GB/blob/80a08ecdc5c7cd0e95bac145ce3d8f6a14d69f04/chat_template.jinja#L126-L163)和[带索引的 SSE](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L2294-L2328)。[解析器](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L939-L967)先按 JSON 猜参数类型，未加引号的 `123` 可能从字符串变成数值，须用声明类型、调用 ID 和多轮回执验收。DSH 省略思考字段时，[服务默认](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L2589-L2597)的 medium 会[映射到 high](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L151-L172)。输出上限由[请求优先](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L112-L124)，不能只看服务默认值。[断连检查](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L1628-L1654)在产出块间隔超过两秒才轮询，也可由写失败触发。生成器关闭、[释放并发名额](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L2057-L2071)均依赖执行返回，预填充或冷读卡住时无两秒上界。[保活注释](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/server.py#L2280-L2285)不算首字或监督心跳。

**35B protocol candidate** The MLX split loader and single-stream Chat Completions path expose indexed tool calls. Test string coercion, ID round trips, effective thinking and output limits. An omitted effort can resolve to high. Polling after generated chunks and write failures can detect disconnects, but neither bounds blocked prefill or disk waits. Verify generator closure and slot reuse. Keepalives prove no generated answer or safety heartbeat.

**内存与读盘**　[3.5 + 17.1 分拆清单](https://huggingface.co/shinmegamiboson/Qwen4-35B-A3B-LookAtMyQuant-3.5-17.1GB/blob/80a08ecdc5c7cd0e95bac145ce3d8f6a14d69f04/manifest.json#L70-L104)列磁盘 19.93 GB、常驻权重约 2.79 GB、644 热专家与 9,596 冷专家。另计[冷缓存](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_cuda/qwen4/codec.py#L769-L804)、KV、模板缓存和临时分配。[发布方 v0.6.2 对照](https://huggingface.co/shinmegamiboson/Qwen4-35B-A3B-LookAtMyQuant-3.5-17.1GB/blob/80a08ecdc5c7cd0e95bac145ce3d8f6a14d69f04/README.md#L46-L64)中 stock 在 M5 Max 上为 3.08 GB Metal 峰值、3.25 GB RSS、9.8 token/s，两类内存不相加。按 195.4 MB/token 推算约 1.91 GB/s 逻辑冷读。fast 将读量减至 78.1 MB/token，题集均分由 83.50% 降至 71.99%。[当前加速分支](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_mlx/qwen4/model.py#L2928-L2944)显式排除 split，不能移用整模速度。[运行时代码](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/LICENSE#L1-L9)标 MIT，分拆卡未标独立许可，模型授权须另核。

**Memory and storage** The compact split occupies 19.93 GB on disk. Budget hot weights, the cold LRU, KV, prompt snapshots and temporary allocations. M5 Max memory measures overlap. The stock rate implies about 1.91 GB/s of logical cold reads. The faster router loses benchmark accuracy. Whole-model fast paths and release measurements cannot predict this M4. The runtime license does not establish rights to the split weights.

**验证边界**　参考 [ACL 2024](https://aclanthology.org/2024.acl-long.678/) 的复用与连续读思路，后续只在另获授权的真实任务中分开记[逻辑读量](https://github.com/ShinMegamiBoson/lookatmyquant/blob/6d20b8939557bb0fba8fbeffd49f2e03d78d960b/runtime_cuda/qwen4/unified_lru.py#L291-L316)、实际设备读量、缓存命中、冷暖首个可用结果、读等待 P95/最大值、最长无解释等待、冻结至停止和槽位可重用时延。读取放大须在同一时段按物理读量与有效逻辑载荷计算，另标系统背景和缓存。当前这些值均未知。禁止由文件大小或外机成绩放宽保护。

**Verification boundary** Compare useful payload and physical reads over the same interval, accounting for caching and background activity. Track cold and warm first useful output, read stalls and their tail, unexplained waits, fencing, settlement and slot reuse on authorized tasks. These local measurements remain open. Existing guards stay unchanged.

## 补充实测 · 独立退出状态 | Independent exit observation

**原观测已封存。** 复算客户端在场 181 个常规点、45 个复核点、两组 95 秒高频段。45 个完整窗通过 0 个。转换段 181 次轮询均检测到核心进程，退出臂缺失，未开实载，不能推算退出收益。应用已重新启动，新旧观测不符合严格配对条件。

**Original run sealed.** Replayed 181 regular readings, 45 checks and two 95-second bursts. No complete window out of 45 passed. All 181 transition polls still saw the core process. There was no exit arm and no load. The restart between sessions rules out a paired effect estimate.

[采样器](../tools/pacs_round11_sample.py)增加独立退出模式。[退出判读](../tools/pacs_round12_exit.py)要求 ChatGPT、辅助进程与 Codex 计数均为零。约每 2 秒轮询一次，双时钟连续满 60 秒。残留、缺口、时钟跳变重计。退出后按原时序采集，核对低频序列、两段高频、服务身份及推理迹象。返回、缺段或超时均不能回退到在场数据。工具只观测和分析，无执行模型权限。[无权重测试](../tools/test_pacs_round12_exit.py)使用虚拟时钟。

The [sampler](../tools/pacs_round11_sample.py) now supports an independent exit protocol. The [diagnostic](../tools/pacs_round12_exit.py) requires zero ChatGPT, helper and Codex processes for 60 seconds on both clocks, polling about every two seconds. Interruptions restart settling. Validate the original cadence, both bursts, service identity and inference indicators. No fallback to on-arm data on return, gaps or timeout. These tools only observe and analyze. [Tests](../tools/test_pacs_round12_exit.py) use a virtual clock.

只有本机单次监督器可在取得完整候选后另做固定基准准入。原 A ≥ 6400、I > 512 MiB、压力 1、无新增换出、交换增量 ≤ 16、压缩器增量 ≤ 512 MiB、活动、身份、心跳和回收保护全部保留。隔离单槽，4096 上下文，输出上限 192，首请求输入上限 2000，总限 95 秒。先封存尝试再执行，一旦失败、停止或超时不重载。仅对指定 2B 权重进行一次以内尝试。先处理含过期和跨项目干扰的白鹭周报，原答、逐字评分、来源、协议替身与业务验收各自留证。提案没有外发许可。

Only the private supervisor may open a separate fixed-baseline preflight following a complete eligible observation. Preserve A ≥ 6400, I > 512 MiB, pressure 1, unchanged swap-outs, swap growth ≤ 16 and compressor growth ≤ 512 MiB, activity, identity, heartbeat and cleanup checks. One isolated slot, 4096 context, output cap 192, first input cap 2000 and 95 seconds total. Record the single specified 2B attempt before execution. No reload. Start with the conflicting weekly packet. Keep raw evidence, scoring, citations, simulated tool receipts and business acceptance separate. No sending.

**模型预算。** [系统命令](https://github.com/apple-oss-distributions/system_cmds/blob/system_cmds-1039/vm_stat/vm_stat.c#L131-L151)显示的空闲页已扣预读页。I 为该空闲量加可清除页，A 再含文件支持页。文件页可回收性有成本。[Apple 压力说明](https://support.apple.com/zh-cn/guide/activity-monitor/actmntr1004/mac)与 [Metal 工作集](https://developer.apple.com/documentation/metal/mtldevice/recommendedmaxworkingsetsize)都没有给出这两个门槛。[对应构建](https://github.com/ollama/ollama/blob/v0.40.24/LLAMA_CPP_VERSION)的[映射路径](https://github.com/ggml-org/llama.cpp/blob/3ea58b123c87a5a9f414fd9cd7476092655e6b8f/src/llama-model.cpp#L2049-L2123)会考虑预取，Metal 包裹映射时可能钉页。[设备余量](https://github.com/ggml-org/llama.cpp/blob/3ea58b123c87a5a9f414fd9cd7476092655e6b8f/ggml/src/ggml-metal/ggml-metal-device.m#L1517-L1524)不能替代宿主保护。计 1489 文件、168 KV，沿用 1536 系统及 512 回收假设，A 为 6400 时其余预算 2695 MiB，A 为 5632 时仅余 1927。图、临时量、额外副本和文件回收折损的联合上界未知。

**Model budget.** The pinned macOS command already excludes speculative pages from free. I adds purgeable memory and A further includes file-backed pages. Reclamation can cost time. Neither OS pressure nor the Metal working-set recommendation prescribes these thresholds. The corresponding runtime can prefetch and pin mapped ranges. Its device estimate cannot replace host protection. Assuming 1489 for the file, 168 for KV, 1536 for the system and 512 for recovery leaves 2695 MiB at 6400 and 1927 at 5632. Graphs, temporary storage, copies and delayed file reclamation still have no validated joint upper bound.

旧在场 44 窗同时缺 A、I，1 窗仅缺 A。单独取消 A 也只通过前 30 窗的 1 个，后 15 窗为 0。放宽压缩保护无收益。高频段内 1 秒 I 最大观测下降 163.91 MiB，超过 384 与运行限制 256 的距离。若再被拒绝，按同一窗的 A、I 最低值反算，另查固定基准准入与活动，停止同条件重复。所有修订仅离线，保持原门槛直到另获批准。

Forty-four historical windows missed both floors, one missed only A. Removing A alone yields 1/30 then 0/15. Easing compression would not help. The observed one-second I decline reached 163.91 MiB, exceeding the distance from 384 to the runtime limit of 256. If denied, examine simultaneous window minima, fixed preflight and activity separately. Stop identical repetitions. All proposed revisions remain offline pending further approval.
