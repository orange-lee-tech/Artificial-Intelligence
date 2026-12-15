# Changelog

## 2026-12-15 · R15 review and engineering governance

- R15 报告与补记归档：基础部署 COMPLETE、DSH PARTIAL、一致性 FAIL；无生产切换。 / Archive R15 and its addendum; base COMPLETE, DSH PARTIAL, conformance FAIL, no production cutover.
- [宪章 v0.2.0](docs/01-CONSTITUTION.md)、[架构](docs/04-ARCHITECTURE.md) 与 [统一施工计划](docs/PACS-ENGINEERING-PLAN.md) 收敛十项待办及所有者的模块化、兼容演进、有序并发与工具适应性要求；原契约及正式测试不变。 / Consolidate the ten items and owner direction on modularity, compatible evolution, concurrency and tool adaptation; original contract and formal tests unchanged.
- 增加公开离线运行索引检查器；只核验表格统计，不宣称实机或原始证据验收。 / Add an offline public run-index checker for table statistics, not runtime or raw evidence acceptance.

## 2026-12-14 · R14 handoff consolidation

- 统一 [当前状态入口](CURRENT-STATE.md)，旧交接保留固定历史快照。仅文档整理，无宿主变更或新运行时验收。 / Consolidate current-state entry and retain pinned historical handoff. Documentation only, no host changes or new runtime acceptance.

