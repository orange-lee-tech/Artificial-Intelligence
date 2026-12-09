# PACS 本地工作站 — 当前待办与交接（2026-12-01）

**唯一主线：先部署并验收能跑能用的本地多模态模型，再逐步接工具箱、DSH、微信反馈；CI托管能力是明确要求，作为独立待办，不抢占当前推理主线。** 当前分支保留 Draft PR #2。状态：DONE=有证据的指定范围已完成；BLOCKED=存在明确阻断；TODO=未执行；PROPOSED=待研究/授权。未完成事项不得因新话题被移除。

| ID | 优先 | 状态 | 任务 / 下一步 | 验收或依赖 |
|---|---|---|---|---|
| AI-00 | P0 | DONE | 35B 当前组合生产验收失败，保留权重/runtime；P0 API通过、DSH wire通过 | G6.4报告；不重试35B |
| AI-01 | P0 | DONE | Ollama禁云修复（本次启动PASS） | 12-01 23:49:54+08日志 cloud disabled:true，CLI 0.40.19、loopback、4B保留、无驻留；重启后每次执行前复核 |
| AI-02 | P0 | DONE | 指定监督器验收：Mac模拟7/7、原25%加载取消清理PASS、15%单次文本T1清理PASS | 仅该范围；15%实验策略、启动30%、Swap delta<128MiB、throttled0等保留；其余真实异常路径未全面验证 |
| AI-03 | P0 | DONE | MiMo 9B Q4_K_M下载与存储验证PASS | 2026-12-02 digest cc58eacf0e3e…，6550811033 bytes，llamacpp/GGUF，5/5引用大小通过 |
| AI-04 | P0 | TODO | MiMo基础文本/视觉、T6-A自主工具及T6-B实际证据续接PASS；进入DSH受控接入 | 保留独立规划失败、视觉泛化、Thinking、动态反馈及生产待验收；原红线不变 |
| AI-05 | P0 | TODO | Qwen3.5-9B Q4_K_M同级对照；7B/8B仅按实际结果推进 | AI-04；4B仅基准/回退，先不预设主力 |
| TOOLS-01 | P0 | TODO | 盘点已有Python工具；定义最小契约，优先资源、只读文件、截图ROI、测试、任务状态 | 不复制已有功能；Schema/权限/超时/失败测试 |
| TOOLS-02 | P0 | TODO | 宿主初步只读盘点完成：Chrome已列出RSS约1.32GiB，DSH及控制链保护，未知node保留 | 不自动关闭应用、不阻断模型主线；后续按资源需求核实服务映射、退出收益、身份授权及恢复 |
| TOOLS-03 | P0 | TODO | T6-A工具选择及T6-B实际证据续接PASS；T5-R纠错FAIL保留 | 动态决策负反馈、真实状态/授权与恢复待验收；红线不变 |
| DSH-01 | P0 | BLOCKED | Ollama 0.40.21 只读兼容探针 PASS：CLI/API、loopback、外置模型目录、禁云双证据、两模型完整 Manifest、MiMo 四项能力、模型空闲、MLX 18861、DSH CLI、磁盘/Swap/pressure 均通过；未做推理 | 显式 allowlist 0.40.19/0.40.21→更新 SHA 依赖链→Mac 自测/dry-run→零转发 capture→一次监督式 MiMo direct API 短推理→DSH 单轮真实推理 |
| DSH-02 | P0 | TODO | DSH最小只读工具、截图视觉、拆分/验证/恢复 | TOOLS-01、DSH-01；TCC核实，非空工具参数 |
| WX-01 | P1 | TODO | 盘点已部署OpenClaw与现有微信ClawBot接入、核实版本/绑定/主动通知限制 | 用户确认已部署且ClawBot由此接入；不重复安装、不重绑、不更改配置；仅只读盘点/本地模拟 |
| WX-02 | P1 | TODO | 复用既有微信绑定（实际状态待核验）、接入本地模型、双向消息/主动报告/反馈恢复 | WX-01、DSH-02；明确授权、身份校验、去重、限频；微信不是离线通道 |
| CI-00 | P1 | DONE | 空目录树初始化及空间核实 | 21项DIR_OK、LAYOUT=PASS、SSD余929GiB；250GiB仅逻辑预算，未创建VM/Runner |
| CI-01 | P1 | TODO | Mac ARM64完整VM托管接口选型与生命周期契约实现/实测 | CI-00；status/start/stop/submit/cancel/logs/artifacts/cleanup；AI/CI互斥；无需先部署F117 |
| CI-02 | P1 | TODO | GitHub私有可信repo ARM64 runner 注册、手动CI、失败/取消/清理 | CI-01，另行授权注册；不触发不可信PR |
| CI-03 | P1 | TODO | Gitee SaaS账户能力/ARM64核实、必要时Jenkins方案 | CI-01；官方接口，不开放家庭公网 |
| CI-04 | P2 | TODO | F117 x64 CI、T470s管理备用、核对实际磁盘归属 | 仅补充Mac；不重复计算TS900容量 |
| OPS-01 | P2 | TODO | TRAE CN、WorkBuddy接入 | 本地模型与DSH稳定后；不提前安装 |
| DOC-01 | P0 | DONE | 本轮架构与待办入GitHub Markdown Mermaid，目录脚本入库 | 文档提交不等于设备执行；渲染视觉检查未完成 |

