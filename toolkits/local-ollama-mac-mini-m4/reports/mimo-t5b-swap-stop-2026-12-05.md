# T5-B合成界面视觉预实验：Swap门禁停止（2026-12-05归档）

用户提供真实Mac终端结果，助手未直接操作Mac。证据目录 `mimo-t5b-mv6zx0up`。沿用 [T5-B固定脚本](../scripts/mac/pacs_mimo_t5b.py) SHA256 32ed4ab0490cb0c434d8c510e0f9fb604700742fd56aef34ebd23a5037303751（上一轮交付版本）；本次用户未贴出独立SHA校验行，不能据此另行证明本机文件哈希。固定模型digest cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86，Ollama API0.40.19 PID10411，4B基准、manifest与禁云预检PASS。vision能力声明 completion/vision/tools/thinking，Thinking仍未实测。合成图/评分自测PASS、监督8/8、dry-run PASS。用户确认 MIMO-T5B 后执行；无真实CI或点击操作。

## 实测结论

T5B_RESULT=NOT_PASSED；资源门禁触发，非已判定的视觉语义错误。failures按报告顺序：
- fast: SWAP_DELTA_147.37_MiB
- RuntimeError: generation failed or aborted
- fast: SWAP_DELTA_149.06_MiB

metrics=null、score=null；未取得可评分答案，原stream长度、done状态、具体中止阶段待查。cleanup四项 client_exited/unload_ack/runner_absent/observation_complete 均true。清理成功不等于Swap已恢复或资源验收通过。

| 指标 | 实测 |
|---|---:|
| dry-run/实际启动pressure free | 74/74% |
| baseline Swap total/used/free MiB | 1024/122.38/901.62 |
| first/peak/last sampled Swap used MiB | 122.38/271.44/271.44 |
| peak sampled Swap delta MiB | 149.06 |
| min pressure free | 30% |
| sampled descendant RSS MiB | 5054.109375 |
| fast/slow samples | 273/69 |
| cleanup | 4/4 |

单次峰值超128MiB红线21.06MiB；从T4-A前的0MiB基线到本次观察末值已累计271.44MiB。未获得独立运行后快照。第一次报错147.37MiB、后续149.06MiB，不是连续两次推理。RSS低于T5-A并不能证明资源消耗较低，因为本轮提前停止且RSS不是完整统一内存footprint。30%最低pressure free不代表Swap安全。128×128 T5-A已通过，416×232 T5-B触发门禁，但单次不同初始状态和图像不可建立因果；须核实加载/视觉编码/生成/清理时间线和其他资源变化。保持30%启动、15%运行、Swap delta严格<128MiB、其他安全门槛不变。

## 下一步：有界取证，不延误主线

先只读检查当前 ollama ps、sysctl vm.swapusage、memory_pressure；提取本轮fast/slow首末样本、首个越线前后样本、峰值时刻、错误及最大间隔；stream字节/记录数、done及可见内容；worker.err及对应时间段server.log的加载/视觉/取消证据（原始私人日志留本机）。不purge、不重启、不强行清零Swap、不关闭Agent或控制链。若恢复状态不足或Swap继续增长则暂停新增推理。根据证据选择单变量预实验，例如保持界面语义/文字可读性前提下缩小ROI，或确认加载阶段资源问题后评估一个已保存且非必要的应用退出收益；不先开发完整进程管理器，不盲目重跑、不放宽门槛。仅是候选方案，尚未授权退出应用或执行新试验，未认定根因。

```mermaid
flowchart LR
    A["T5-B资源停止"] --> B["只读恢复与阶段取证"]
    B --> C{"恢复及证据充分?"}
    C -->|否| D["保留阻断 / 查具体原因"]
    C -->|是| E["选择单变量有界预实验"]
    E --> F["界面理解 / DSH受控集成"]
```

保留T5-A基础视觉PASS、T4-A原生工具PASS、T4-B语义正确/严格格式FAIL、T2/T2-R顺序FAIL。模型主线继续，视觉受阻不等于文本/工具候选淘汰；DSH独立profile的只读准备可推进但真实推理须经资源准入。Qwen9B对照、Thinking、工具闭环、真实截图、OpenClaw/微信、CI及TOOLS-02均保留。质量与端到端效率优先；串行优先必要时并行、预实验驱动，非追求最快解码或零Swap。无生产配置、脚本或设备变更。

## 补充取证：停止时间线与恢复（2026-12-05）

