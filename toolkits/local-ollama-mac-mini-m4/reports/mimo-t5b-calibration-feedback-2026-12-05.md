# T5-B-CAL 多因子资源校准及负反馈接口（2026-12-05）

用户明确批准此前256MiB单次/512MiB绝对上限有界试验，要求尊重实际运行需求、不一味保守或忽视安全、多因子综合监控及本地模型自我负反馈。此轮只实施一次校准，不直接提高到更大阈值，后续按证据决定。旧T5-B在128MiB门禁下停止、stream 0字节、峰值149.06MiB及恢复证据保留。没有证明原失败由图像尺寸造成。

新增[pacs_mimo_t5b_cal.py](../scripts/mac/pacs_mimo_t5b_cal.py)，SHA256 d6d79f821f4118b0a311661d6e521033a5c52f4e4896d4ac486652d25a5c0934；原脚本SHA256 32ed4ab0490cb0c434d8c510e0f9fb604700742fd56aef34ebd23a5037303751，原文件未改。隔离环境加载二者比较REQUEST完全相同（包括416×232 PNG、提示、模型、2K/128、think=false、temperature0、seed42、keep_alive0）。新脚本仅调整资源预算、遥测、结果反馈及自测/阶段标识。仍只一条模型请求，无真实UI/CI操作。

| 因子 | CAL策略 |
|---|---|
| 单次Swap净增量 | 严格<256MiB |
| 绝对Swap used | 严格<512MiB，启动和运行均检查 |
| 已分配Swap free | 启动>=384/运行>=256MiB，未分配时允许0 |
| pressure free | 启动>=30%、运行>=15%，throttled0 |
| 其余 | 原身份/磁盘/超时/卸载/60s观察/AI-CI互斥不变 |
| 新观测 | memory_pressure中的系统累计Swapins/outs按页面大小和单调时钟间隔计算逻辑MiB/s；/api/ps及完整慢探针耗时秒 |
| 缺失或错误新遥测 | fail closed，计数回退/页大小变化/非法时间间隔拒绝 |
| 新速率/延迟上限 | 尚未校准，不另设数值硬线；原超时/陈旧监控停止条件仍有效 |

271.44MiB历史基线下双重预算净余量240.56MiB，实际准入以当时状态为准。两个容量门禁为采样停止条件，不是硬实时绝对容量保证。Swap逻辑页面速率非物理SSD写入量，系统级而非进程归因。API响应仅局部探针，尚不能保证GUI/DSH/微信或端到端控制链延迟。slow.jsonl保留逐样本速率/计数/时间；result.json记录相应峰值及既有绝对Swap首/峰/末。无需为零Swap强制重启或purge；若绝对基线不允许则停止。无额外安装、退出应用或生产配置变更。

## 双层负反馈

result.json的feedback对象含确定性action及失败/评分/清理证据。清理不完整→BLOCK_AND_VERIFY_RECOVERY；资源/监控/期限错误→STOP_AND_REASSESS_RESOURCES；其他失败→INSPECT_PROTOCOL_OR_ANSWER；无失败→ACCEPT_THIS_FIXTURE_ONLY。四类均禁止自动重试、修改阈值及执行计划，下一轮必须重新准入。反馈对象为接口雏形，不是额外模型调用，尚未证明模型能利用反馈产生新方案；后续在任务闭环中验证模型消费证据及有界重新规划、重复失败停止、检查点恢复。保持外部硬门禁独立于模型，模型可建议但不能自行修改限额。见[架构2.2](../../../docs/deployments/pacs-local-workstation/ARCHITECTURE.md)。

## 真实隔离验证

Python compile PASS；REQUEST_IDENTICAL=PASS；合成图/评分PASS；容量边界10/10（含256、512等号拒绝、零分配、free下限）；I/O遥测4/4（正常速率、计数回退、缺字段、时间不递增）；监督器9/9（normal/wrong_answer/swap/absolute/timeout/truncated/unload_failure/foreign/monitor_error），验证绝对/净增量独立停止、统计保存及反馈分类。以上为Linux隔离代码测试，不是Mac实机或真实换页/模型测试。Mac实际遥测字段兼容、校准阈值下资源/任务表现及模型反馈消费未验证。新增脚本不会自动触发第二次模型请求；确认词MIMO-T5B-CAL，证据mimo-t5b-cal-*，先SHA256校验/--self-test/--dry-run/--run，一次有界试验。原安全失败不追溯为通过。

后续按本轮证据决定继续界面/ROI/DSH；若容量仍不足，优先分辨一次性换页和持续换页、恢复和控制可用性，再考虑更大预算或其他优化。不扩大完整进程管理器工作、不提前承诺生产安全或任意自动重试；主线其他未完成事项保留。