## 最新阻断（2026-12-09）

DSH capture自测PASS，但基础预检固定API 0.40.19比较失败；实际版本未知，未创建capture目录或启动DSH。先只读核实运行时变化，不跳过校验或重启。见[版本阻断报告](../../../toolkits/local-ollama-mac-mini-m4/reports/dsh-mimo-capture-version-block-2026-12-09.md)。

## 历史DSH预检（2026-12-05）

DSH 0.2.2-rc.3、sandbox-exec/PyYAML、四个保护文件及历史v3指纹核实，Ollama无驻留。新增独立capture-only入口，隔离wire/HTTP测试通过，Mac待执行；不重跑35B、不改生产。见[DSH指纹与capture方案](../../../toolkits/local-ollama-mac-mini-m4/reports/dsh-mimo-capture-preflight-2026-12-05.md)。

## 历史实测及DSH入口（2026-12-05）

T6-B 9/9 PASS，原始证据复核通过，裸JSON六字段正确，Swap绝对271.44MiB/增量0、最低24%、清理4/4。进入DSH-01只读接入预检及独立profile capture，不重复合成题、不跑35B、不改生产配置。见[实测及接入入口](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t6b-continuation-pass-dsh-entry-2026-12-05.md)。

## 历史实测与续接（2026-12-05）

T6-A真实工具选择、条件计划PASS；Swap净增量及换页速率0、绝对271.44MiB、最低25%、清理4/4。T6-B读取原始证据并重新验证后传回模型，隔离测试PASS，Mac待执行。见[实测及续接方案](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t6a-tool-pass-t6b-continuation-2026-12-05.md)。

## 历史实测与工具路线（2026-12-05）

T5-R实际A B NO，两个操作选择FAIL、未确认不能启动判断PASS；Swap绝对271.44MiB、净增量0、换页速率0、最低25%、清理4/4。停止同题重试，转T6-A合成目标规划/单步检查，隔离政策15/15、工具10/10、监督9/9，Mac待执行。见[实测及T6-A方案](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t5r-feedback-failure-t6a-tool-policy-2026-12-05.md)。

## 历史实测与决策级反馈（2026-12-05）

CAL资源通过（Swap绝对271.44MiB不变、换页速率0、最低23%、清理4/4），但实际输出AI MODEL LOADED STOPPED A，违反AI/CI互斥且格式错误，原NOT_PASSED保留。用户明确负反馈作用于模型决策而非红线；新增架构2.3，T5-R一次文本回放待实机。见[实测与反馈预实验](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t5b-cal-decision-failure-t5r-2026-12-05.md)。

## 历史授权与校准（2026-12-05）

用户批准一次256MiB单次/512MiB绝对Swap校准；新增换页速率、探针延迟观测及确定性feedback接口。原请求完全一致，隔离边界10/10、I/O4/4、监督9/9，Mac待执行；不自动重试，不改生产配置。见[校准报告](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t5b-calibration-feedback-2026-12-05.md)。

## 历史取证与阈值复核（2026-12-05）

T5-B首个越线+8.611s、峰值+8.867s，stream 0字节，观察末值/当前271.44MiB，当前68%、无驻留、throttled0。128MiB是保守试验净增量门禁而非硬件极限。候选256MiB单次及512MiB绝对上限校准待用户授权，不改现行阈值或自动重试。见 [T5-B补充取证及阈值复核](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t5b-swap-stop-2026-12-05.md)。

## 历史阻断（2026-12-05归档，T5-B）

