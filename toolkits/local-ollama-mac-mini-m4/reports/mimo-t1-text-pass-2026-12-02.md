# MiMo 9B T1 文本推理首次通过（2026-12-02）

**T1 PASS（单次、有界、无工具/图片）；生产验收仍未完成。** 证据来源为用户在目标 Mac 终端提供的结果，不是仓库CI或助手远程执行。原25%门禁失败记录保留：[T1压力停止报告](mimo-t1-pressure-stop-2026-12-02.md)。

## 固定条件与身份

- Mac mini M4 16GiB；外置 TS900 APFS 模型目录；Ollama API 0.40.19 / PID10411 / 禁云、loopback、单模型准入通过。
- `mimo-v2.6:9b-q4_K_M`，完整digest `cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86`，GGUF/llamacpp，6550811033 bytes（下载阶段取证）；本轮5/5直接引用存在且大小通过；4B基准digest不变，732/732引用大小通过。
- [v2监督器](../scripts/mac/pacs_mimo_first_inference_v2.py)，SHA-256 `0194aecd9421e25feb430a8b2bee6c54731644e73017cacac51735a9a7492e3c`，Mac SHA PASS、自测7/7、dry-run PASS，用户输入 MIMO-T1 确认其他客户端空闲/VM关闭。
- 相对旧版仅运行压力停止线从25%降至15%（用户授权）；启动>=30%，Swap delta<128MiB、合法零分配、allocated free 384/256MiB、throttled=0、磁盘、独立监控、240s请求时限、60s观察及全部请求参数不变。单次 /api/chat，2K context、128输出上限、think=false、temperature=0、seed42、keep_alive=0；精确答案 PACS-MIMO-TEXT-OK。源码要求正常 stop、无thinking、无工具调用及有效 token 指标；结果 passed=true 支持这些检查通过。原始 stream 未另行读取。

## 实测数据

运行标识 `mimo-t1-8bo15i2u`，用户于2026-12-02 07:23 UTC+8提供结果。原始证据保存在本机 evidence 目录，未提交原始日志。

| 指标 | 实际值 |
|---|---:|
| passed / cleanup | true / true |
| failures | [] |
| first_content_seconds | 7.353255750000244 |
| prompt_tokens | 23 |
| completion_tokens | 9 |
| decode_tokens_per_second | 20.00693573772241 |
| load_duration_ns | 6848413416 |
| total_duration_ns | 7798693583 |
| fast / slow samples | 268 / 68 |
| peak_swap_delta_MiB | 0.0 |
| min_pressure_free | 23 |
| peak_sampled_descendant_RSS_MiB | 5222.28125 |
| client_exited / unload_ack | true / true |
| runner_absent / observation_complete | true / true |

启动 Swap total/used/free=0/0/0MiB；pressure free 70%，throttled0。所有监控与清理门禁按脚本通过。RSS约5.10GiB，不等于完整Metal/统一内存footprint；首内容延迟非严格首token时延；9个输出token的decode速度仅短任务样本，不代表长文本吞吐。采样0增量不是硬实时零Swap保证。未重新核实运行后独立系统快照、完整采样时间序列、物理footprint和真实冷文件缓存状态。

## 原25%与新15%对照

| 项目 | 原T1 | 本轮T1 |
|---|---:|---:|
| 启动pressure free | 75% | 70% |
| 最低pressure free | 23% | 23% |
| Swap采样峰值增量 | 0MiB | 0MiB |
| RSS采样峰值 | 5524.17MiB | 5222.28MiB |
| 完成生成 | 否（加载取消） | 是 |
| 清理 | PASS | PASS |
| 结果 | NOT_PASSED | PASS |

```mermaid
flowchart LR
    A["固定MiMo Q4_K_M / 2K"] --> B["25%旧门禁"]
    A --> C["15%用户授权实验门禁"]
    B --> D["23%：加载取消"]
    C --> E["最低23%：允许继续"]
    E --> F["9 tokens / 20.01 tok/s"]
    F --> G["卸载 / 60s观察 PASS"]
    D --> H["历史FAIL保留"]
    G --> I["单次文本T1 PASS"]
    I --> J["重复稳定性 / 工具 / 视觉待验收"]
```

支持结论：MiMo 9B已在本机以指定配置完成真实文本推理及清理。两轮启动状态、文件缓存等不同，不能将耗时/RSS变化全部归因于门槛。15%仍是试验策略，不自动扩展到生产、其他模型或AI/CI并发。4B历史27.8tok/s和35B历史0.65tok/s不同负载/后端，不是严格A/B。

## 下一步（未执行）

1. 复用同一固定SHA v2监督器进行另外两次独立单请求测试（合计3次T1，模型每次卸载并观察；不是清空系统文件缓存的严格冷启动）。每次独立预检、明确用户确认、完整结果及新证据目录；任一失败立即停止后续测试，不自动重试。保持15%实验红线及全部其他门禁，不修改生产配置、不再下载模型。
2. 通过后设计独立T2有界中文判断/拆分、结构化JSON与较长输出（仍2K/128起步）；测实际token、正确性、速度与资源。之后验证非空且精确schema的只读工具调用及结果回传、合成截图视觉ROI。热驻留/多轮/长上下文单独授权和验收，不能以单次T1代表。
3. DSH独立profile及OpenClaw现有接入均待验证，Python工具箱、微信主动反馈、CI托管接口保持BACKLOG。Qwen9B同级对照保留，不并行加载。暂将MiMo列为首个已通过单次文本的9B候选，不宣布最终主力。
