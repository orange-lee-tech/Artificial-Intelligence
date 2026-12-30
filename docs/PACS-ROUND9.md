# PACS 第九批 B+ 工程报告｜Round 9 B+ engineering report

2026-12-30 · [基线 / Base](https://github.com/orange-lee-tech/Artificial-Intelligence/commit/b094ff9b3d28d3ed6b7048c568c15b60e53c389d) · Mac mini M4 16 GiB · macOS 26.2 · **DSH PARTIAL · 整体 / Overall FAIL**

## 1. 验证范围｜Scope

SSD 主副本、内盘备用、远端 main 与工作区守卫开工一致。下载、宿主、全量回归与准入测量错峰。生产 Desktop、DSH 默认设置、OpenClaw 2026.6.11、微信 2.4.10 消费者、QQ 暂停、Ollama 0.40.24 与模型选择均未改动。未读真实消息，未操作队列、外发、调用云推理或清场。原始证据和模型只存本机私有区。

Both copies and main matched at entry. Download, host, regression and admission were separated. Production clients, gateway, paused QQ, consumer, model selection and services were left intact. No real messages, queue operations, external delivery, hosted inference or cache purges. Raw evidence and weights remain private.

## 2. 同一探针的前后对照｜Before and after

在基线归档临时副本运行两段指定探针，将输出与八行预期逐行比较，再对修改后的源码重复探针并独立断言。见[控制实现](../tools/pacs-round8.mjs)、[回归](../tools/pacs-round9.test.mjs)、[模型实现](../tools/pacs_round8_models.py)和[判分测试](../tools/test_pacs_round9_models.py)。

Both probes matched all eight expected baseline lines in a temporary archive. Repeated after changes with independent assertions.

| 项目 | 基线 / Before | 修改与验收 / After |
|---|---|---|
| R1 | 确认停止后整体恢复，旧许可写入 w / Old permit wrote w | 恢复库仍显示未封闭，原执行器拒绝旧许可和新写，效果为空。另一进程受理停止同样通过。 / Stale SQL still says open. Both old and new writes blocked, including a stop from another process. |
| R2 | 已批准后拒绝失效，更正只记备注，两者均写入 / Rejection and correction still allowed writes | 待答拒绝为 denied，批准后 reject 或 revoke 明确撤销。更正或批准后不明补充冻结写入，需另行复核。查询保持授权。三时点覆盖，已提交效果保留。 / Deny pending requests, revoke approved ones, hold ambiguous changes, preserve status queries and report committed effects. |
| R3 | 读后写仍未验 / Two actions unverified | 保留单动作契约。独立 verifyTask 要求按序读、改、回读，动作、目标、修订、页、前后值、版本递增、唯一效果和当前内容一致，不能有未结项。 / Separate bounded read–write–readback contract checks ordered actions, revisions, versions, content and outstanding work. |
| R4 | 同读成功六次才耗尽预算 / Six identical successes | 首次成功后同页同版本无进展即拒绝，已预占也复查。分页、版本变化、可信计划的有界轮询和兄弟分支可继续。 / Recheck on dispatch. Page, revision, trusted polling interval and siblings distinguish progress. |
| R5 | 两候选缺 efforts 抛 KeyError / Both candidates raised | [清单](../catalog/models.json)按模型独立保存能力。两候选各三份投影明确缺推理和输入证据，切换 hold。MiMo 现有三份投影均无漂移。 / Six candidate projections held for missing reasoning and input capabilities. All three current projections clean. |
| R6 | BN 错工具也通过 / Wrong tool passed | 缺参数或回执的两条旧轨迹均阻断。完整正例通过。工具、参数类型及值、次序、结果、范围、回执 ID、效果分别验。交换结果与同次数错对象均失败。 / Counts alone fail. Complete positives pass. Check ordered names, typed arguments, scope, outcomes, receipt IDs and effects independently. |

**恢复边界** 每项任务与代次绑定原进程持有的文件描述符。停止、暂停或收紧授权在确认前解除该文件链接。业务提交重验链接数、设备、inode 和文件身份，同时检查三库文件是否被替换。撤销来自另一进程也能使内核中的原引用失效。控制事务失败可能保守冻结。禁止从快照重建许可。该证据只适用于原执行器存活、受信本地目录及协作式控制。未覆盖内核与文件系统一同回退、绕过入口直接改库、恶意硬链接、原地篡改或跨机器恢复。此类恢复必须隔离，另取独立授权证据。清单变动只适用于新夹具，未做生产库迁移。

**Recovery boundary** The live executor pins a per-generation descriptor. Revoke by unlink before acknowledgement. Check link count and identity at commit and detect replacement of each store. A failed control transaction may conservatively freeze writes. No ticket reconstruction. Trust requires a live original kernel reference and cooperative private storage. Quarantine kernel rollback, arbitrary in-place edits, hostile links, cross-machine restores and bypasses until independently reconciled. Fixture schema only.

## 3. 原生 DSH 同宿主｜Native shared host

安装版 0.2.2-rc.5 的 Electron 以 Node 模式运行 dsh-desktop-host CLI。新 HOME 与 DSH_HOME、空 bundles、独立 profile、清空继承环境。先验证沙箱拒绝外部用户文件、网络监听和派生进程，再检查 dump-config。仅注入 session-projection、llm、session、system-prompt、tools、tool-executor-native、agent、agent-loop 和[实验插件](../tools/pacs-round9-host.mjs)。真实供应商和通道未挂载，工具清单为零。必须检查两条结果与末尾 PASS，插件激活失败时 CLI 也可能返回 0。

Installed CLI, private home/profile, empty bundles and an allowlist of core services. A sandbox probe denied outside user data, listening and fork before the config dump. No provider or live channel. Require both result records and final PASS even on zero exit.

- 同一 Host 内完成 desktop → wx 和 wx → desktop。合成项目 p，Agent 与会话 session-0、session-1，任务 task-0、task-1，代次与绑定轮次均为 1，子 Agent 追加 -child。真实 AgentLoop 运行替身流，另一入口补充及更正进入同一 inbox。 / One process, both directions. Native agents, sessions, streams and inbox with a stub model and synthetic routes.
- 控制写锁下先 received，恢复后确认暂停。业务写锁下仍受理停止。不同事件重复停止返回 stop-duplicate，同一事件改文为 conflict。许可封闭后定向中断，父已 aborted 而子仍运行时仅 stopping。核对子任务、两条旧 inbox、已有派发与效果后分别结算 stopped-no-effect、stopped-with-effects。 / Busy control gets receipt only. Stop survives a business lock. Duplicate and conflict differ. Wait for child, inbox and effects before final disposition.
- 精确移除旧项后再启动同一 Agent，迟到取消未伤及新绑定。无保护对照保留 inbox 后再唤醒，旧项实际进入 user/message，发生三次替身流调用。宿主已退出。 / Targeted cleanup preserved the next binding. A retained item was actually claimed on wake in the unprotected control, with three stub streams. Host exited.
- 暂停仅为 PACS 效果门禁。入口、绑定表、任务代次、人工创建的子 Agent 调度与业务库仍为夹具。安装版原生执行器把调用交给 executeToolBatch。exclusive 仅在单步批内形成屏障，安全分类可并发，默认上限 10。不能覆盖其他 Agent、PTC、MCP、后台任务或插件直接调用。原有探针仍复现游标先行、过早报停和新绑定误取消。 / Pause fences fixture effects. No production Desktop controller, native child scheduler, live transport or global tool interception. Per-step exclusivity cannot cover alternate executors or direct side effects. Installed-source controls still reproduced early cursor advancement, premature notice and cancellation of a replacement.

## 4. MiniCPM5-2B 直连｜Direct M1

**已校验** [官方固定 GGUF](https://huggingface.co/openbmb/MiniCPM5-2B-GGUF/tree/8ad02b786ab81e33d465e1c80562640c55ab2877) 的 MiniCPM5-2B-Q4_K_M.gguf。仅下载这一份，1,561,318,368 字节，流式全文件 SHA-256 为 `ec2d5801640099e97d8d7e8003ad4d81f336e757811f03a26173dddf386602fd`，与该修订 LFS 一致。保留独立只读缓存。未把标签 openbmb/minicpm5-2b:q4_K_M、Ollama 清单摘要和文件摘要等同。

**Verified** One pinned download. Full byte count and SHA-256 match its LFS metadata. Private read-only cache retained. No claim of equivalent Ollama manifest or tag identity.

- GGUF v3 标注 llama，BOS 0，开始与结束标记 130072、130073。内嵌模板 SHA-256 前缀 cc945752db55，额外处理 tool_sep。[指定模板](https://huggingface.co/openbmb/MiniCPM5-2B/blob/d51d4c66ed6602a87bb6db31e61f0517e04cac22/chat_template.jinja) 前缀 bc1f78ef8a86。两者均有直接插值非字符串的路径。[离线适配器](../tools/pacs_round9_protocol.py)仅实现指定文本子集，提取两段工具说明并校验模板全文，非字符串按 JSON 序列化。四段合成历史渲染 2,754 字符，末尾为空思考块。 / Embedded and reference templates differ. The pinned text subset renders typed history with JSON. No native Jinja equivalence claim.
- 离线 XML → 结构化 tool_calls → 回执 → 历史回读，覆盖布尔、数值、数组、嵌套对象。适配器分配 ID。拒绝字符串化布尔、丢字段、错对象、重复 ID 与错配回执。 / Offline conversion with adapter IDs preserves types and rejects coercion, loss, scope errors and receipt mismatch.
- 第七批同一随附 llama-server，1.2.0-dev，3ea58b123。二进制摘要复核，沙箱内仅执行 help 和 version，静态存在 MiniCPM5 解析符号。计划使用私有回环、单模型单槽、4096 上下文、上限 192、thinking off、无预热、无内置工具、mmap、双线程。计划对完整渲染内容计词后直连 completion。未测实际参数与后端原生工具解析。 / Matched binary, CLI flags and parser symbols. Planned single private slot, 4096/192, reasoning disabled. Runtime and native parser untested.
- 守护复用第七批实时采样与进程边界，采样后等 0.14 秒，每四次核对并发与服务，心跳超时 1 秒，总时限 95 秒。先监控再启动，文件互斥，可能加载之前独占创建并同步尝试标记。无权重子进程正常退出、错误启动戳拒绝发信号、加载阶段模拟压缩超限、监控退出、心跳过期、超时六项通过。只对已核验直接子进程发 SIGINT，未用升级信号。历史回放第 70/71/88 样本预警、限制、中止。 / Real sampler and process checks retained. Exclusive synced marker before any load. Six weightless lifecycle drills passed. Escalation beyond targeted SIGINT untested. Numerical replay remains separate.

**准入失败，真实加载 0 次** 12 月 30 日 UTC+8，无人使用窗口。每组四次、约十秒间隔，另作一次复核。中间自然等待 60 秒，首样固定。即时为 free + purgeable，可用再加 file-backed，压缩取占用物理页，每 64 页为 1 MiB。十次压力均为 1，无竞争推理，交换使用 411.75 MiB，累计换出 791346，无增长。可用量须 ≥6400 MiB，即时须 >512 MiB，两项十次均低于门槛。保留交换增长 >16 MiB、任何新增换出、压缩物理增量 >512 MiB、压力恶化等硬停。未触发加载中硬停。

**Admission denied, zero load attempts** Four samples plus recheck per window, one fixed baseline. All ten failed both headroom requirements. Pressure, swap and activity checks passed. No in-load trip. Available includes file-backed pages, immediate includes free and purgeable pages. Physical compressor occupancy only.

| 本地时间 / Local | 可用 / Available MiB | 即时 / Immediate MiB | 压缩 / Compressor MiB |
|---|---:|---:|---:|
| 22:21:50–22:22:22 | 5893.45–5952.97 | 389.36–449.22 | 1579.14–1579.23 |
| 22:23:22–22:23:53 | 5788.91–5950.28 | 280.53–444.91 | 1577.25–1577.30 |

无尝试标记、模型进程、实验监听、请求或重试。收尾复测压力 1、压缩 1576.67 MiB、交换及换出未增，宿主、演练子进程及监控均已退出。生产 11434 唯一原监听，无驻留模型，服务启动标识及 OpenClaw 配置摘要未变。

No arm, model process, test listener, requests or retries. Post-check pressure 1, physical compressor 1576.67 MiB, swap unchanged. Test children and monitors gone. Original production listener and start stamps, no resident models, unchanged OpenClaw config digest.

| 用例 / Case | 仅离线夹具派发、成功 / Fixture dispatch, success | 实机模型、解析、派发、拦截、效果、答复 / Live layers |
|---|---|---|
| 短答 / Short | 不适用 / N/A | 未测 / Untested |
| 读取成功 / Read | 1, 1 | 未测 / Untested |
| 失败 / Failure | 1, 0 | 未测 / Untested |
| 派发前拒绝 / Denial | 0, 0 | 未测 / Untested |
| 回执丢失 / Missing | 1, unknown | 未测 / Untested |
| 多轮 / History | 四段类型回读 / Four typed exchanges | 未测 / Untested |

无首答时延、实际输入输出 token、吞吐、加载峰值或真实运行采样间隔。无人窗口无法代表办公并发。 / No latency, token counts, throughput, load peak or live sampling intervals. Idle-window data cannot certify office concurrency.

## 5. 15B-A2.5B 可行性｜Feasibility

仅核对官方文档、固定修订清单、小型配置、模板及源码。未取权重或预测器，未安装、编译或启动新后端。以下是单一主文件字节数。 / Documentation, small metadata and source only. No weights, predictor downloads, backend installation, build or execution. Sizes are individual files.

| 格式与固定来源 / Artifact | 字节 / Bytes | 路径和边界 / Compatibility |
|---|---:|---|
| [Q4_K_M GGUF](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-GGUF/tree/b88a7997e986940c7c55bb6f584ff73d2322ae66) | 9,115,883,936 | [llama.cpp 部署 / Deployment](https://github.com/OpenBMB/MiniCPM/blob/main/docs/deployment/minicpm5-15b-a2.5b/llama_cpp.md) b12847+ 支持架构和 Apple Metal。扩展 XML 与工具发现另查解析分支。 / Metal architecture support. Extended XML and discovery require separate parser checks. |
| [MLX affine 4-bit](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-MLX/tree/233b013dd0f63b6797f6df964957da157bc35287) | 9,220,689,496 | 分组 128，Apple Silicon 用 [MLX-VLM](https://github.com/OpenBMB/MiniCPM/blob/main/docs/deployment/minicpm5-15b-a2.5b/mlx.md)。[加载器](https://github.com/Neywa-Labs/mlx-vlm/pull/2866)已合入 7150870，[工具参数更新](https://github.com/Neywa-Labs/mlx-vlm/pull/2870)复核时仍开放，头 4dc9e96。 / Group 128. Loader merged after 0.8.2. Parser update open at review. |
| [Q4_K_M LCO](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-Q4_K_M-LCO-GGUF/tree/cddaee7311219f8c53e42d01b669d4aa2ca2b7fd) | 9,186,770,944 | 专用专家布局，需 llama.cpp-omni。 / Repacked experts require the dedicated fork. |
| [Q3_gud LCO](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-Q3_gud-LCO-GGUF/tree/14ca103cf45a13b7d4bc0be0bf1958e907a40821) | 6,819,610,624 | 路由专家 Q3_K，其余沿用 Q4_K_M 配方。两份 LCO 清单另列 35,395,232 字节预测器，说明称已内嵌，需核验打包版本，不能直接累加。 / Q3_K routed experts. Confirm embedded predictor before counting a sidecar. |

**Mac 源码证据** 按模型卡链接核对 tc-mb 分支 93d02467。[macOS 说明](https://github.com/tc-mb/llama.cpp-omni/blob/93d02467af82703d52682405d09729866b5119ed/app/macos/README.md#L50)明确列出 arm64、macOS 26+、该 15B 的 Q3_gud 和 LES。[展示配置](https://github.com/tc-mb/llama.cpp-omni/blob/93d02467af82703d52682405d09729866b5119ed/app/macos/Packages/LComniDuplexCore/Sources/LComniDuplexCore/ModelProfiles.swift#L185-L190)却列 Q4_K_M 和估算 94 亿字节。按实际文件修订、摘要与 [MoE 加载器](https://github.com/tc-mb/llama.cpp-omni/blob/93d02467af82703d52682405d09729866b5119ed/src/models/minicpm5-moe.cpp)核对。未证明该 App 内置引擎有适配 DSH 的工具接口。

**Mac evidence** The model card points to this specific fork. The Apple Silicon client describes Q3 LES while its display profile labels Q4. Verify actual geometry and digest. The in-process app does not establish a working DSH tool endpoint.

**内存账** 标准 Q4 约 8.49 GiB，MLX 8.59 GiB，LCO Q4 8.56 GiB、Q3 6.35 GiB。15B 总参数中每 token 约激活 2.5B，160 个路由专家选 16 个另加共享专家。按 [MLX 配置](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B-MLX/blob/233b013dd0f63b6797f6df964957da157bc35287/config.json)及常规全层 FP16 KV 假设，单槽 4096 的纯 KV 为 2 × 28 × 2 × 128 × 2 × 4096 = 112 MiB。实际还有非专家常驻、映射页、算子和 Metal 缓冲、预填充临时峰值、分配器缓存、系统及其他应用。

**Memory accounting** Active parameters describe token compute. Weight residency depends on routing and caching. At 4096 tokens a conventional single-slot FP16 KV payload would be 112 MiB before overhead. Count mapped pages, non-experts, compute buffers, prefill, allocator caches and other workloads separately.

[Mac 推理实现](https://github.com/tc-mb/llama.cpp-omni/blob/93d02467af82703d52682405d09729866b5119ed/app/macos/App/LComni/Adapter/LlamaTurnBasedEngine.swift#L530-L576)区分单层共享槽与跨层解码、预取窗口。估算器按物理内存 55% 和 768 MiB 计算余量预算，16 GiB 档解码窗口上限为 16。实际[加载参数](https://github.com/tc-mb/llama.cpp-omni/blob/93d02467af82703d52682405d09729866b5119ed/app/macos/App/LComni/Adapter/LlamaTurnBasedEngine.swift#L919-L933)同时启用 mmap 和条件专家槽。LES 用存储读取和预测预取降低专家驻留，代价是未命中、SSD 带宽、抖动及缓存压力。上述预算不是 PACS 准入证据。

The Mac estimator separates a shared single-layer bank from all-layer decode and prefetch. Its memory assumptions cannot substitute for PACS admission. The loader can combine mmap with expert streaming. Measure miss latency, SSD traffic, cache pressure and peak residency.

**决策建议** 暂缓 15B 实机。后续仅优先考虑单独授权 Q3_gud LES。先固定原生后端版本、核对文件身份、禁止自动下载和共驻，验证工具发现、XML 转换、流式分片按索引拼接、调用 ID、回执和历史。再以原保护评估冷启动、预填充、连续解码、工具往返、取消释放、读盘延迟与量化后任务正确性。手机、其他模型或 2B 均不能外推。

**Recommendation** Defer a live 15B trial. Consider a separate Q3 LES grant only after artifact and backend pinning, isolation, typed streaming and receipt checks. Measure cold load, prefill, decode, tool turns, I/O latency, release and task quality under unchanged guards. No extrapolation from phones, other models or 2B.

## 6. 可复验检查｜Reproduction

2026-12-31 收尾。Node 22.22.3 共 224/224，系统 Python 3.9.6 共 16/16，失败、跳过、取消均为零。原生宿主另计。[启动器](../tools/pacs_round9_host.py)只适用于获准的同版 macOS 隔离试验。前两行不加载模型。 / Final suites with no failures, skips or cancellations. Host counted separately. Last command only for authorized isolated runs on the pinned installation.

```sh
node --test --test-concurrency=1 tools/*.test.mjs tools/pacs-now/*.test.mjs
/usr/bin/python3 -B -m unittest discover -s tools -p 'test_pacs_round*.py'
/usr/bin/python3 -B tools/pacs_round9_host.py --isolated
```

首跑发现缺库错误被短路、历史参数排序差异和清单字段混用，均已改正后重跑。离线证据单列，候选模型通过项仍为空。下一步优先核对真实工具入口与跨代结算。实机 M1 需要新的合规窗口。本批已关闭，不自动续跑。真实通道、生产切换、15B 权重和新后端均须另批。

Initial regression findings on missing stores, argument order and registry evidence separation were corrected and rerun. No model pass recorded. Prioritize native effect coverage. M1 needs a fresh admissible window. This batch is closed. No automatic retry, live cutover, 15B or new backend authorization.