T5-B真实推理因Swap增量147.37/149.06MiB触发128MiB红线停止，绝对末值271.44MiB、最低30%、清理4/4，metrics/score=null。视觉能力未判定；先只读核实恢复、资源时间线及中止阶段，不盲目重试或改变门槛。主线其他低风险准备保持。见 [T5-B资源停止报告](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t5b-swap-stop-2026-12-05.md)。

## 历史实测（2026-12-03，T5-A）

本机vision声明通过，128×128图像颜色空间识别PASS；Swap绝对首/峰/末122.38MiB，增量0、最低24%、清理4/4。进入T5-B合成界面识别及安全操作建议，隔离测试通过，Mac待执行。见 [T5-A实测与T5-B方案](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t5a-vision-pass-t5b-ui-plan-2026-12-03.md)。

## 历史主线（2026-12-03，23:22 UTC+8用户快照）

用户重申辅助工作不耽误模型主线。宿主只读盘点69%、Swap残留122.38MiB、无驻留；不退出应用。进入T5-A单张合成视觉预实验，固定模型vision能力预检、隔离像素及评分检查/监督8/8通过，Mac待执行；原安全门槛不变。见 [盘点与T5-A方案](../../../toolkits/local-ollama-mac-mini-m4/reports/host-inventory-t5a-vision-preexperiment-2026-12-03.md)。

## 历史实测与进程管理（2026-12-03）

T4-B严格格式失败，围栏内四字段正确；样本离线原评分兼容7/7（非Mac原始日志回读），Swap绝对首/峰/末122.38MiB、增量0、最低20%、清理4/4。用户提出进程识别、保留与自保护；ARCHITECTURE新增3.1、TOOLS-02新增。先只读盘点，不自动关闭或重跑同题。见 [实测及进程管理报告](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t4b-format-and-host-process-policy-2026-12-03.md)。

## 历史原则与预实验（2026-12-03）

用户明确质量与整体效率优先、串行优先但必要时并行、预实验驱动正式工作；已更新ARCHITECTURE长期原则。T4-A恢复核实：70%、无驻留、Swap残留122.38MiB，峰值+9.609s、最低19%在+10.060s，监控无错误。T4-B隔离回放脚本评分13/13、监督8/8，真实Mac待执行；绝对Swap统计新增，门禁不变。见 [恢复与预实验报告](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t4a-recovery-t4b-preexperiment-2026-12-03.md)。

## 历史实测（2026-12-03，T4-A）

T2-R失败补记；T4-A指定工具名及非空参数准确，Python纯函数计算正确，未执行计划；Mac自测15/15、8/8，真实PASS，清理4/4。Swap峰值122.38MiB、最低19%，接近原门槛；先只读核实时间线和恢复再推进结果回传。见 [T2-R与T4-A实测](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t2r-t4a-tool-pass-2026-12-03.md)。

## 历史诊断（2026-12-02，T2-R）

原T2答案完整取得：D B C F E A，违反E→C及A→D；其他3字段正确。生成正常stop，200/35 tokens、18.3556tok/s、首内容6.610s、总耗时8.513s。T2-R只反馈两条冲突，一次修正，独立评分及保留性能指标；隔离14/14、8/8通过，Mac待执行。见 [T2报告补充诊断](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t2-order-failure-2026-12-02.md)。原独立T2失败不变。

## 历史实测与阻断（2026-12-02，T2）

MiMo T2 NOT_PASSED（incorrect task order）；JSON及字段集合检查通过，其他字段和性能采集因评分提前退出而未完成。最低26%、Swap采样增量0、清理4/4。下一步只读读取本轮实际输出、逐字段和依赖诊断；不自动重试，不改门槛。见 [T2失败报告](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t2-order-failure-2026-12-02.md)。

## 历史实测与下一步（2026-12-02，T1-R）

T1-R 三次独立PASS，累计795次快速及202次常规采样，Swap增量0、最低23%、清理12/12。RSS峰值第三次较首次约高21.2%，后续观察，不判定泄漏。T2中文判断及基础JSON评分器已准备，隔离回归通过；真实T2未执行。见 [重复验收与T2方案](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t1-repeat-pass-t2-plan-2026-12-02.md)。

## 历史实测（2026-12-02，首次通过）

MiMo 9B Q4_K_M 在15%实验门槛下单次文本T1 PASS：首内容7.353s、23输入/9输出tokens、20.007tok/s、加载6.848s、总耗时7.799s、最低23%、Swap采样增量0、RSS峰值5222.28MiB、清理4/4。见 [T1通过报告](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t1-text-pass-2026-12-02.md)。当前追加两次独立重复试验，未执行；之后有界中文/JSON/工具/视觉及DSH验收。其他待办保留。

