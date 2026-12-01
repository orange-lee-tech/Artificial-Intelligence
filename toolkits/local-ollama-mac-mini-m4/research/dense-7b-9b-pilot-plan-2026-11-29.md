# PACS 下一轮：国产 Dense 7B–9B 模型选型与实机验收（2026-11-29）

**状态：PROPOSED / NOT TESTED。** 用户明确建议继续检验7B/9B，不直接回退为4B主力。保留4B作为已测独立推理基准和回退；先测9B，按结果选择8B/7B，不预先认定任何模型为生产主力。35B 试验结项见 [G6.4 复盘](../reports/g6.4-qwen36-35b-pilot-2026-11-29.md)。

**2026-12-01 更新（优先于本文原排序）：** [MiMo 与 Qwen 同级补充审查](dense-9b-mimo-qwen-comparison-2026-12-01.md) 已将 MiMo Q4_K_M 提升为 P0-A 首测、Qwen Q4_K_M 为 P0-B 同级对照，原排序保留为历史。下载前必须核实实际 Ollama 存储及禁云状态；11-29 23:25 launchctl 三项为空。两模型均未实测，其他保护线不变。

## 1. 候选与选择依据

| 优先 | 模型/标签 | 公布文件体积（十进制 GB） | 说明 |
|---|---|---:|---|
| P0 | qwen3.5:9b-q4_K_M | 6.6 | 官方 tag，9.65B，Q4_K_M，页面短 ID 6488c96fa5fa；通用、视觉、工具；首选 |
| P1 | mimo-v2.6:9b-q4_K_M | 6.6 | 小米 MiMo-V2.6-Distill-Qwen-9B，页面短 ID cc58eacf0e3e；代码/Agent、多模态；需验证本机 Ollama 版本支持 |
| P2 | qwen3:8b | 5.2 | 文字、通用推理；更低权重体积的备选 |
| P3 | qwen2.5:7b | 4.7 | 文字、中文任务；更低资源备选 |
| 专项 | qwen2.5-coder:7b | 4.7 | 编程任务对照，非通用视觉替代 |
| 基准 | 本机 qwen3.5:4b | 约4.0（历史实际） | NVFP4/MLX，本机热推理27.8 tok/s，不是同量化严格 A/B |

公开来源（2026-11-29 查阅）：[Qwen3.5 9B Q4](https://ollama.com/library/qwen3.5:9b-q4_K_M)、[Qwen model card](https://huggingface.co/Qwen/Qwen3.5-9B)、[MiMo tags](https://ollama.com/library/mimo-v2.6/tags)、[Qwen3](https://ollama.com/library/qwen3)、[Qwen2.5](https://ollama.com/library/qwen2.5)、[Qwen2.5 Coder](https://ollama.com/library/qwen2.5-coder)。模型 tag 可变，下载后记录完整本地 digest、quantization、architecture、backend 与版本；页面短 ID 不代替完整 digest。

已有11-18 静态分析：`mlx-community/Qwen3.5-9B-4bit@8b2b98c00a6b4d291155e4890773ca8f769aee53`，约5.95GB、Dense 32层；该 MLX artifact 与 Ollama Q4_K_M 不同，预算不能直接套用。此次优先复用已安装 Ollama，先验证实际 backend；不新装 Runtime，不混淆 NVFP4/MLX 与 GGUF Q4_K_M。若后续比较 MLX，另行固定 artifact、隔离并测试。权重体积不等于运行内存，不能承诺9B安全或推理速度。

## 2. 执行顺序与闸门

1. 恢复检查：18861 无监听、旧试验 PID/进程组无残留（身份确认，不按 PID 文件杀进程）、Ollama ps 空、内存与磁盘快照；保留非零 Swap 作为新基线，不要求清零。确认现有 Ollama server 版本、实际存储路径（历史曾出现父/子进程不一致）、loopback only 和 NO_CLOUD 生效，不能仅用 launchctl 变量证明实际 server 状态。
2. 单一候选下载：首选精确 tag qwen3.5:9b-q4_K_M，确认外置盘目标、空间、当前服务路径和下载授权。只 pull，不自动 run；不更新 Ollama、不移动/删除旧模型，不安装其他前端。记录本地 digest、模型 details、文件位置。下载允许 registry 网络，不等于授权云推理。
3. 先独立 API：合成短文本，初始 context 2048、num_predict 128、thinking off（需当前 API 支持及验证）、单请求/单模型、keep_alive=0，记录 actual prompt_eval_count/eval_count、load_duration、TTFT（流式首内容与首生成 token 定义区分）、eval_duration、decode tok/s、峰值采样 Swap、pressure、Runner footprint/RSS（分开记录）。必须先实现并回归测试独立快速 Swap watchdog、超时、仅卸载本轮候选、观察并确认活动任务停止；若无法确认安全卸载，停止后续试验。不可为退出模型而杀生产 Ollama server。
4. 冷启动通过后，串行至少3次固定短任务（冷/热条件分开，热测试仅在明确资源门禁下；每批结束卸载、60s观察）。上下文 4K 另做增量测试，不同时变更模型、量化、上下文等变量。
5. 再 DSH：复用已验证的独立 HOME/配置、单请求代理和沙箱，针对 Ollama API 语义/上下文重新验证，不沿用35B专用脚本直接运行。先无工具，再最小只读工具、结构化 JSON、中文办公、代码、视觉合成图；实际任务及人工评分使用现有 LM01–LM06 验收框架。4B 只在同负载对照需要时复测，不重做已有安装与静态审计。
6. 根据安全、任务正确性、速度选主力；9B若失败或收益不足，8B/7B逐一比较；MiMo 是同级能力对照，不能视为必然更省内存。TRAE CN / WorkBuddy 延后，须另行授权安装，每次仅一个前端且先 capture/资源验收。

## 3. 保护与验收

继续沿用 G6.4 项目暂定护栏：启动 pressure free >=30%，运行 >=25%，throttled=0；Swap 相对基线采样峰值增量 <128 MiB；合法零分配不误判，已有分配 free 启动 >=384/运行 >=256 MiB；内置数据卷余量 >=20GiB；单模型、并发1、短上下文。快速采样不能保证消除瞬时超调，停止链路需显式验证；无监控或缺少证据不得 PASS。初始单任务 240s 硬时限，超时停止并观察。不得提高内存/Swap门槛、修改系统设置、生产凭据、生产 DSH/MCP/Ollama 配置或启用云回退。

功能通过、稳定性通过、任务质量优势、长期生产验收分别判定。尚无9B下载、推理、性能结果。本计划不是硬件通过证明。后续报告按日期放入 reports/，研究/方案放 research/，README 顶部更新最新索引；提交脱敏证据摘要，不上传原始日志、个人路径、凭据、模型权重。PR #2 保持 Draft / 未合并。
