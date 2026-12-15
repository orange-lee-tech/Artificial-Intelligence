# PACS 架构说明

## 1. 逻辑架构

Human Owner → Task Envelope → Workflow → Capability / Skill → Agent + Harness → Tools / External Systems → Evidence + Result Envelope → State Store / Handoff。

Constitution 横向约束所有层；Capability Contract 约束能力接口；Adapter 负责平台差异。

## 2. 分层职责

- Governance：宪章、权限、自主等级、数据保护、事实标准和变更控制。
- Contract：统一任务输入、能力元数据、结果输出和验收标准。
- Capability：可独立调用的原子职责。
- Workflow：能力之间的顺序、条件分支、并行关系、失败路径和人工检查点。
- Adapter：映射平台提示入口、文件结构、工具接口、运行循环、记忆和权限机制。
- Runtime：模型、Agent、Harness、MCP、API、CLI、浏览器、Git 和本地系统。
- State Store：项目状态、决策、证据索引、任务结果、能力版本和交接文档。

## 3. 任务生命周期

INTAKE → CONTEXT → MODEL → PLAN → ROUTE → EXECUTE → VERIFY → PERSIST

任务状态：NEW、READY、RUNNING、BLOCKED、REVIEW_REQUIRED、COMPLETED、VERIFIED、ACCEPTED、ARCHIVED。

工程证据标签：CODE、LOCAL_TEST、CI、PROD、DEVICE。它们不是任务状态，必须附证据来源、时间和范围，不能相互推断。

## 4. 执行拓扑

### 单 Agent
目标明确、工具少、风险低时，一个 Agent 顺序调用多个能力。

### Planner + Executor + Auditor
复杂交付采用规划、执行、独立审计角色。资源有限时可由同一模型分阶段承担，但审计必须重新检查证据，而非复述执行过程。

### Human-in-the-loop
涉及外部副作用、生产发布、付款、敏感数据或不可逆操作时，人类批准必须成为执行前流程节点。

## 5. 并发与写入

- 每个任务批次明确主写入者。
- 多 Agent 可并行开展只读研究、独立准备及互不冲突的施工；共享文件写入须协调或串行，仓库遵守 [main 单主写入约定](REPOSITORY-WORKING-AGREEMENT.md)。
- Agents may overlap read-only research, independent preparation and non-conflicting work; coordinate or serialize shared writes under the main-only working agreement.
- 合并前检查差异、冲突、测试和授权。
- 重要变更保留回滚路径。
- 避免多个 Agent 同时维护同一份当前状态。

## 6. 记忆与上下文

- Session Context：当前任务临时上下文。
- Project Context：项目目标、约束、架构和状态。
- User Profile：稳定协作偏好。
- Capability Assets：可复用技能与流程。
- Evidence Store：来源、日志、测试、文件和决策证据。

只将稳定且有后续价值的信息提升为长期资产。优先记录结论、约束、决策、来源和状态，不复制无差别聊天全文。

## 7. 迁移策略

1. 导入 Constitution 和 User Profile。
2. 导入 Capability Contract 与能力目录。
3. 导入必要的原子 Skills。
4. 根据目标平台创建 Adapter。
5. 运行一致性测试。
6. 记录通过、部分通过、不支持和未测试能力。
7. 再导入领域工作流和项目上下文。

成功标准是不同平台保持相同目标理解、边界、证据纪律、输出契约和验收逻辑，而不是 UI 或提示词完全相同。

## 8. 模块拼图与渐进演进｜Modular composition and incremental evolution

沿现有 Governance / Contract / Capability / Workflow / Adapter / Runtime / State Store 分层实现，不增设默认常驻层。模块可以是现有 Skill、函数、CLI、MCP、配置或原生任务机制，不等同于独立微服务。先定义最小稳定接口，再运行真实闭环，随后依据实测优化。

Use the existing layers; do not introduce an always-on layer by default. A module can be an existing skill, function, CLI, MCP, configuration or native task mechanism; it need not be a microservice. Define the smallest stable interface, run a real loop, then optimize from evidence.

| 设计面 / Design | 先验边界 / Prior boundary | 允许演进 / Evolution |
|---|---|---|
| 职责与接口 / Responsibility & interface | 输入输出、权限、验收、依赖 / Inputs, outputs, authority, acceptance, dependencies | 兼容替换；适配放 Adapter / Compatible substitution; adapter-specific translation |
| 状态与写入 / State & writes | 单一归属、版本、并发写协调 / Ownership, versions, coordinated writes | 可回退迁移，不双写权威状态 / Reversible migration, no competing authoritative state |
| 故障与权限 / Faults & authority | 明确影响域；调用者不得继承未授予权限 / Defined blast radius; no implicit inherited grants | 可逆局部降级，独立合法工作继续 / Local reversible degradation, independent legal work continues |
| 执行策略 / Execution | 明确目标、授权、资源硬边界 / Goal, authority, hard resource bounds | 动态选择、换工具、安全再试 / Dynamic selection, alternate tools, safe retries |

授权按每次调用的目标、动作和工具校验；工具或上游模块输出只能作为数据与建议，不能自行授予权限。跨模块调用带最少必要输入和证据引用，避免共享全部历史、凭据或可写状态。对可能重复副作用的恢复先核对既有执行证据和幂等性；不能确认时停止该副作用，其他无冲突工作可继续。对不适用的能力记录 Adapter 缺口，不降低公共契约。

Check authority for each action and tool. Upstream outputs are data or proposals, not permission grants. Pass only necessary inputs and evidence references, not unrestricted history, credentials or writable state. Before recovering potentially repeated side effects, check prior execution and idempotency; if uncertain, hold that effect while independent work continues. Record platform gaps in adapters without weakening the common contract.

## 9. 任务级稀疏激活与并发｜Task-level sparse activation and concurrency

任务由需求触发能力与工具；有效进展允许继续，无进展要调整方法，等待时持久化状态并释放推理槽。任务优先级可动态建议、由现有机制校验；先复用 Direct/Light/Standard/PTC、Off/High、Goal/Jobs/Session 和 Task Flow。工作流可交错，16 GiB 主机默认串行推理；共享生产配置和 main 提交分别协调。此为结构目标，不宣称自主调度、唤醒或隔离已实现。

Activate tools and capabilities on demand. Continue observable progress, change methods on stalls, persist waiting state and release inference capacity. Suggest dynamic priorities and validate through existing mechanisms. Reuse Direct/Light/Standard/PTC, Off/High, Goal/Jobs/Session and Task Flow first. Interleave independent work, default to serial inference on the 16 GiB host, and coordinate production config changes and main commits separately. This is a design target, not a claim that autonomous scheduling, wake or isolation has been implemented.

当前工作包、交接和验收见 [PACS 持续施工计划](PACS-ENGINEERING-PLAN.md)。 / See the [active engineering plan](PACS-ENGINEERING-PLAN.md) for work packages, handoff and acceptance.