用户提供本轮只读结果。原证据ID不变，非重新推理。

| 项目 | 实测 |
|---|---|
| fast首样本epoch | 1796459968.23017，1024/122.38/901.62MiB，delta0 |
| 最后一个越线前样本 | +8.359318s，used122.38MiB，delta0 |
| 首次越线 | +8.611305s，used269.75MiB，delta147.37MiB |
| 峰值 | +8.867103s，used271.44MiB，delta149.06MiB |
| fast末样本 | 1796460037.19934，used271.44MiB，delta149.06MiB，仍报同一门禁 |
| fast最大间隔/报错样本 | 0.261s / 239 |
| slow最低pressure | +8.048065s（相对slow首样本），30%、RSS5054.109375MiB、runner4799、throttled0 |
| slow末样本 | 64%、RSS0、无观察runner、throttled0 |
| slow最大间隔/报错样本 | 1.063s / 0 |
| stream / worker.err | 0 bytes / 用户输出为空 |
| 当前快照 | ollama ps空，pressure68%、throttled0，Swap 1024/271.44/752.56MiB |
| 当前系统累计Swap I/O | Swapins156、Swapouts17372 |

首个越线发生在两次约0.252s的快采样之间；再次采样到峰值后，末值和当前快照一致。239个错误样本是门禁状态记录次数，而非239次新的Swap增长或239次独立推理。不能仅由首/峰/末摘要证明每一中间样本完全相同；未见超出峰值或持续净增长的证据。原始stream为空，确认未取得任何可评分流；尚缺该时间段Ollama日志，不能确定加载、图像编码或prefill内部子阶段，也不能归因于图像尺寸或某特定应用。恢复快照已知启动内存/已分配Swap可用空间条件满足，非完整新一轮预检。相对此前宿主只读盘点的累计Swapouts7832，本次17372，差9540页（按16KiB页折算149.0625MiB逻辑页面量），与净增量数值吻合；两快照跨多轮工作，计数非严格本次I/O区间，不能据此计算SSD物理写入、写放大或判定换页进程。当前已观察到回收/卸载，但残留Swap未归零。

## 阈值原理复核与候选预实验（尚未授权改门槛）

核对T5-B源码：delta=max(0,used-baseline_used)，要求delta严格<128MiB；当total非0时allocated free启动>=384、运行>=256MiB；启动pressure>=30%、运行>=15%、throttled=0，其他门禁保持。快采样约0.25s，不能当硬实时容量上限。128MiB约为16GiB物理内存的0.78125%，是历史35B研究之后采用的保守实验报警/停止预算，并非Apple标准、硬件极限、SSD保留容量或总Swap上限。Apple[活动监视器内存说明](https://support.apple.com/en-ie/guide/activity-monitor/actmntr1004/10.14/mac/27)明确内存压力综合空闲、交换速率、wired与缓存；[M4技术规格](https://support.apple.com/en-gb/121555)说明16GB统一内存、120GB/s带宽。Swap通常位于启动磁盘，即使模型权重在外置SSD也不能把Swap等同额外GPU内存。净增量不能衡量反复换入换出的速率、完整物理footprint、控制链响应或长期累计。已证实149.06MiB增量触发自设门禁，随后清理4/4且恢复68%；尚无证据证明继续执行一定安全或一定不安全，也无依据宣布任意固定容量为安全。

建议用户授权后做一次单变量有界校准：保留同一模型、同一T5-B图像/提示及2K/128等配置；候选仅提高实验单次Swap净增量上限至256MiB，同时加绝对Swap used严格<512MiB的跨轮保护（从271.44MiB基线计算，实际净余量240.56MiB，先到者停止）。30/15%、throttled0、allocated free、磁盘、身份、时限、清理、其他Agent/CI互斥不变；不自动退出应用、不强行清零Swap。新增观测Swap I/O增量和时间窗速率、控制通道/只读探针响应、恢复后的绝对值；持续快速换页或控制响应恶化须停止，具体速率/延迟阈值需预实验建立，未擅自设定。候选256/512MiB是本轮审慎试验设计建议，不是已验证安全阈值、生产政策或已授权操作。若原配置先有明确加载日志问题，可优先针对该问题选择单变量优化，不机械放宽。原T5-B失败保留；新结果须独立归档。当前只更新文档，原脚本、门禁、生产配置均未改；不执行新推理。主线优先，避免将资源管理研究扩大成独立阻断。
