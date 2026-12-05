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
