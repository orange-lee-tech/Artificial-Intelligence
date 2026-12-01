# PACS 本地工作站 — 当前待办与交接（2026-12-01）

**唯一主线：先部署并验收能跑能用的本地多模态模型，再逐步接工具箱、DSH、微信反馈；CI托管能力是明确要求，作为独立待办，不抢占当前推理主线。** 当前分支保留 Draft PR #2。状态：DONE=有证据的指定范围已完成；BLOCKED=存在明确阻断；TODO=未执行；PROPOSED=待研究/授权。未完成事项不得因新话题被移除。

| ID | 优先 | 状态 | 任务 / 下一步 | 验收或依赖 |
|---|---|---|---|---|
| AI-00 | P0 | DONE | 35B 当前组合生产验收失败，保留权重/runtime；P0 API通过、DSH wire通过 | G6.4报告；不重试35B |
| AI-01 | P0 | DONE | Ollama禁云修复（本次启动PASS） | 12-01 23:49:54+08日志 cloud disabled:true，CLI 0.40.19、loopback、4B保留、无驻留；重启后每次执行前复核 |
| AI-02 | P0 | TODO | 核实当前实际存储/挂载、资源快照；快速Swap watchdog与停止/卸载回归 | 分为下载前只读门禁、首次推理前监督回归；128MiB delta、30/25% pressure、throttled0；旧35B cleanup缺陷不能带入 |
| AI-03 | P0 | TODO | 下载 MiMo-V2.6-Distill-Qwen-9B Q4_K_M，锁定实际 digest/backend元数据 | AI-01、AI-02下载前门禁；仅pull不加载；监督器未通过禁止推理 |
| AI-04 | P0 | TODO | MiMo独立文本/JSON/工具参数/视觉ROI、冷/热、资源与卸载实测 | AI-03及AI-02完整监督回归；初始2K/128、thinking off验证、同级任务集；有界迭代，质量优先 |
| AI-05 | P0 | TODO | Qwen3.5-9B Q4_K_M同级对照；7B/8B仅按实际结果推进 | AI-04；4B仅基准/回退，先不预设主力 |
| TOOLS-01 | P0 | TODO | 盘点已有Python工具；定义最小契约，优先资源、只读文件、截图ROI、测试、任务状态 | 不复制已有功能；Schema/权限/超时/失败测试 |
| DSH-01 | P0 | TODO | 选中模型接DSH独立profile、capture及真实文本 | AI-04；复用已验证沙箱，不改生产profile |
| DSH-02 | P0 | TODO | DSH最小只读工具、截图视觉、拆分/验证/恢复 | TOOLS-01、DSH-01；TCC核实，非空工具参数 |
| WX-01 | P1 | TODO | 核查微信ClawBot官方账号/插件/主动通知限制及最小桥接选型 | 不假定OpenClaw已安装；先资料/本地模拟；不发送真实消息 |
| WX-02 | P1 | TODO | 绑定本人、双向消息、主动任务报告、用户反馈恢复 | WX-01、DSH-02；明确授权、身份校验、去重、限频；微信不是离线通道 |
| CI-00 | P1 | DONE | 空目录树初始化及空间核实 | 21项DIR_OK、LAYOUT=PASS、SSD余929GiB；250GiB仅逻辑预算，未创建VM/Runner |
| CI-01 | P1 | TODO | Mac ARM64完整VM托管接口选型与生命周期契约实现/实测 | CI-00；status/start/stop/submit/cancel/logs/artifacts/cleanup；AI/CI互斥；无需先部署F117 |
| CI-02 | P1 | TODO | GitHub私有可信repo ARM64 runner 注册、手动CI、失败/取消/清理 | CI-01，另行授权注册；不触发不可信PR |
| CI-03 | P1 | TODO | Gitee SaaS账户能力/ARM64核实、必要时Jenkins方案 | CI-01；官方接口，不开放家庭公网 |
| CI-04 | P2 | TODO | F117 x64 CI、T470s管理备用、核对实际磁盘归属 | 仅补充Mac；不重复计算TS900容量 |
| OPS-01 | P2 | TODO | TRAE CN、WorkBuddy接入 | 本地模型与DSH稳定后；不提前安装 |
| DOC-01 | P0 | DONE | 本轮架构与待办入GitHub Markdown Mermaid，目录脚本入库 | 文档提交不等于设备执行；渲染视觉检查未完成 |

## 最新实测（2026-12-01 23:49 UTC+8）

目录初始化与禁云恢复通过，详见 [本轮实测报告](../../../toolkits/local-ollama-mac-mini-m4/reports/workstation-layout-cloud-policy-2026-12-01.md)。Ollama版本已变为0.40.19，实际存储与新资源基线需复核；首次推理仍受 watchdog/卸载回归约束。下一步仅下载指定MiMo Q4_K_M，不直接run。

## 历史阻断与修复依据（2026-12-01）

2026-12-01 本机输出：`OLLAMA_MODELS=/Volumes/SSD/AI-Workspace/models`；`OLLAMA_NO_CLOUD=0`；`server.json` 不存在；日志 15:28:05.395+08:00 明确 `Ollama cloud disabled: false`。这是禁云 gate FAIL，未证明曾调用云模型。模型下载/推理仍暂停。参考 [Ollama FAQ](https://docs.ollama.com/faq)：server.json 设置 disable_ollama_cloud=true 或 NO_CLOUD=1，重启后检查新日志。修复建议：确认当前无驻留/活动任务，若 server.json 仍不存在，以排他创建写入单键，用户正常退出并重新打开 Ollama；若文件已存在，停止并审查，不覆盖；不强杀、不修改其他配置。若重启后仍 false，阻断并检查配置来源；不能仅凭创建文件宣称禁云成功。回滚只在确认新文件未改变且用户授权时处理。此轮仅提供执行建议，未在本机写文件/重启。实际模型目录、禁云、版本、资源快照重启后复核。

## 归档规则

架构图使用 GitHub Markdown Mermaid，关键决策、失败和待办有日期、状态、验收证据；不同复杂度用拓扑/流程图或表格，不为简单记录强行作图。每次取得实证更新对应条目及报告。源码/脚本只在明确范围内提交，原始日志、账号、凭据、私密截图不入库。当前没有自动后台同步机制。遇到中断从此文件的 BLOCKED/TODO 和最近 commit 恢复，不用对话记忆代替状态。
