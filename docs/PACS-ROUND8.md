# PACS 第八批 · 单宿主、终止与模型迁移｜Round 8 · One host, stopping and model migration

2026-12-30 · [基线 / Base](https://github.com/orange-lee-tech/Artificial-Intelligence/tree/7d8e0038dd94ff971e4bb43b50d3814005fc9f47) · [工程日志 / Log](PACS-ENGINEERING-LOG.md) · [状态 / State](../CURRENT-STATE.md)

**DSH PARTIAL，整体 FAIL。** 唯一目标执行者为 Desktop 所在 DSH Host。微信只作收发与身份映射。当前 OpenClaw 路由仍在，禁止双消费。没有新增常驻服务、安装插件、加载模型或切换生产。下文的“通过”限于注明的证据范围。

**DSH PARTIAL, overall FAIL.** Target one execution host shared with Desktop. WeChat transports messages and maps identities. OpenClaw remains live. Never run competing consumers. No added daemon, plugin install, model load or cutover. Each pass below is scoped.

## 8A · 宿主边界｜Host boundary

| 能力 / Capability | 依据与决策 / Evidence and decision |
|---|---|
| Agent Loop、Session、Provider、工具 / Tools | DSH 与 OpenClaw 均有独立执行循环、会话、工具和模型路由。现场微信仍选 OpenClaw 的 Ollama 代理。收敛至原生 DSH，禁用按消息新起 Headless 的旧桥接思路。 / Both systems own loops, sessions, tools and routing. WeChat still selects the OpenClaw Ollama agent. Reuse native DSH. A local legacy bridge launches Headless per task and cannot supply the single host. |
| Skills、MCP、Permission | R12–15 有限定文件、技能、工具和 Headless 只读 MCP 证据。Desktop 远端 MCP 未验，原生许可没有覆盖本候选全部效果。 / Prior scoped skills, files, tools and Headless read-only MCP. Desktop remote MCP unverified. Native permissions have not been shown to cover every effect. |
| Job、Goal、Subagent、Checkpoint | 有原生注册、前台子任务、短备忘、手动恢复及一次工程监听续接证据。原生重启存活、自动核销外部效果未验。OpenClaw 定时与投递表独立，不能按会话整体清空。 / Bounded registration, child results, memo, manual recovery and one operator listener. No proven native survival or reconciliation. Keep independent schedules and delivery records intact. |
| Session Controller、消息 / Messaging | 安装包存在 prompt、steer、按项移除、cancel、selectModel。SDK stdio 无单会话 prompt-cancel。已安装这些实现不证明可从外部附着当前 Desktop。 / Installed methods include prompt, steering, item removal, cancellation and selection. The stdio SDK lacks prompt cancellation per session. Live attachment to Desktop is unproven. |
| PACS | 只补授权绑定、独立收件、效果核销和验收。替身双向同一记录通过，安装版控制器方法接单个替身通过。真实跨端同任务未验。 / Add binding, durable intake, reconciliation and acceptance. Both fixture directions shared one record. The installed controller method used one stub agent. Live cross-channel identity remains untested. |

详见 [DSH 分轮验收 / DSH evidence](../adapters/platforms/deepseek-harness/test-results.md)。原生取消按 sessionId 发出并保留 inbox。必须锁定项目、会话、任务、代次、轮次及实际 Agent 实例，排除共享会话和重绑定。先封许可，再请求取消。只移除明确归属旧代的队列项，无法核验则保持未结。

Native cancellation retains the inbox. Bind project, session, task, generation, turn and the exact live agent. Exclude shared or rebound sessions. Seal first. Remove only positively attributed items. Leave unresolved work open.

## 8B · 收件方案筛选｜Ingress review

2026-12-30 获取默认分支与 npm 标签。以下为静态源码核查，另有标注的反例使用替身。未装载第三方插件。版本满足声明也不代表运行兼容。

Checked default branches and npm tags on 2026-12-30. Static review except for the indicated stub probes. No third-party plugin was installed. Declared compatibility alone is insufficient.

| 代码 / Source | 结果 / Finding |
|---|---|
| [Tencent](https://github.com/Tencent/openclaw-weixin/blob/2560efe620427de3c3ceb4a6a4487fe0bab58ea0/src/monitor/monitor.ts#L172-L206) MIT · [#320](https://github.com/Tencent/openclaw-weixin/issues/320) | stable 2.4.10 安装版先存游标，再等用户配置与消息派发。3.1.0-beta 引入 journal，未开启合批仍等待处理。账号文件保存凭据，沿用框架鉴权。依赖 OpenClaw ≥2026.5.12、Node ≥22.13，不能直接替代 DSH。 / Installed stable saves cursor before processing. Beta journals first but awaits unbatched work. Account files and framework authorization remain host-specific. |
| [dsh-channels](https://github.com/wsz987/dsh-channels/blob/8401caaa340cc0ec5b29e473569993e49d2b3a5b/packages/channel-harness/src/bridge.ts#L886-L938) MIT · 0.5.1 | 身份门禁在前，秘密与元数据分存。/stop 绕过会话链，但仍在问题处理之后。无活代理或仅调用 cancel 就可能报停，延迟屏障再取消最新绑定，替身已复现。[附件准备](https://github.com/wsz987/dsh-channels/blob/8401caaa340cc0ec5b29e473569993e49d2b3a5b/packages/channel-weixin/src/upstream/tencent-upstream.ts#L281-L285)仍在下一拉取前。peer 锁 0.1.5-rc.2，与现场不符。 / Access gate and separate secret store. Fast stop follows question handling. Premature notice and cancellation of a newer binding reproduced. Media awaits can stall polling. Exact peer mismatch. |
| [dsh-wechat-queue](https://github.com/SteelUnion/dsh-wechat-queue/blob/29713fa023b906760f74454e219aa538c3d7b052/lib/index.js#L532-L558) MIT · 0.2.1 | Cordis ^4.0.4，凭据服务、落盘队列，但默认 danger-full-access，游标早于媒体和入队。requestStop 先结算内部等待，未证明执行器终止；未核实命令前逐发件人授权。 / Credential service and disk queue, broad default permissions, cursor before media and enqueue. Worker waiter resolution is insufficient. Sender gate unverified. |
| [dsh-channel-wechat](https://github.com/wangx-wx/dsh-channel-wechat/blob/549e2a11a4b36236e76f61e64061d927df2fbe48/src/channel/monitor.ts#L140-L179) MIT · 0.2.8 | DSH ^0.2.0-rc.1，需另验 rc.5。凭据、owner/allow、默认 workspace-write。异步分离轮询可借鉴，但先存游标，取消等待 liveHandleFor。 / DSH credentials and owner/allow gate, workspace write by default. Useful detached polling, early cursor, cancellation waits for a live handle. Verify prerelease compatibility. |
| [dsh-im-connect](https://github.com/liushutan/dsh-im-connect/blob/2c050dd1357b857eb13e8f3b8b99118643f258ed/src/channels/weixin.ts#L521-L553) Apache-2.0 · 0.1.26 | Cordis ^4.0.1、多渠道 SDK、凭据服务与私聊准入。更新内存游标后等待媒体，再异步转交与 flush。群聊和审批面较宽，未证明代次取消。 / Multi-channel SDKs, credentials and private-chat admission. In-memory cursor before awaited media and detached handoff. Group and approval scope is wider than needed. No proven generation fence. |

决策为先验证轻量 iLink 收件加同宿主接口。迁移须另获授权，先盘点账号、定时、MCP、旧游标和未结投递，保留 QQ 队列。停旧消费者并核对后方可启用新消费者。故障先停新入口并对账，不自动复制游标、补发或双跑。

Prefer a narrow iLink receiver with a same-host adapter. Before an authorized cutover, inventory accounts, schedules, MCP, cursors and pending deliveries. Preserve QQ. Verify the old consumer is inactive first. On failure quiesce the new side and reconcile before reversal. No automatic cursor transfer or replay.

## 8C / 8G · 什么能被阻止｜Enforcement and evidence

[控制候选 / Control fixture](../tools/pacs-round8.mjs) · [反例 / Tests](../tools/pacs-round8.test.mjs)

1. 受信适配器提供票据、账号、发件人、会话及已绑定任务。仅合成文本信封，不能让模型填写身份字段。按渠道、账号、发件人、会话、稳定消息 ID 去重。同 ID 改文或换目标记冲突，缺字段隔离。保留原文、收件修订、应用修订。每账号单轮询者，游标为不透明值，比较前值并拒绝回退。 / Trusted transport metadata only. Synthetic text envelopes. Deduplicate on channel, account, sender, conversation and stable message ID. Quarantine conflicts or missing identity. Retain original body and both revisions. One poller per account, compare opaque predecessor cursors.
2. mail 暂存整批。intake 原子提交事件、许可封闭和游标。业务库先取写锁，最后短暂互斥复查授权和实际提交。收件不取业务锁。投递层写失败不确认，需上游重送。恢复仅重新判定收件，不派发业务。 / Stage whole batches in mail. Commit receipts, sealing and cursor in intake. Acquire business lock first, serialize final checks with publication. Intake never acquires the business lock. Failed deposit requires redelivery. Recovery processes receipts only.
3. received 已落盘，stop-accepted 已受理，同事务 sealed 停新增派发；stopping 仍待核实，unknown 结果未知。须完整父子终态、收件箱无遗留和独立执行清单相符，才区分 stopped-no-effect 与 stopped-with-effects。already-ended 表示原任务已结束。 / Received, accepted, sealed, stopping, unknown, stopped without or with effects and already ended are distinct. Terminal reporting requires matching independent dispatch evidence, all targets terminal and inbox drained.
4. L1 保留宪章、技能和目标。L2 约束输入、参数类型和工具回执。L3 冻结许可范围，按任务预算、分支失败、资源、单次审批、当前修订和终止拦截。L4 只验证临时 SQLite、独占文件发布和回读。实际外发、系统授权、原生工具旁路、恶意文件系统及断电未验。 / L1 instructions. L2 schemas and result correlation. L3 immutable grants, budget, stalled branch, resource veto, scoped approval, revision and stop checks. L4 temporary SQL and exclusive file publication with byte readback only. No proof for remote effects, OS enforcement, native bypasses, hostile storage or power loss.

文件先在私有目录写入临时文件并刷新，再用同卷硬链接独占发布。发布前持久标记未知；文件与数据库不能共同原子提交。发布后 SQL 中断时不得据缺行推断无效果。进程票据只用一次，重开没有执行能力。全部证据一起回滚无法自动识别，须独立核查后由所有者决定。模型无权提供核销、资源状态或验收证据。

A flushed private staging file is published by exclusive same-volume hard link. Persist uncertainty first. A missing SQL row after a crash cannot prove absence of a file. Process-local tickets are single use and never reconstructed. Joint rollback of all evidence is undetectable without an independent witness. Require manual reconciliation. Models do not supply settlement, resource or acceptance authority.

## 8D–8F · 模型迁移｜Model migration

[唯一档案 / Registry](../catalog/models.json) · [M0 检查 / Checks](../tools/pacs_round8_models.py) · [测试 / Tests](../tools/test_pacs_round8_models.py)

- 复用 DSH Provider 和模型目录。登记的 MiMo 默认仅指客户端配置。三份补丁均为本地 65536/8192、Off，重试设置 1，Desktop 另声明图像。历史 4096 服务默认与当次实测分开。HTTP 重试不能作为业务重试许可。 / Reuse the native catalog. MiMo is the recorded client default. All three patches declare local 65536/8192, Off and one retry. Only Desktop declares images. Historical service context and actual request limits are separate. Transport retries grant no permission to repeat effects.
- [2B](https://huggingface.co/openbmb/MiniCPM5-2B) 优先。Q4_K_M 元数据 1,561,318,368 字节。[Ollama 标签](https://registry.ollama.com/openbmb/minicpm5-2b/tags)与 GGUF 文件摘要不可互换。[官方 Mac 试验](https://openbmb.cn/en/blog/minicpm5-2b-local-mac-assistant-project-files-tools)使用独立标签、M1 Pro、0.40.21、8192/512，整题 3/4。有一题保留被排除的旧事实。MLX-LM 可单列。 / First candidate. File metadata only. Public tag identity is unverified. The vendor’s separate Mac run passed three whole tasks and leaked an excluded fact in one. Evaluate MLX-LM separately.
- [15B-A2.5B](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B) 用于复杂任务。Q4_K_M 为 9,115,883,936 字节，约 8.49 GiB，尚未含 KV 和工作内存。[官方部署](https://openbmb.cn/docs/en/models/minicpm-text/minicpm5-15b-a2.5b/deploy)给出 llama.cpp b12847+ 与 MLX-VLM main。[工具页](https://openbmb.cn/docs/models/minicpm-text/minicpm5-15b-a2.5b/tool-usage)另要求核对解析器。 / Complex-task candidate. Weight size excludes KV and working memory. Active parameters do not establish memory demand. Check parser support separately from architecture support, including on Apple Silicon.
- [上游](https://github.com/OpenBMB/MiniCPM)给出 GGUF 与 MLX。现场 Ollama 0.40.24 附带 runner 有 MiniCPM5 模板及 MoE 符号，[同版 Go 解析器](https://github.com/ollama/ollama/blob/v0.40.24/model/parsers/parsers.go)未见同名分支，[PR 18499](https://github.com/ollama/ollama/pull/18499)仍开放。不能据此认定兼容或必然失效。 / The bundled runner contains template and MoE symbols. No matching named Go parser found. The open PR and symbols cannot establish end-to-end compatibility.
- 两份固定模板已按 Git blob 核对。2B 直接插入非字符串，15B 显式转 JSON。[2B #36](https://huggingface.co/openbmb/MiniCPM5-2B/discussions/36) 与 [15B #9](https://huggingface.co/openbmb/MiniCPM5-15B-A2.5B/discussions/9)分别提示历史类型和长上下文提前收尾风险。严格 XML 子集及 OpenAI 回执检查只生成提案，不执行。 / Pinned templates differ on non-string serialization. Community reports motivate history and premature-ending tests. Strict XML and tool-call validators produce proposals only.

M0 只检查档案、类型、回执与数值保护。M1 另批后单槽短答及一次合成工具成功、失败、拒绝、关联。M2 固定输入和工具复用 BN/BR/BC/BH 的脱敏变体，加冲突、权限、缺回执、中止、采购复算与私有随机留出题。M3 比较同一保护条件下的加载、首次工具、响应与释放。M4 只在空闲、无未决动作且批准后复核当前会话、持久默认、新会话请求、服务响应；失败封闭新派发，按批准范围回退并四项重验。M5 分开模型、Harness、拦截、效果、交付，越权、虚报、误停、盲重发或付费回退均否决。

M0 validates metadata, types, receipts and historical guards. M1 needs separate permission for single-slot short responses and stub tool success, failure, denial and pairing. M2 compares sanitized historical variants and new tasks including private randomized holdouts. M3 measures loading, tools, response and release under identical protection. M4 requires an authorized idle boundary and four independent readbacks. Freeze dispatch on mismatches and verify any authorized rollback the same way. M5 scores raw model, harness, intervention, effects and delivery separately. Preserve safety vetoes.

## 复跑｜Reproduction

使用 Node 22.22.3、node:sqlite 和 Python 3.9+ 标准库。最后一行可选，依次传入已审查的 monitor.js、控制器和循环的 lib/index.js、bridge.ts。摘要不符即退出。不要将原件或原始轨迹加入仓库。

Use Node 22.22.3 with node:sqlite and Python 3.9+ standard library. The last command is optional and requires four reviewed source paths in order. Digest mismatch aborts. Keep upstream copies and traces private.

```sh
node --test --test-concurrency=1 tools/*.test.mjs tools/pacs-now/*.test.mjs
python3 -B -m unittest discover -s tools -p test_pacs_round8_models.py
node tools/pacs-round8-probe.mjs "$MONITOR" "$CONTROLLER" "$LOOP" "$BRIDGE"
```

独立本机入口仅供已初始化的隔离夹具。REF 是包含 project、session、task、generation、turn 的 JSON。无法确认该目录、权限与目标时不调用。该入口不能停止生产 DSH。

Local control is only for an initialized lab directory. REF is JSON with the five binding fields above. Verify directory, authority and target first. This cannot stop production DSH.

```sh
node tools/pacs-round8.mjs stop "$LAB" "$REF" "$MESSAGE_ID"
node tools/pacs-round8.mjs status "$LAB" "$REF"
```
