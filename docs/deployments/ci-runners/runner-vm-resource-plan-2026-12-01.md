# PACS CI/CD 自托管 Runner 与多节点资源规划（2026-12-01）

**状态：RESEARCH / PROPOSED；未安装、未注册 Runner、未创建 VM、未分配磁盘。** 用户新增 GitHub 与 Gitee Runner 虚拟机部署研究和 CI 空间预留需求。AI 模型验证与 CI 基础设施并行规划，运行资源按节点隔离。本文配置为初始工程建议，不是厂商最低要求或实测容量承诺。

**用户补充要求（2026-12-01，优先于下文初版分工）：** Mac 本机必须具备完整按需 VM 托管与 CI 服务接口，而非仅把任务委托给 F117；F117 为 x64 补充。Mac 保留 ARM64 VM、生命周期/任务/日志/制品接口，AI/CI 默认互斥。见 [工作站拓扑](../pacs-local-workstation/ARCHITECTURE.md) 和 [待办](../pacs-local-workstation/BACKLOG.md)。目录树可由脚本创建，250GiB 仍为逻辑预算；未创建 VM、未注册 runner。Ollama 最新15:28日志确认 cloud disabled:false，禁云 FAIL。

## 1. 主机角色与实物核验

| 节点 | 已提供的硬件资料 | 建议职责 |
|---|---|---|
| Mac mini M4 | ARM64，16GiB，256GB 内置、外置 TS900 1TB；11-29 预检数据卷余113GiB、SSD余929GiB | 原生 Ollama/MLX、DSH、9B 首测；按需 ARM64 Linux runner，AI/CI 默认互斥 |
| F117 | i7-7700HQ 4C8T，32GB，历史 TS900 1TB SSD + 1TB HDD，历史 VMware VMnet 适配器 | 主力 Linux amd64 CI VM，先单任务；当前磁盘/虚拟化及在线状态需重查 |
| T470s | i5-6300U 2C4T，20GB，历史2TB SSD，历史快照可用RAM仅4.3GB | 管理、SSH、轻量备用 runner；暂不默认驻留VM |

