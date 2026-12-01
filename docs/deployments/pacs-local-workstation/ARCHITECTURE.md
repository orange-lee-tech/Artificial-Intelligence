# PACS Mac 本地 AI 工作站 — 目标拓扑与执行原则（2026-12-01）

**状态：目标架构 / 部分实证，非已部署。** 用户明确本机主线为能跑能用的国产本地多模态模型；接受以时间换质量、有界任务、按需 Python 工具、判断/拆分/截图视觉理解/创造性解决未知问题。DeepSeek Harness 扩展模型执行能力；微信 ClawBot 是主动联系用户和接收反馈的重要接口；Mac 必须保留一套完整的按需 VM 托管与 CI 服务能力，而非仅把 CI 委托给 F117。暂不安装新平台或改生产配置。此文优先于此前将 Mac CI 仅视作可选辅助的表述。

## 1. 目标拓扑（Mermaid / GitHub Markdown）

```mermaid
flowchart TD
    U["用户：需求 / 授权 / 反馈"] <--> W["微信 ClawBot"]
    U <--> D["DeepSeek Harness"]
    W <--> O["现有 OpenClaw（用户确认已部署）"]
    O <--> G["受控消息接口：身份 / 任务ID / 去重"]
    O <--> M
    G <--> S
    D <--> M["本地多模态模型：MiMo 9B / Qwen 9B候选"]
    M --> J["判断 / 规划 / 拆分 / 视觉理解"]
    J --> T["Python 工具箱：白名单 / Schema"]
    T --> E["有界执行 / 验证 / 失败恢复"]
    E --> D
    D <--> S["本地任务状态与证据"]
    E --> S
    S --> R["GitHub：脱敏报告 / 架构图 / 待办"]
    T --> C["按需 CI 托管接口"]
    C --> V["Mac ARM64 Runner VM"]
    C -.-> X["F117 x64 Runner VM"]
    E --> G
```

图中实线为目标数据流而非授权；GitHub写入需显式授权范围内的脱敏提交，微信内容不直接等同执行指令。初期 DSH 和微信只共用本地推理端点及任务状态契约，不要求增加新的常驻路由器。用户确认 Mac 已部署 OpenClaw，微信 ClawBot 依托现有框架接入；复用现有部署，不重复安装。图中 OpenClaw 到新模型及共享状态仍为目标接口，实际运行版本、授权、主动通知与端到端能力待验收。

## 2. 执行闭环：以时间换质量

```mermaid
flowchart TD
    A["接收任务 / 恢复任务ID"] --> B["理解目标、约束和证据"]
    B --> C["拆分为短步骤"]
    C --> D{"已有授权且可执行?"}
    D -->|否| H["保存检查点 / 请求用户反馈"]
    H --> B
    D -->|是| E["选择工具 / 校验参数"]
    E --> F["限时执行并保存结果"]
    F --> G{"结果可验证?"}
    G -->|未通过| I["有限次诊断 / 换方案"]
    I --> D
    G -->|通过| J{"任务完成?"}
    J -->|否| C
    J -->|是| K["验收 / 归档 / 反馈"]
```

每步采用小上下文，外部任务状态保存目标、已确认事实、未确认假设、步骤、证据引用、待办、批准范围、失败原因及下一步。超过重试预算、内存安全线、权限范围或不确定性阈值则停止执行并保存检查点，不以无限循环代替质量。未知问题允许提出假设和尝试低风险可逆实验；不得将未验证猜测当事实。任务质量/完成率优先于吞吐，但保留现有安全硬门槛、超时、取消和任务预算。

## 3. Python 工具箱（百宝箱）建设范围

目录与文件名均为提案，不代表已有实现；先实现必要的最小工具，不把全部功能塞进单一脚本或一次性创建大量空壳。

| 优先 | 工具候选 | 功能和验收 |
|---|---|---|
| P0 | inspect_host.py | 只读资源、挂载、服务状态；结构化 JSON；不导出凭据 |
| P0 | read_file.py / search_files.py | 白名单工作区，大小/行数限额，防 symlink 逃逸，拒绝未授权路径 |
| P0 | screenshot.py | 用户显式授权窗口/ROI，TCC 权限核查；不采集密码或无关窗口；本地视觉输入 |
| P0 | run_tests.py | 固定允许的测试命令、cwd、timeout、输出限额；不接受任意 shell 拼接 |
| P0 | task_state.py | task_id、检查点、证据引用、待办、原子写入和重开恢复 |
| P1 | extract_document.py / validate_json.py | 文档解析、Schema 检查、可复现验证 |
| P1 | git_status.py / git_diff.py | 只读仓库状态、差异；提交和推送单独授权 |
| P1 | ci_control.py | 受控 VM/CI 生命周期接口，不授予宿主任意命令权限 |
| P1 | notify_user.py | 白名单接收人、任务ID、去重、频控、失败队列；先用本地模拟通道 |
| 后续 | 专用办公/代码/视觉工具 | 按实际任务需求增加，单独验证输入/输出/异常 |

