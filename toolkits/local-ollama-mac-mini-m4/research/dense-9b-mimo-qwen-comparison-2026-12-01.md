# PACS 9B 同级选型补充审查 — MiMo-V2.6-Distill-Qwen-9B vs Qwen3.5-9B（2026-12-01）

**状态：公开资料审查完成（有限范围）；实机 NOT TESTED。** 纠正 11-29 方案：此前以 Qwen 已有静态研究作为首测优势，缺少 MiMo 同级任务能力对照。现将 MiMo 提升为 P0-A 首测候选、Qwen 为 P0-B 同级对照；不是宣布 MiMo 已成为主力。两者都未下载或运行。7B/8B 保留为资源备选，4B 仅作为既有基准/回退，35B 仍暂停。

## 同级证据（2026-12-01 核查）

- [小米官方模型卡](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Distill-Qwen-9B)：在 Qwen3.5-9B 上使用 MiMo 生成数据做 SFT，发布的是 Agent RL 研究起点，不是 MiMo Pro/Flash，也不是后续 RL 训练模型。官方模型卡标注 MIT；Qwen [模型卡](https://huggingface.co/Qwen/Qwen3.5-9B) / Ollama artifact 为 Apache-2.0。分发时保留相应上游许可与声明。
- [MiMo config](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Distill-Qwen-9B/blob/main/config.json)：qwen3_5，32层，hidden_size 4096，full_attention_interval 4，KV heads 4，head_dim 256，支持视觉。MTP config 字段存在，不能由此判断实际 Ollama artifact 是否启用 MTP；首测核查实际 tag/metadata，不启用 speculative 路线。
- [MiMo Q4_K_M](https://ollama.com/library/mimo-v2.6:9b-q4_K_M)：短 ID cc58eacf0e3e，6.6GB，qwen35，8.95B 文本模型、456M BF16 projector。 [Qwen Q4_K_M](https://ollama.com/library/qwen3.5:9b-q4_K_M)：短 ID 6488c96fa5fa，6.6GB，qwen35，页面标注9.65B；不同统计口径不能用于推断速度/内存差异。选明确 Q4_K_M 而非 latest/9b 自动选型；本机完整 digest 待取证。256K 是标称上下文，不是 16GiB 容量承诺。
- [MiMo chat template](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Distill-Qwen-9B/blob/main/chat_template.jinja) 与 [Qwen 模型卡](https://huggingface.co/Qwen/Qwen3.5-9B)：同基础架构不代表相同模板、reasoning/tool parser 或生成默认值。必须单独验证 non-thinking、最终文本、结构化 tool arguments、finish/done reason。
- [Ollama release notes](https://github.com/ollama/ollama/releases/tag/v0.40.15) 官方从0.40.15加入MiMo支持；本机11-29 CLI/API均为0.40.18，高于该版本，具备名义兼容性，未实测。无需为此升级。
- [Ollama issue #19711](https://github.com/ollama/ollama/issues/19711) 报告0.40.15–0.40.17-rc0 Linux 上 MiMo tool_calls arguments 经常为空；公开报告非本机事实，0.40.18是否修复未证实。工具验收必须验证非空且精确匹配 schema 的参数、结果回传及二次回复。不可用模型名称命中替代参数正确性。
- [小米发布说明](https://mimo.mi.com/docs/en-US/news/latest/v2-6) 区分发布的 SFT checkpoint 与后续 RL 研究结果，不用更高 RL 分数冒充可下载模型成绩。

## 厂商同表成绩（非 PACS / 非4-bit实测）

| 项目 | Qwen3.5-9B | MiMo SFT | 差值 |
|---|---:|---:|---:|
| SWE Verified (avg@3) | 60.0 | 61.1 | +1.1 |
| SWE Pro (avg@3) | 32.0 | 44.6 | +12.6 |
| AutomationBench v1.0.6 (avg@1) | 5.0 | 30.3 | +25.3 |
| Terminal Bench 2.1 (avg@1) | 27.0 | 37.1 | +10.1 |
| Toolathlon-Verified (avg@1) | 25.9 | 35.2 | +9.3 |
| OfficeQA (avg@1) | 9.0 | 19.5 | +10.5 |
| JobBench (avg@1) | 2.6 | 18.3 | +15.7 |
| MiMo Visual Coding mini (avg@1, internal) | 61.7 | 64.0 | +2.3 |

来源：上方小米官方模型卡；为厂商报告的同表对照，不是独立复测，也不保证低上下文/非思考/Q4 量化/本机 Agent 的结果。绝对成绩仍有限；不代表所有通用问答、中文、视觉 OCR、安全拒绝等任务均优。未取得可信的同条件 M4 16GiB 实测比较。部分公开页面完整打开失败，以可取得的官方索引内容为依据；未逐一验证完整 checkpoint hash、精确 Ollama manifest、底层 tensor/量化细节或 issue 修复状态。

## 内存与试验设计

两者 6.6GB 约6.15GiB 磁盘量级；若以暂定5GiB非模型余量作账面参考，16-5-6.15≈4.85GiB 供运行时/KV/计算缓冲等（粗算，不是实际 footprint）。MiMo config 对8个全注意力层、4个KV heads、256 head dim、16-bit KV 假设，2K KV=64MiB、4K=128MiB；不含 GDN recurrent state、allocator、vision/Metal、cache 或预分配。不能把同体积当成内存安全证明。

先独立快速 Swap watchdog 与卸载失败路径回归，再单模型、并发1、2K、128输出、非思考、无工具/图片，严格一致条件下分别测两者；冷/热区分，默认参数单独测试，先不改变采样/上下文/后端多个变量。记录 prompt_eval_count、eval_count、load_duration、首内容/首token、decode tok/s、系统 Swap 采样峰值、pressure、Runner footprint、实际后端、任务正确性。继续保留原 128MiB 增量、allocated free 384/256MiB、pressure 30/25%、throttled=0、数据卷20GiB、240s、结束60s观察门槛；不因新模型而放宽。独立 API 通过后测试同一合成中文、JSON、最小只读 tool（非空参数+结果回传）、代码测试、视觉 ROI 及 DSH，随后依据任务成功率/耗时/资源/清理选择主力。TRAE/WorkBuddy未获安装授权。

## 本机预检证据（采集于2026-11-29 23:25:08 UTC+8；不是12-01实时数据）

| 项目 | 结果 |
|---|---|
| Swap total/used/free | 2048 / 786.44 / 1261.56 MiB；与21:52快照 used一致 |
| Pressure free / throttled | 63% / 0 |
| 内置数据卷 / 外置SSD余量 | 113GiB / 929GiB |
| 18861 listener / 旧PID 64853 | 无 / 无匹配进程 |
| Ollama CLI/API | 0.40.18（历史0.40.16，升级原因未核实） |
| Ollama listener | 127.0.0.1:11434 |
| 已安装 / 驻留 | qwen3.5:4b ID 7f3251fa6878、4.0GB / 空 |
| launchctl OLLAMA_MODELS/HOST/NO_CLOUD | 输出空，实际 server 配置 UNKNOWN |
| 外置模型目录 | 存在，合计23G；不等于当前 Ollama 实际写入位置 |

当前下载 gate BLOCKED：需先核实实际 Ollama server 的模型存储与禁用云端配置。launchctl 空不证明云端启用或存储回退；外置目录存在也不证明实际写入路径。参考 [Ollama FAQ](https://github.com/ollama/ollama/blob/main/docs/faq.mdx)（环境变量或 server.json 可禁用云功能）。只读确认进程允许列出的环境键、当前本地模型 FROM blob 路径及 server.json 的 disable_ollama_cloud 布尔值；不导出全量环境/配置，不读取凭据目录，不擅自修改或重启。必要时另行审批隔离 Ollama 服务而非覆盖生产配置。当前未下载任何模型、未推理、未变更生产配置。
