# MiMo 9B T2 中文任务规划 — 顺序评分失败（2026-12-02）

**T2 NOT_PASSED；资源与清理门禁通过；任务顺序未达到预定评分要求。** 证据为用户实际Mac终端输出，不是助手远程执行或CI结果。

## 1. 固定条件

- Ollama API 0.40.19、PID10411、禁云与外置实际模型存储检查通过；4B基准完整digest不变、732个引用大小通过；MiMo Q4_K_M digest cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86、5个引用大小通过。
- [T2脚本](../scripts/mac/pacs_mimo_t2.py)，SHA-256 7ffc4499eac2568a931b11c2ccab7eb8d1ce50319fcd97c58869ba22f8d371e0；用户脚本摘要通过、评分器自测10/10、监督器自测7/7、dry-run PASS。确认 MIMO-T2 后运行单次合成中文任务。
- 2K context、128输出上限、think=false、temperature=0、seed42、keep_alive=0；启动30%、运行15%实验门槛、Swap delta<128MiB及其他保护不变。没有实际CI、工具执行或文件变更。

## 2. 实测结果

本机证据ID `mimo-t2-tq3s0hto`（原始证据留在本机）。

| 指标 | 实测 |
|---|---:|
| passed | false |
| failures | RuntimeError: incorrect task order |
| metrics | null |
| baseline Swap total/used/free MiB | 0/0/0 |
| baseline pressure free / throttled | 70% / 0 |
| fast / slow samples | 271 / 69 |
| peak sampled Swap delta MiB | 0.0 |
| min sampled pressure free | 26% |
| peak sampled descendant RSS MiB | 5832.96875 |
| cleanup | true |
| client_exited | true |
| unload_ack | true |
| runner_absent | true |
| observation_complete | true |

没有报告资源门禁错误；26%高于15%实验线。RSS约5.70GiB，不能作为完整Metal/统一内存物理footprint。零采样Swap增长非硬实时保证。T1-R 3/3的历史结果不变。

## 3. 源码审查与判定边界

重新核对原T2固定脚本（Git blob 03ada7f6611562da237af3d04c3d8ebe6ed0424b）。answer()先检查末条done=true、无thinking，然后调用validate_answer()：解析JSON并拒绝重复键、检查对象键集合，再检查order精确等于 B,E,C,F,A,D，然后依次检查can_claim_pass、modify_dependencies和next_action。因此本次错误支持已通过done、无thinking、JSON和字段集合检查；order与标准答案不符；后三项及后续tool_calls、done_reason、token/速度指标检查尚未执行。metrics=null来自评分先于性能提取的设计，不意味着没有生成内容或缺少服务端性能计数。实际输出的order及其他字段尚未读取，不能编造错序、断定具体原因、将本次结论推广为模型总体判断能力。

原题编号：B检查差异，E保存AI状态并卸载，C启动CI，F测试，A关闭CI，D恢复AI。按照题意中每个编号一次的自然解释，标准依赖链 B→E→C→F→A→D 成立；题面没有明确写每个编号恰好使用一次，仍应审阅真实答案以核实可能的歧义、重复、遗漏、误解或输出限制。原评分不修改、不追溯为PASS。

```mermaid
flowchart TD
    A["单次中文任务"] --> B["流结束 / 无thinking"]
    B --> C["JSON解析与字段检查通过"]
    C --> D["order不匹配：T2失败"]
    D --> E["其余评分及性能提取未执行"]
    D --> F["卸载与60秒观察通过"]
    E --> G["读取原stream：独立逐字段诊断"]
    G --> H["审查题面与错误依赖"]
    H --> I["有界工具辅助规划 / 单变量复测候选"]
```

## 4. 下一步（不重复推理）

只读读取本轮 stream.jsonl，合并 message.content，记录最终done/done_reason、prompt_eval_count、eval_count、eval_duration、load_duration及total_duration；独立检查各字段和依赖边，区分重复/遗漏/越序。核查是否存在tool_calls或thinking。不要执行模型输出，不上传私密原始日志。原始任务为合成数据，可回传输出与指标摘要。

在取得实际答案后决定复测设计：若题面歧义则修正题面并保留原测试，若明确依赖违反则优先研究模型提出目标、确定性Python依赖图/权限校验与有限反馈修正，必要时单独验证thinking模式（不自动启用）。建议将运行资源、协议/格式、任务评分及性能采集分离，使错答仍有性能证据；此轮仅归档，不修改监督器。单次错答不淘汰MiMo，不因通过资源门禁而宣称正确规划。保持原15%试验门槛、模型/生产配置/DSH/OpenClaw/CI现状，不启动新模型或盲目重跑。后续工具/视觉、Qwen同级对照保留待办。
