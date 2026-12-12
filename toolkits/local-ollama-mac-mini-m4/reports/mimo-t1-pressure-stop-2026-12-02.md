# MiMo 9B 首次受控推理 — 内存压力停止、清理通过（2026-12-02）

**T1 NOT_PASSED；不是模型能力失败的证据。** 实测证据来自用户终端输出。首次任务按已归档监督器运行，未改变生产配置、未降低门槛。保留模型和证据，不自动重试。

## 1. 固定测试条件

- MiMo `mimo-v2.6:9b-q4_K_M`，digest `cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86`，GGUF / llamacpp；Ollama 0.40.19 PID10411，禁云通过。
- 监督器 `pacs_mimo_first_inference.py` SHA-256 `9844204fc7098404c6d84b42013325c6ad489b69f8277839e855994c7d63e250`；用户本机 SHA PASS、自测7/7、dry-run PASS，明确输入 MIMO-T1；4B与MiMo manifest校验通过。
- 单次合成文本请求，2K context、128输出上限、think=false、temperature=0、seed42、keep_alive=0；要求精确输出 PACS-MIMO-TEXT-OK。没有图片、工具调用或Agent任务；用户确认其他框架空闲/CI VM关闭，不是全局独占锁。
- 基线 Swap total/used/free 0/0/0 MiB；pressure free 75%，throttled0。门槛保持 preflight >=30%、运行 >=25%、throttled0、Swap增量<128MiB；请求240秒，清理后观察60秒。

## 2. 结果

| 项目 | 实测 |
|---|---|
| T1 | NOT_PASSED / passed=false |
| 错误 | slow: pressure gate failed；RuntimeError: generation failed or aborted |
| metrics | null（无可验收的完整生成指标） |
| fast/slow samples | 286 / 73（含清理观察） |
| peak sampled Swap delta | 0 MiB |
| min sampled pressure free | 23% |
| peak sampled descendant RSS | 5524.171875 MiB（约5.39GiB） |
| cleanup | true |
| client_exited | true |
| unload_ack | true |
| runner_absent | true |
| observation_complete | true |

```mermaid
flowchart TD
    A["Mac自测7/7及预检PASS"] --> B["单次MiMo文本请求"]
    B --> C["慢速资源门禁失败 / 最低23%"]
    C --> D["自有客户端退出"]
    D --> E["MiMo卸载确认"]
    E --> F["无驻留 / 已观察Runner退出"]
    F --> G["60秒观察完成"]
    G --> H["T1 NOT_PASSED / cleanup PASS"]
    B -.-> I["全程采样Swap增量0"]
```

与历史35B试验（Swap增量786.44MiB、cleanup未通过）不同，此轮实际内存压力门禁触发且清理四项通过。不能由零采样Swap推断不存在瞬态超调，也不能将 RSS 当作Metal/统一内存完整占用。不同运行时/负载/初始状态非严格A/B。最低23%足以违反25%门槛；源码 slow() 的错误标签也覆盖 throttled非零，确切触发样本、时间及模型加载/生成阶段待核。metrics=null 不是证明未产生任何token。已读监督器源码：故障发生时主动停止客户端，再请求卸载；清理项按当时 /api/ps 和已观测进程检查，非证明全部服务端瞬态执行均可见。

## 3. 下一步（不启动推理）

本机证据目录 `/Volumes/SSD/AI-Workspace/evidence/mimo-t1-kw_rb9ut`：result.json、fast.jsonl、slow.jsonl、stream.jsonl、worker.err。读取时间序列、最早error、压力最低点、runner RSS/PID及流式记录数量/是否done；核查当前资源、驻留、MLX端口，必要时从Ollama server.log提取本轮加载/内存预算与上下文参数的相关记录。原始日志留本机，不提交隐私/凭据。

先区分模型加载/预填充/解码/清理阶段；核实实际上下文、并发与运行时内存预算，再评估单变量降低上下文或其他有证据的受控配置；不得预先保证有效。若无法通过既定门槛，再比较同级Qwen或7B/8B。保持25%与128MiB门槛，不重新下载、升级、重启或修改生产配置，不启动4B/35B、不展开CI/微信支线。待证据明确后再决定下一次授权推理；首次功能验收未通过，工具/视觉/DSH仍待办。

## 4. 补充实机取证及用户授权的15%单变量复测（2026-12-02）

用户提供原T1时间序列及Ollama日志，确认停止阶段为模型加载，非生成质量问题：首样本75%，约10秒57%，约11秒25%，约12.072秒23%（throttled=0，RSS 5524.171875MiB，唯一slow错误）；下一样本61%、后代RSS 0。fast 286样本/72.285s/max gap 0.264s/0错误，slow 73样本/72.393s/max gap 1.023s/1错误。stream.jsonl 0行0字节，worker.err空。07:04:53.573+08:00 服务端记录 client connection closed before llama-server finished loading, aborting load；随后 Load failed / context canceled，HTTP 499、12.18s。07:13:23+08:00 最新只读快照 pressure free 68%、Swap 0/0/0、Swapins/outs 0、throttled0、ollama ps空。以上证明已观察到加载取消和恢复，不是完整模型推理成功。

实际 llama.cpp / Metal 日志：33/33层GPU offload，n_seq_max=1，n_ctx=n_ctx_seq=2048，n_batch=n_ubatch=512；CPU_Mapped model buffer 545.62MiB，MTL0_Mapped 795.72+4016.53MiB，FP16 KV 64MiB（8层），RS 50.25MiB，MTL0 compute 106.02MiB，CPU compute 34.02MiB，CPU output 0.95MiB。第二次Metal初始化之后加载被取消。这些是分配日志，不能相加当作完整物理footprint；KV减半仅约32MiB，不能先验解决加载瞬态。

```mermaid
flowchart LR
    A["75% / 0s"] --> B["57% / 10s"]
    B --> C["25% / 11s"]
    C --> D["23% / 12s：旧门禁触发"]
    D --> E["HTTP 499 / 加载取消"]
    E --> F["61% / 下一采样"]
    F --> G["60s观察完成"]
```

用户明确授权将运行内存停止线设为15%。本次将授权落实在MiMo T1实验监督器，不追溯改变旧试验结论，不修改其他模型脚本或生产配置。新文件 [pacs_mimo_first_inference_v2.py](../scripts/mac/pacs_mimo_first_inference_v2.py) 从原固定SHA脚本派生，仅替换运行条件中的25为15（15允许，低于15失败），其余逐字节不变。启动仍>=30%，throttled=0，Swap delta严格<128MiB，allocated free 384/256MiB，内置/外置盘、监控、240s、60s观察及请求参数全部不变。新SHA-256 `0194aecd9421e25feb430a8b2bee6c54731644e73017cacac51735a9a7492e3c`；原脚本SHA保持不变。隔离环境实测：Python compile PASS，原7/7模拟监督测试PASS，提取实际AST门禁表达式的7/7边界测试PASS（14拒绝、15/23/25/100允许、101拒绝、throttled非零拒绝）。真实Mac自测及新门槛推理待执行。不是全系统内存保证，1秒压力采样间可急降，Swap和停止链路保留；如再次失败先取证，不连续自动重试。15%目前为用户批准的实验策略，是否用于生产/其他工作负载待实际验收。保持OpenClaw、DSH、CI空闲，不启动4B/35B。
