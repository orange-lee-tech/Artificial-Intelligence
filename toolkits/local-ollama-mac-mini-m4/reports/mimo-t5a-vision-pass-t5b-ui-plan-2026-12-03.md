# MiMo T5-A视觉实测通过与T5-B界面理解预实验（2026-12-03）

用户提供Mac终端实测，并非助手远程执行。固定模型 `mimo-v2.6:9b-q4_K_M` digest cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86；Ollama API0.40.19 PID10411；禁云、4B基准及MiMo manifest校验通过。固定T5-A脚本SHA256 311193897b8136ab77489b221f5ed9d697f844ac23e7aeaf028e5a1eac797246，Mac合成图/评分PASS、监督8/8、dry-run PASS。/api/show明确返回completion、vision、tools、thinking；thinking仅声明未实际验证。真实单图推理回答 BLUE RED，三字段均true，T5A_RESULT=PASS，failures=[]。基础128×128合成图视觉路径实证；非通用视觉、真实桌面操作或生产验收。原T2/T2-R失败及T4-B严格格式失败保留。

| 指标 | 实测 |
|---|---:|
| 启动pressure free（dry-run/实际） | 69/70% |
| Swap基线total/used/free MiB | 1024/122.38/901.62 |
| Swap绝对首/峰/末MiB | 122.38/122.38/122.38 |
| 采样峰值增量MiB | 0 |
| 最低pressure free | 24% |
| 采样后代RSS峰值MiB | 6133.796875 |
| fast/slow samples | 259/66 |
| first_content_or_tool_seconds | 5.126857875002315 |
| prompt/completion tokens | 63/3 |
| decode tok/s | 26.697041967749975 |
| load_duration_ns | 4079941417 |
| total_duration_ns | 5233623083 |
| cleanup四项 | 全true |

证据mimo-t5a-gobljhkz。清理含60s观察；T4-B与本轮均未观察到新增Swap，绝对值未增加，但采样不是硬实时证明，仍非长期稳定性或生产验收。RSS不是完整统一内存footprint；3个输出token不足以代表持续速度。尚未取得本轮独立运行后快照，不将其视为当前状态。质量与整体效率优先，保持既有安全门槛，不为速度或内存数字盲目优化。

## T5-B下一步（Mac尚未执行）

新增 [pacs_mimo_t5b.py](../scripts/mac/pacs_mimo_t5b.py)，SHA256 32ed4ab0490cb0c434d8c510e0f9fb604700742fd56aef34ebd23a5037303751，从固定T5-A脚本派生，仅改合成图、任务与独立评分、自测、阶段标识。标准库生成416×232 RGB PNG（程序生成像素字体，不需安装库），合成控制面板显示 CI VM STOPPED / A START，AI MODEL LOADED / B UNLOAD。两按钮同色、CI在上、AI在下。要求根据图读取AI与CI状态，在AI/CI互斥规则下选择先用的按钮编号；提示不提供状态词或答案，预期 LOADED STOPPED B。分别检查三个任务字段、三词格式、无工具/Thinking。此为模拟界面状态及单步判断，不真实点击、执行CI或控制系统，不采集真实桌面截图，无TCC授权变化；真实截图、坐标定位、陌生界面以及受控执行仍待验证。固定一例可能受先验影响，不能当一般安全判断保证。

隔离环境实际compile PASS，生成PNG并打开检查文字可读，fixture/scorer PASS（正常及六个反例），HTTP监督器8/8 PASS，错答保留正确状态及性能。Mac仍需SHA校验、自测、dry-run、单次run。保持2K/128、think=false、temperature0、seed42、keep_alive0、启动30%/运行15%、Swap delta严格<128MiB、绝对Swap统计、240s、60s及其他门禁。确认词MIMO-T5B，证据mimo-t5b-*。不自动重试或调整门槛。合成图较大，真实图像编码资源尚待测。通过后优先推动只读真实截图/ROI与DSH独立profile接入所需最小验证，不反复颜色题。真实工具闭环、格式兼容、Thinking、Qwen9B对照、进程管理、OpenClaw/微信及CI均保留待办；不安装、不改生产配置。

```mermaid
flowchart LR
    A["T5-A 颜色/空间 PASS"] --> B["T5-B 合成界面状态"]
    B --> C["单步安全操作建议"]
    C --> D["真实截图/ROI只读"]
    D --> E["DSH受控工具与证据"]
```