## [Unreleased]
### Changed
- [R14](adapters/platforms/deepseek-harness/test-results.md) 核验 Headless GitHub MCP 与一次事件续接，更新平台矩阵与值班指南，保留一致性 FAIL。 / Verify a pinned GitHub read and a scoped resume. Update the platform matrix and operator guide. Conformance still fails.
- [R13](adapters/platforms/deepseek-harness/DAILY-USE.md) 发布 W04 日常指南，保留初稿事实错误与同会话纠正记录。 / Publish daily mode guidance and document a correction after explicit feedback.
- [R12](adapters/platforms/deepseek-harness/test-results.md) 增加可选 Desktop 预设，修复 MCP 阻塞读取，记录 W01 交付。 / Add an optional Desktop preset, bound MCP I/O and record W01 results.
- [R11](adapters/platforms/deepseek-harness/test-results.md) 接入项目技能与 DSH 只读 MCP，记录原生任务证据和失败。 / Integrate project skills and read-only DSH MCP, retaining failed trials.
- [R10](docs/deployments/deepseek-harness-mac-mini-m4/PRODUCTION-READINESS-2026-12-12.md) 转入日常运行，修复消息关联并记录按需加载与升档边界。 / Move to routine operation, fix message correlation and record limits of deferred schemas and escalation.
- [R9](docs/deployments/deepseek-harness-mac-mini-m4/PRODUCTION-READINESS-2026-12-12.md) 记录微信实收、状态误判、极简 Desktop 和任务恢复。 / Document live WeChat output, a status error, Minimal and task resumption.
- [R8 续验](docs/deployments/deepseek-harness-mac-mini-m4/PRODUCTION-READINESS-2026-12-12.md) 记录 Desktop 实发、只读 MCP、限工具编辑及 Off 计算偏差。 / Record a live Desktop turn, scoped MCP, file editing and an Off arithmetic failure.
- [R8](docs/deployments/deepseek-harness-mac-mini-m4/PRODUCTION-READINESS-2026-12-12.md) 修复异常命令体，记录微信实发及 DSH 正式安装、范围偏差与未验项。 / Guard command bodies and record live delivery, installation, scope failure and open checks.
- [Issue #6](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6) 增加只读微信命令候选、合成测试和本机回读证据。 / Add a read-only WeChat command candidate, synthetic tests and local evidence.
- 收敛为[七项生产验收](docs/deployments/deepseek-harness-mac-mini-m4/PRODUCTION-READINESS-2026-12-12.md)，分开记录微信收发与真实执行，调整 GUI 门槛。 / Track seven readiness checks, distinguish WeChat replies from execution and separate GUI gates.
- 追加 Desktop 退出后核验及冷加载日志回归结果。 / Append Desktop post-exit evidence and cold-load logging regressions.
- 纳入第五轮桌面验收状态、原生宿主原则及私有 CI 可行性。 / Record round 5 Desktop status, native host principles and private CI feasibility.
- 记录第四轮 SSE 修复、真实工具验证、GUI 门槛与切换审批清单。 / Record round 4 SSE fixes, live tool trials, GUI gates and cutover approvals.
- 补充第三轮事件归因、只读候选重启验证、真实 MiMo 对照及私有证据路径。 / Add round 3 incident attribution, read-only candidate restarts, live MiMo trials and private evidence roots.
- 完成公开工程分类迁移，记录 ACL 修复、恢复演练、rc.5 请求对照及候选完整性复验失败。 / Complete public workspace migration and record ACL repair, recovery drill, rc.5 wire comparison and failed candidate recheck.
- 记录首轮本机 M0 阻塞、I0 私有保全、签名失败与全局指令再生的静态证据，生产未切换。 / Record the first local M0 blocker, I0 recovery evidence, signature failure and static rewrite findings. Production remains unchanged.
- 将 Codex 交接目标工程工作区调整至外置 SSD，新增 M0 挂载/复制/校验/回退门槛；保留原目录，迁移尚未执行。 / Designate external SSD as Codex target workspace and add M0 mount/copy/verification/rollback gate; retain source, migration not yet executed.
- 记录 DSH 全局指令哈希再生及应用签名校验失败，新增 Codex 本机施工交接与分阶段验收门槛。 / Record regenerated instruction hash and failed app signature verification; add local Codex handoff and staged acceptance gates.
- 更新 Mac mini DSH 部署档案为本地 MiMo 优先，记录 P6/P7 接入、P8-O 稳定性失败、内存换页及工具上下文实测；新增脱敏专项报告与证据哈希，不宣称根因或生产验收完成。 / Updated Mac mini DSH deployment dossier for local-first MiMo, P6/P7 integration, P8-O reliability failure, paging and tool-context measurements; added a redacted incident report and evidence hashes without claiming root cause or production acceptance.

### Added
- 本地模型运行时与模型选型记录：推荐 Ollama + Qwen3.5-4B Q4_K_M，采用 DeepSeek Harness 本地 stdio MCP 桥接；明确 source_refs 本地读取才可避免大段云端输入 Token，并记录尚未安装/实测的边界。 / Added the local model runtime and selection record: recommends Ollama + Qwen3.5-4B Q4_K_M through a local stdio MCP bridge, clarifies that source_refs local reads are required to avoid bulk cloud input tokens, and records the not-installed/not-tested boundary.
- PACS 执行能力与模型职责路由设计：定义云端模型通过本地 Harness 桥接委派本地推理、C01–C12 与 W01–W05 职责矩阵、权限边界、成本核算及验收门槛。该设计尚未部署或实测。 / Added the PACS execution-capability and model-routing design, including cloud-initiated local inference through the local Harness bridge, C01–C12 and W01–W05 responsibility matrices, permission boundaries, cost accounting, and acceptance gates. Design only; not deployed or tested.

## [0.1.1] - 2026-11-14
### Added
- 官方平台文档核对结果与平台级 Adapter 映射。
- Claude、DeepSeek Harness、Trae、WorkBuddy、豆包的 mapping.yaml 和测试记录。
- 标准 Skill frontmatter：name、description、PACS metadata。
- Python 标准库 Skill 导出脚本，生成 Claude ZIP、Trae 项目 Skill 目录和 DeepSeek Harness 项目 Skill 目录。

### Changed
- Capability Contract 和能力模板升级为跨平台公共元数据格式。
- 平台矩阵区分 DOCUMENTED 与账户级 NOT_TESTED。

### Not tested
- 未在用户实际账户中完成五个平台的 Skill 导入和运行测试。
- Skill 导出脚本尚未在用户本机环境执行。
- DeepSeek Harness 处于 Developer Preview，需固定版本并验证插件组合。

## [0.1.0] - 2026-11-14
### Added
- PACS Constitution、Capability Contract、个人 AI 使用画像和系统架构。
- C01–C12 十二项原子能力与 W01–W05 五条复合工作流。
- Task Envelope / Result Envelope JSON Schema。
- PACS Bootstrap、迁移手册、平台 Adapter Profile、一致性测试和模板。
