# PACS 最小可用系统｜Production readiness

2026-12-12 · R6 · **生产替换待批准，微信工具验收失败。** 基于 `1bbaca9`。当前目标是让已授权用户能在 Mac 上提交真实任务，取得可回读的结果。优先修复工具执行的真实性，再降低延迟。

2026-12-12 · R6 · **Production replacement on hold. WeChat tool execution failed acceptance.** Based on `1bbaca9`. An authorized user should be able to submit real Mac tasks and verify the results. Prioritize correct execution before latency.

## 有效决策与实测路径｜Decisions and observed paths

沿用[总览](../../00-PACS-OVERVIEW.md)和[架构](../../04-ARCHITECTURE.md)中的任务证据与人类审批，按 [Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5) 优先原生 CLI、其次 MCP、GUI 按需。[旧路由](../../05-EXECUTION-CAPABILITY-AND-MODEL-ROUTING.md)、[云工作站](PHASE2-CLOUD-WORKSTATION-SPEC.md)和[自适应路由](MODEL-ADAPTER-AND-ADAPTIVE-ROUTER-SPEC.md)中的云端优先、推理桥与调度设计暂缓。保留[二期验收](../../../tests/PHASE2-ACCEPTANCE.md)中的本地路由、身份与回执要求。主动推送、重试、附件和零推理投递尚未验收。

Keep task evidence and human approvals from the overview and architecture. Follow Issue #5 in preferring CLI, then MCP, then GUI as needed. Defer the earlier cloud-first, inference bridge and scheduling designs. Retain Phase 2 routing, identity and receipt checks. Proactive delivery, retries, attachments and delivery without inference remain unverified.

```text
A  verified rc.5 Headless CLI (candidate) -> Ollama /v1
B  owner WeChat -> existing plugin -> OpenClaw Gateway -> WeChat agent -> Ollama
C  native CLI -> same Gateway -> main agent -> tools / knowledge subagent -> parent
   MCP client -> registered stdio OpenClaw server -> conversations_list
```

两条推理路径独立，共用现有 SSD 权重 `mimo-v2.6:9b-q4_K_M`、65,536 上下文，实测请求串行。Gateway 为本机回环，OpenClaw 2026.6.11，微信插件 2.4.10。主 Agent 与微信 Agent 默认均为本地 MiMo，回退列表为空。另两个旧会话存在显式云模型覆盖，未清除，复用前核实会话实际模型。

Inference paths run independently with the same SSD weights and 65,536 context. Trials were serialized. The loopback Gateway runs OpenClaw 2026.6.11 with WeChat plugin 2.4.10. Both agents default to local MiMo with empty fallback lists. Two older sessions retain explicit cloud overrides. Check the effective model before reuse.

## 七项验收｜Seven acceptance checks

| 项目 / Check | 实测与边界 / Observations and limits |
|---|---|
| 1 · DSH | **候选通过 / Candidate only**　沿用此前问答。原厂只读 CLI 直连本地，32.77 s，额外执行目录检查后读、写、回读，随机值与回答一致，末尾换行未保留。前后 7,621 项清单、严格验签、公证均通过。 / Prior Q&A retained. Direct file trial included an extra directory check. Value matched, trailing LF lost. Manifest, strict signature and notarization verified before and after. |
| 2 · CLI | **实测通过 / Verified**　原生 OpenClaw CLI 新会话，无外发。17 + 26 返回 43。 / Fresh session returned 43 without channel delivery. |
| 3 · MCP | **限定通过 / Scoped**　独立配置注册一个 stdio 服务，SDK 发现、调用只读工具并回传 5 条会话路由记录。生产 OpenClaw 注册表为空，DSH 内置客户端未实测连接。 / Separate registration, discovery and read returned five route entries. No production registration or DSH client test. |
| 4 · OpenClaw | **主路径通过 / Main path verified**　首次空参数校验失败，随后一次真实 `uname -s` 退出 0，调用 ID、Darwin 与回答一致。知识子任务返回 91，核对父子会话及最终回传，初始 yield 无正文。 / Empty arguments rejected, then one verified execution. Child and parent returned 91 after the initial yield. No WeChat delegation claim. |
| 5 · 微信 / WeChat | **问答通过，工具失败 / Q&A verified, execution failed**　绑定 owner 与实际私聊一致。插件本机模拟 owner 和非 owner 共四项通过，未用陌生人实测。见下表。 / Owner matched. Four local authorization cases passed. No live stranger trial. |
| 6 · 本地失败 / Local failure | **部分 / Partial**　候选 DSH 与独立 OpenClaw 指向不可用回环地址，均退出 1，无成功答案，仅见本地候选失败。未做生产断服或全机网络审计。 / Both isolated clients failed locally with exit 1 and no successful reply. No live outage or host-wide traffic audit. |
| 7 · 恢复 / Recovery | **部分 / Partial**　内置私有副本核对当前配置与两份 LaunchAgent 的哈希、属主、属组、模式。副本配置验证、plist 语法、标签与程序路径通过。 / Private copies of config and two service definitions checked offline. No service restart, independent disaster recovery or full metadata guarantee. |