F117 历史 SSD 与 Mac 外置 TS900 可能是同一物理盘，不能将两份历史容量叠加。实际磁盘位置/卷余量、虚拟化软件及设备可用性未证实；先核实，不迁移现有模型，不动分区。Mac 上 Apple Silicon 的 Fusion 原生 guest 为 arm64，不能运行 x86 guest；Rosetta Linux 用户态翻译不等于 x86 VM 或原生 x64 CI。参考 [Broadcom](https://knowledge.broadcom.com/external/article/315602/compatibility-considerations-for-arm-guest.html)、[Apple](https://developer.apple.com/documentation/virtualization/creating-and-running-a-linux-virtual-machine)。

## 2. 平台路线

- GitHub Actions self-hosted：官方支持 Linux x64/ARM64；Linux Docker action/service container 需 Docker。先 Ubuntu 24.04 LTS amd64 VM，独立非管理员 runner 账户，repo scope / 专用标签，手动触发可信测试仓库，单 job；优先可重建/一次性 runner。参考 [runner reference](https://docs.github.com/en/actions/reference/runners/self-hosted-runners)、[注册指南](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners)、[安全指南](https://docs.github.com/en/actions/reference/security/secure-use)。公开仓库或外部 PR 使用平台托管 runner，不把不可信代码交给个人局域网常驻 runner。
- Gitee Go：官方组织明确区分 Gitee.com SaaS 与 [Gitee Go OSS](https://gitee.com/gitee-go)，有 OSS runner 仓库，但本次直接获取 runner README 返回 HTTP405，未证实 OSS runner 可注册到当前 SaaS 账户。需登录核对账户版本、构建资源注册入口、官方 agent/runner 下载、支持架构/协议及费用；不能将 Gitee 与 Gitea Actions 混淆。参考 [Gitee Go](https://gitee.com/features/gitee-go)、[计费](https://help.gitee.com/enterprise/pipeline/billing/)。
- 若 SaaS 无自托管构建入口，研究独立 [Jenkins + Gitee 官方插件](https://help.gitee.com/devops/connect/Jenkins-Plugin/)，支持触发与构建状态回传；初期仅手动/轮询，Webhook 需要可达的受控接收端，禁止直接开放家庭网络端口。OSS server+runner 属另一条自建控制面研究路径，不与 SaaS 接入等同。
- 两平台使用相同版本锁定的构建脚本、不同适配 YAML/凭据、独立 VM 或可重建实例；不共享 runner 注册目录、密钥、workspace、可写缓存。尚未启用双向镜像/自动发布/生产部署。

## 3. 初始磁盘和内存规划

F117 确认 SSD 余量后：GitHub VM 4 vCPU / 8GiB RAM / 80GiB 动态虚盘；Gitee/Jenkins VM 2–4 vCPU / 6–8GiB / 80GiB 动态虚盘；共享物理 SSD 预留额外40–80GiB用于各自缓存、ISO、快照、制品（不是共享可写缓存）。初期合计200–240GiB预算，一次只开一台执行任务；宿主留至少8GiB RAM，基于实际使用进一步调整。若仅有 HDD，缓存密集构建性能需另测，不预先认定可用。VM镜像薄置备可增长，按实际物理占用+最坏增长双重记账，短期快照及时清理，备份另计。

Mac 外置SSD以11-29剩余929GiB为历史参考，提出剩余空间逻辑预算：AI扩展300GiB、CI VM/缓存250GiB、项目与制品100GiB、未承诺余量279GiB（合计929GiB）；不分区、不预分配。ARM64 Ubuntu VM 初始2–4vCPU / 4–6GiB / 80GiB动态盘，若需要第二平台VM，顺序开机。CI 250GiB内部参考：两套80GiB VM、50GiB缓存/制品、40GiB快照/ISO余量。外置卷初始最低100GiB实际可用，内置数据卷 CI 预留至少50GiB（新建议，现有AI 20GiB停止门槛不降低）；空间不足停止新任务，清理由用户确认。不得把 VM、Docker data root、缓存静默写入内置盘；不得将 Mac 模型目录、生产 HOME 或宿主 Docker socket 挂入 CI VM。AI 首轮仍不与任何 VM/重负载并发。

## 4. CI 验收顺序（全部 NOT TESTED）

CI0 主机盘/虚拟化/网络及账户核查，确认工作流 CPU 架构、语言、Docker/数据库服务、制品体积和安全边界。CI1 单台空白 Linux VM，系统更新、NAT、快照恢复、盘增长/限额和 guest/host 资源实测。CI2 私有可信测试 repo 手动 GitHub runner 注册/checkout/版本检查/单元测试、取消、超时、失败回传、卸载/注销。CI3 账户级 Gitee 接入选择后同任务 A/B 验收；不开放公网入口。CI4 两平台串行冷/热构建、缓存隔离、最大磁盘占用、清理与恢复，记录 job SHA/ID/退出码、耗时、峰值RAM、磁盘、架构及日志摘要。CI5 只有通过后再评估并发、定时运行、可信分支策略和自动化制品；发布/生产部署另行授权。最小权限、短期凭据，不将注册 token、SSH key、PAT、原始环境或用户目录提交 Git。禁止来自公开 PR 的不可信工作流进入本地 runner。初期无需 K8s、ARC 或新增常驻控制面。

## 5. 本次 Ollama 补充取证

用户终端：PID 1550、PROCESS_ENV_EXIT=0，OLLAMA_MODELS=/Volumes/SSD/AI-Workspace/models，OLLAMA_NO_CLOUD=0，OLLAMA_HOST/NUM_PARALLEL/MAX_LOADED_MODELS/CONTEXT_LENGTH 未找到，server.json 不存在；/api/show 的 FROM 非绝对路径，现有4B metadata safetensors/qwen3_5/4.5B/nvfp4。实际 server 环境指向外置存储，但仍需核实当前挂载及目标目录；非绝对 FROM 不是文件错存证据，也不证明具体 blob 路径。

此前过滤脚本只检查日志包含 'cloud disabled' 字样，无法区分 true/false 或旧启动日志。故 CLOUD_DISABLED_LOG=FOUND 不能证明禁云；OLLAMA_NO_CLOUD=0 与官方禁用设置1不一致。按 [Ollama FAQ](https://docs.ollama.com/faq) 禁云后需要重启并确认当前实例日志的布尔值 true。当前禁云 gate BLOCKED，不发送云请求、不下载 MiMo、不修改生产配置或重启应用；优先只读核对最近启动记录及实际配置，必要时提出可回滚的受控修复。模型首测仍为 MiMo 9B，Qwen 9B 同级对照；资源门禁不变。

## 6. 归档与变更边界

此文是独立 CI 基础设施研究计划，不改原 G6.4 失败结论、不更改现有执行脚本、验收门禁或工作流，不安装软件、不创建 Runner/VM、不触发 CI。设备资料为历史用户提供快照，禁止提交序列号、私网地址、个人账户信息、原始日志或凭据。后续 CI 实测结果按日期放本目录，AI 实测归原工具包 reports/；PR #2 保持 Draft，不合并。
