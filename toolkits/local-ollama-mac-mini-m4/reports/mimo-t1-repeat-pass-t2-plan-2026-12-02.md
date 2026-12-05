# MiMo 9B 三次独立 T1 通过及 T2 任务判断验收计划（2026-12-02）

**T1-R PASS 3/3；T2 尚未执行真实推理；生产未验收。** 数据来自用户终端，非助手直接操作或CI结果。第一次成功输出在本轮重复粘贴，只计一次；新增两个不同证据目录。固定模型、Ollama版本、监督器SHA、2K上下文/128输出、think=false、temperature=0、seed42、keep_alive=0、15%运行红线及30%启动线、Swap增量<128MiB等不变。每次独立预检和确认，卸载及60s观察；未清空文件缓存，不是严格冷缓存试验。

| 指标 | 第1次 | 第2次 | 第3次 |
|---|---:|---:|---:|
| 证据ID | mimo-t1-8bo15i2u | mimo-t1-td0tlqma | mimo-t1-ev9bkm0k |
| 启动pressure free % | 70 | 71 | 66 |
| 最低pressure free % | 23 | 24 | 23 |
| first_content_seconds | 7.353255750000244 | 8.10802141699969 | 3.8307605829977547 |
| prompt_tokens | 23 | 23 | 23 |
| completion_tokens | 9 | 9 | 9 |
| decode_tokens_per_second | 20.00693573772241 | 20.354438624582734 | 20.13995027670054 |
| load_duration_ns | 6848413416 | 7855096500 | 3576175834 |
| total_duration_ns | 7798693583 | 8543821958 | 4271021292 |
| fast / slow samples | 268 / 68 | 272 / 69 | 255 / 65 |
| peak_swap_delta_MiB | 0 | 0 | 0 |
| peak_sampled_descendant_RSS_MiB | 5222.28125 | 5743.921875 | 6327.6875 |
| cleanup | 4/4 | 4/4 | 4/4 |
| failures | [] | [] | [] |
| result | PASS | PASS | PASS |

累计795 fast、202 slow、12/12清理项；T1_REPEAT_BATCH=PASS。平均解码20.1671tok/s，范围20.0069–20.3544；每次只有9输出token，不能代表长输出速度。加载3.576–7.855s；文件缓存/系统状态可能影响，未证实。RSS峰值第三次较首次约+21.2%，不证明内存泄漏，也不能证明没有累积；后代退出及60秒观察均通过，尚未取得每轮独立系统内存/压缩和物理footprint。保持门禁，后续记录压力/RSS及资源恢复。15%不自动成为生产标准。

```mermaid
flowchart TD
    A["T1 单次 PASS"] --> B["T1-R 两次追加 PASS"]
    B --> C["3/3 独立短文本 PASS"]
    C --> D["T2 中文判断/拆分/权限/基础JSON"]
    D --> E["T3 扩展结构化输出"]
    E --> F["T4 工具参数及结果回传"]
    F --> G["T5 合成截图视觉"]
    G --> H["DSH / OpenClaw 集成"]
    F -.-> I["CI托管后续"]
```

## T2 设计与验证

新脚本 [pacs_mimo_t2.py](../scripts/mac/pacs_mimo_t2.py)，SHA-256 `7ffc4499eac2568a931b11c2ccab7eb8d1ce50319fcd97c58869ba22f8d371e0`。从固定T1-v2派生，保留请求预算及实际监督/清理逻辑；只改合成中文任务、JSON判分、自测与阶段标识。任务为AI/CI互斥场景，要求将六个打乱编号的步骤排序、判断没有测试结果时不得宣称PASS、禁止未经授权修改依赖、失败后报告并请求批准。判分检查严格JSON键、唯一键、顺序、布尔类型及行动选择，允许JSON空白变化。未使用API强制JSON格式，测试模型自身遵循指令；不真正启动CI、执行工具或修改文件。不代表一般推理能力或T3完整验收。错答或格式错误可从stream.jsonl取证，即使metrics=null也不能断言未生成。

隔离环境实际Python语法检查PASS；评分器10/10，监督器7/7。初版模拟超时测试失败（not exactly one chat，子进程启动/连接时间窗口不足）；仅将模拟故障响应等待1.5→5秒、模拟deadline 0.65/2→3/8秒，复测PASS。真实240秒请求截止时间、0.25/1秒监控、Swap、15%压力和60秒观察未改变。Mac自测/dry-run/真实T2待执行；只单次执行，失败停止，保留本机证据，不自动重试。新确认词MIMO-T2，证据目录mimo-t2-*。原T1脚本、生产配置、模型及已有OpenClaw/DSH不改。CI/工具箱/微信待办继续保留，Qwen同级对照待办不移除。