## 微信质量证据｜WeChat quality evidence

所有测试由绑定用户发送，后台有本地模型会话及插件发出记录，用户确认收到。下列时间从会话输入到助手输出，未计完整网络投递。

The bound owner sent the tests and confirmed receipt. Local sessions and plugin sends were observed. Durations cover transcript events, excluding full delivery latency.

| 测试 / Test | 秒 / s | 证据 / Evidence |
|---|---:|---|
| A · 17 + 26 | 90.643 | 43。同期 Ollama 输入评估 17,421 tokens，89.067 s。 / Correct. Prompt evaluation dominated. |
| B · kernel | 4.797 | Darwin。仅重算 565 tokens，3.453 s。零工具调用、零结果。 / No tool call or result. |
| C · kernel + live clock | 5.785 | 六位时间与入站秒相同，零调用、零结果，来源未定。 / Time matched the inbound second. No execution evidence. |

B 的低延迟与前缀复用相符，无法代表冷启动或真实执行耗时。微信会话报告含 20 个工具，系统提示约 3.2 万字符。绕开微信投递，直接在同一 Agent 的新会话测试仍未调用工具。不能据此将故障归因于微信网络或某个特定插件。

B is consistent with prefix reuse. Its latency does not measure cold starts or actual execution. The session reported 20 tools and about 32k system prompt characters. A fresh session on the same agent also skipped execution without channel delivery. No specific plugin or network cause is established.

独立精简试验将首轮输入降到约 2.5–2.7k tokens。部分真实执行成功，但有空参数重试或回复偏离。另一次兼容端点在工具结果回送时出现参数类型 400。更换独立本地 Provider 标识后仍未通过严格验收。保留现状。下一步先在本地核对一次合法参数、对应结果、退出 0 与逐行一致的最终回复，三次连续通过后再由 owner 发起微信复测。无结果应明确报告未执行。

Isolated lean trials reduced initial input to roughly 2.5–2.7k tokens. Some commands ran, with invalid first calls or inaccurate replies. A compatible endpoint returned HTTP 400 on argument type during follow-up. A separate local provider ID also failed strict acceptance. Require three consecutive single valid calls with correlated zero exits and exact replies before owner retest. Report missing execution explicitly.

## 下一步与审批｜Next steps and approval

- **A**　按[切换清单](PRODUCTION-CUTOVER-2026-12-12.md)一次批准 DSH 专属窗口。沿用 [V2b](MIMO-AGENTS-V2b.zh-CN.md)、Off、关闭自动标题和团队，按需增加工具或手选 High。保留合法宿主能力。候选的输出上限和单次测试权限不直接迁入生产。

  Approve one DSH-only window using the linked checklist. Keep V2b and Off, disable model titles and teams, and enable broader tools or High on demand. Review test output limits and execution permissions separately.
- **B/C**　先修正独立候选的工具行为。通过后才提请微信 Agent 局部变更，保留 owner 校验，禁止将消息直接拼接为命令。需要重启另批。复用现有 CLI 与 MCP，不增网关。

  Resolve tool behavior offline first. Seek approval for a scoped WeChat agent change only after validation. Preserve owner checks and never interpolate messages into commands. Any restart requires approval. Reuse existing CLI and MCP.
- **门槛调整**　QA7、完整 Desktop、T6 与 TCC 分项验收，不阻塞 Headless、CLI、MCP 或 P9。保留原完整性失败。测试账户按需使用，日常注销。暂缓密码、账户体系、Runner 和自动登录。

  QA7, full Desktop, T6 and TCC are independent checks. Preserve integrity failures. Keep the test account signed out when idle. Defer credential systems, additional accounts, Runner and auto-login.

`WORKSPACE_ROOT/runs/CODEX-20261212-R6/` 仅存脱敏结果。原始记录、短配置候选、离线恢复副本及核对脚本留在 `PRIVATE_EVIDENCE_ROOT/round6/`。历史源目录不变。以下在该私有目录内运行，第一行只核对现有记录，第二行重新调用只读 MCP。

Only redacted results go to the external workspace. Raw evidence, candidate settings, offline copies and scripts stay in the private directory. Historical sources remain in place. Run there to check saved evidence or repeat the read-only MCP call.

```sh
/usr/bin/python3 -B collect.py
/opt/homebrew/bin/node mcp_read.mjs
```