## 历史决策（2026-12-02，用户授权）

MiMo T1原失败确认为加载阶段取消，HTTP499、stream 0字节；07:13快照68%、Swap0、无驻留。用户将本轮MiMo运行红线从25%调整为15%，启动及其他安全门禁不变。新版脚本模拟7/7、边界7/7通过，Mac自测及单次真实复测待执行；原结果保留。见 [T1报告补充取证](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t1-pressure-stop-2026-12-02.md)。

## 历史实测与阻断（2026-12-02）

MiMo T1 NOT_PASSED（内存压力门禁）；最低23%、Swap增量0、后代RSS峰值5524.171875MiB、fast/slow 286/73、清理4/4含60秒观察。无完整生成指标。先读取本轮证据并确认当前恢复状态，再决定有依据的单变量调整；保持候选，不认定模型能力失败。见 [T1失败与清理实测](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-t1-pressure-stop-2026-12-02.md)。

## 历史实测（2026-12-02，下载）

MiMo下载PASS，Manifest校验实机9/9，固定完整摘要/格式/量化/后端、4B基准保留、Swap前后0；尚未推理。首次推理监督器Linux模拟7/7通过，Mac自测及受控首测待执行。见 [实测与监督器报告](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-download-and-t1-guard-2026-12-02.md)。

## 历史进展（2026-12-02）

实际4B API digest 匹配内容寻址 Manifest Blob，732/732直接引用大小正确，旧式 Manifest 非当前选中摘要。新版下载脚本支持v2索引及legacy，合成回归9/9通过，Mac dry-run/pull待执行；不跳过标签索引关联或重拉4B。详见 [补充取证与校验器修订](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-download-preflight-manifest-block-2026-12-01.md#补充取证与校验器修订2026-12-02)。OpenClaw与微信既有部署保持不动，CI/工具箱待办保留。

## 历史阻断与现状更正（2026-12-01）

[MiMo 下载预检报告](../../../toolkits/local-ollama-mac-mini-m4/reports/mimo-download-preflight-manifest-block-2026-12-01.md)：外置928.56GiB、内置115.78GiB、Swap 0/0/0、pressure free 77%、throttled0、API 0.40.19，存储/禁云/单模型预检通过；旧4B manifest摘要与API不一致，MiMo未下载。需定位实际格式及digest来源。用户补充OpenClaw已部署，微信ClawBot依托现有框架接入；现状已修正，不重复安装。

## 历史实测（2026-12-01 23:49 UTC+8）

目录初始化与禁云恢复通过，详见 [本轮实测报告](../../../toolkits/local-ollama-mac-mini-m4/reports/workstation-layout-cloud-policy-2026-12-01.md)。Ollama版本已变为0.40.19，实际存储与新资源基线需复核；首次推理仍受 watchdog/卸载回归约束。下一步仅下载指定MiMo Q4_K_M，不直接run。

## 历史阻断与修复依据（2026-12-01）

2026-12-01 本机输出：`OLLAMA_MODELS=/Volumes/SSD/AI-Workspace/models`；`OLLAMA_NO_CLOUD=0`；`server.json` 不存在；日志 15:28:05.395+08:00 明确 `Ollama cloud disabled: false`。这是禁云 gate FAIL，未证明曾调用云模型。模型下载/推理仍暂停。参考 [Ollama FAQ](https://docs.ollama.com/faq)：server.json 设置 disable_ollama_cloud=true 或 NO_CLOUD=1，重启后检查新日志。修复建议：确认当前无驻留/活动任务，若 server.json 仍不存在，以排他创建写入单键，用户正常退出并重新打开 Ollama；若文件已存在，停止并审查，不覆盖；不强杀、不修改其他配置。若重启后仍 false，阻断并检查配置来源；不能仅凭创建文件宣称禁云成功。回滚只在确认新文件未改变且用户授权时处理。此轮仅提供执行建议，未在本机写文件/重启。实际模型目录、禁云、版本、资源快照重启后复核。

## 归档规则

架构图使用 GitHub Markdown Mermaid，关键决策、失败和待办有日期、状态、验收证据；不同复杂度用拓扑/流程图或表格，不为简单记录强行作图。每次取得实证更新对应条目及报告。源码/脚本只在明确范围内提交，原始日志、账号、凭据、私密截图不入库。当前没有自动后台同步机制。遇到中断从此文件的 BLOCKED/TODO 和最近 commit 恢复，不用对话记忆代替状态。