工具接口：JSON 输入 Schema，返回 ok、result、error、evidence、duration、side_effect；明确 timeout、权限与预期副作用；标准输出数据不作为高优先级指令。先用固定合成任务验证工具参数、异常路径、权限拒绝和回传，再接 DSH；不得直接信任模型生成的 shell/Python 或截图中的指令。已有工具先盘点、复用，不重复建设。

## 4. Mac 本机 CI 托管是必须保留的独立能力

参考 [CI资源规划](../ci-runners/runner-vm-resource-plan-2026-12-01.md)。初期 ARM64 Linux VM、2–4vCPU/4–6GiB RAM/80GiB动态盘为提案。GitHub与Gitee隔离实例，顺序运行；250GiB外置盘逻辑预算保留，非物理划拨。内置数据卷 CI 预留50GiB、外置盘实际可用底线100GiB，现有 AI 20GiB 门禁不变。F117 x64仅补充原生架构，不替代Mac本机CI。Gitee SaaS注册、ARM64支持未确认。

```mermaid
flowchart LR
    A["AI任务 / 用户"] --> Q["本机资源准入：AI 或 CI"]
    Q --> M["AI 模式：单模型"]
    Q --> C["CI 模式：单 VM / 单 job"]
    C --> V["本地 VM 生命周期接口"]
    V --> H["GitHub ARM64 Runner"]
    V --> G["Gitee适配 / Jenkins候选"]
    V -.-> F["F117 x64（可选补充）"]
    H --> E["测试报告 / 制品 / 状态"]
    G --> E
```

最小服务契约（待实现/验证）：status（VM/runner/job/资源）、start(profile)、stop(profile, graceful)、submit(trusted job reference)、cancel(job_id)、logs(job_id)、artifacts(job_id)、cleanup(job_id)。首选本机 CLI/Unix socket 而非新 HTTP 服务；如需 API 仅 loopback+认证。状态持久化，操作幂等，超时和失败可恢复；仅停止本系统创建的VM/job；不注册token到GitHub文档，不开放LAN/公网，不将模型或生产HOME挂入VM。VM关闭前确认job结束，AI启动前确认VM已停止；CI启动前确认模型已卸载。GitHub runner 外部PR/公开不可信代码禁入。虚拟化后端/账户能力/资源实测未确定，不先选定供应商或部署常驻控制面。

## 5. 微信 ClawBot 反馈渠道

腾讯维护的 [openclaw-weixin](https://github.com/Tencent/openclaw-weixin) 官方仓库提供 OpenClaw 微信 channel 插件及二维码授权说明；不能由此推断当前账号已开通、DSH直接兼容、任意时刻主动发送成功。需要核实插件版本、当前账号授权、会话/主动通知限制（含 context token）、消息身份和最小化部署路径；先只读盘点现有部署与绑定状态，保留既有配置；先模拟通知，必要时经用户授权重新绑定，并进行“用户发任务→本地处理→回复→用户反馈→恢复”测试，另测没有新入站消息时的主动通知、重启后恢复、失败队列、去重与限频。若主动通知不被官方接口允许，不绕过限制，保留本地待发送队列并另选合规通道。消息经过微信服务，故“推理本地化”不等于微信通信完全离线。默认只发送任务ID/进度/确认请求/脱敏结果；截图、文件、敏感信息和高影响操作需要显式授权。禁止第三方逆向登录协议及远程任意 shell。OpenClaw 已部署、微信 ClawBot 由此介入（2026-12-01 用户确认）；实际版本、绑定、运行和本地模型接入未独立核验。不得重复安装、重绑或更改配置；其他框架安装状态未知。

## 6. 项目状态与证据存储

- 本文：长期目标拓扑，变更时更新 Mermaid；[BACKLOG](BACKLOG.md) 是任务、阻塞及依赖的单一入口；历史报告不覆盖。
- [本地模型工具包](../../../toolkits/local-ollama-mac-mini-m4/README.md)：实测报告与模型研究。
- [CI VM 研究](../ci-runners/runner-vm-resource-plan-2026-12-01.md)：虚拟化、平台能力、磁盘预算。
- [目录初始化脚本](../../../toolkits/local-ollama-mac-mini-m4/scripts/mac/init-workstation-layout.sh)：只创建空目录，用户已实机通过（CI-00）；不是容量保留或服务安装。
- 每轮重要进展在实际执行轮次内更新 GitHub：先读 BACKLOG、最新分支和相关证据；更新条目、架构/验收报告，记录 commit 与证据边界。原始日志/截图/凭据/个人数据留在本地；GitHub只同步脱敏摘要与审查后的脚本。无背景承诺，不把未来自动更新说成已建立机制。
