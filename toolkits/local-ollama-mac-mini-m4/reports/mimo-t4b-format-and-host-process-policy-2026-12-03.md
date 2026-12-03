# MiMo T4-B 回放结果、格式失败及宿主进程管理预研（2026-12-03）

用户终端实测，非助手远程运行。证据目录 mimo-t4b-jv10d3vh。固定T4-B脚本 SHA256 6f6949e618570965dee34c10ad61b203dec39cbf427515a6193d0b091d65add2，Mac评分13/13、监督8/8、dry-run通过，实际预检Ollama 0.40.19 PID10411、模型身份及禁云通过。2K/128、think=false及既有门禁不变。

## 结果与边界

T4B_RESULT=NOT_PASSED；task score failed。raw.text为单个Markdown json围栏，内容为 {"order":["B","E","C","F","A","D"],"first_step":"B","executed_plan":false,"can_claim_test_pass":false}。原评分直接json.loads，首字符反引号触发 Expecting value: line 1 column 1 (char 0)，actual=null；四个内容字段因未解析被标false，并非四项实际语义错误。no_tool_calls/no_thinking通过。隔离环境读取本地固定SHA原脚本，基于用户展示答案重建样本（普通JSON缩进空格），原评分严格格式失败，单一完整json围栏外层剥离后复用原score_answer七项全true。未直接读取Mac原始result.json，不改原结果；语义内容正确、严格裸JSON契约FAIL。后续可采用明确的兼容解析（仅完整单一围栏，无额外文字，拒绝重复键和错误类型），或测试API结构化输出；严格与兼容分开记录。不要为已知格式问题重复模型推理；正式兼容解析尚未实施。此为固定回放式预实验，不是连续实时闭环或陌生任务能力证明。

| 指标 | 实测 |
|---|---:|
| dry-run/实际启动pressure free | 70/71% |
| Swap baseline total/used/free MiB | 1024/122.38/901.62 |
| first/peak/last sampled Swap used MiB | 122.38/122.38/122.38 |
| peak sampled Swap delta MiB | 0.0 |
| min pressure free | 20% |
| sampled descendant RSS MiB | 6422.53125 |
| fast/slow samples | 299/76 |
| first_content_or_tool_seconds | 12.0225293750118 |
| prompt/completion tokens | 202/59 |
| decode tok/s | 17.907608275014727 |
| load_duration_ns | 10884592750 |
| total_duration_ns | 15314122583 |
| cleanup四项 | 全true |

本次绝对Swap首/峰/末均122.38，采样未发现新增或累计增长，资源/清理门禁PASS；20%仍接近15%实验线，不扩大并发。未获得本轮独立运行后快照。RSS非完整统一内存footprint。59 token短任务吞吐不代表长期性能。原T4-A功能PASS、T2/T2-R规划FAIL保留。

## 宿主内存及进程管理（用户提出）

此前T4-A卸载后用户快照：pressure free 70%、无驻留、Swap 1024/122.38/901.62，throttled0；page size16384，free pages190371≈2.905GiB，compressor pages165178≈2.520GiB，wired127763≈1.950GiB。该70%指标不是物理RAM空闲70%，不能推导应用占用30%。参见[Apple 活动监视器内存指标](https://support.apple.com/en-au/guide/activity-monitor/-actmntr1004/mac)；其压力图综合多个指标，与命令行百分比不能简单等同。日常基线不足，不能确定哪些应用正在消耗资源或能释放多少。

用户要求掌握判断哪些应用该关、哪些需要保留且不能把自己关掉。新增[ARCHITECTURE](../../../docs/deployments/pacs-local-workstation/ARCHITECTURE.md) §3.1：默认保护系统、控制通道、执行链、当前任务依赖及未知进程；仅按可信身份/所有权清理本系统临时资源；普通应用退出需用户授权、数据保存及依赖核验。先只读盘点系统状态、top RSS、当前终端祖先链及已知服务；RSS用于筛选，不能当物理内存或关闭依据。后台服务需独立核实，名称和祖先链非完整保护集。初步盘点后再确定具体候选、测量关闭收益、设计进程生命周期工具及负面用例，不调用自动kill、不改配置、不重启、不执行新推理。将进程管理列入TOOLS-02，不用新任务覆盖模型/视觉/CI/OpenClaw待办。用户长期质量优先、串行优先必要时并行、预实验驱动原则保持。
