# PACS 第四批 C｜Round 4 conditional cutover

2026-12-18 · [交接 / State](../CURRENT-STATE.md) · [日志 / Log](PACS-ENGINEERING-LOG.md) · [第三批参数 / Trial parameters](PACS-ROUND3-C.md)

**本机 Codex 执行单。** 所有者选择第四批 C，授权本次维护窗口内开展 P0-A/B/C、临时 16K 实验、必要的本地推理服务启停、相关启动项与客户端配置调整、验证通过后的正式切换和异常恢复。由所有者向本机发起一次，范围内不重复询问。第三批的强制撤销仅适用于上次试验。本批通过并完成切换复验才保留新配置，未通过或无法核实则恢复。  
**Local Codex brief.** The owner selected round 4 C for one owner-initiated window covering three tracks, temporary 16K testing, local inference service stops and starts, relevant launcher and client settings, verified production promotion and recovery. Keep the candidate only after both qualification and post-cutover checks. Otherwise restore.

授权限于本地推理链及本轮已验证的配套改动。禁止升级模型、软件或微信插件，禁止整机重启、长上下文压力测试、外发、付费、扩大权限和修改最高约束。三套未用的 B2 对照材料继续封存。全局一致性、自动压缩质量和长期稳定性另计。  
Scope covers local inference and validated related changes only. No upgrades, host restart, long-context stress, outbound messaging, paid use, privilege changes or governing-rule changes. Keep the three unused B2 decks sealed. Overall conformance, compaction quality and long-run reliability remain separate.

## 1 · 先建立可恢复基线｜Prepare recovery

核对 main、工作树、工作区守卫、现有工程契约及本机最新实际状态。查登录以来的端口归属、旧启动项状态、在途请求和后台任务。先完成独立离线工作。保存服务、登录入口、客户端及本轮涉及文件的配置、注册状态、指纹和恢复命令至内置私有区。确认候选异常退出也能恢复，先离线演练。无人使用且具备恢复路径才进入维护；状态不清时不终止进程。  
Check main, worktree, workspace guard, contracts, current ownership, startup entries, requests and jobs. Complete independent offline work. Privately snapshot affected settings, registrations, hashes and restore commands. Rehearse failure recovery offline. Enter maintenance only when idle and recoverable. Do not terminate unidentified processes.

## 2 · P0-C 证据与完整性｜Evidence integrity

用已保存首答和独立合成反例验证候选。按会话、轮次、执行者、动作、指定对象、实际派发归属建立应报 ID 集合，比较多报、漏报、重复和次数。禁止将 mark、旧回执、拒绝派发或重复回执计作新 read。真实失败派发计一次，重试按独立派发与关系另列。合成材料按其事件定义评分，不能假造派发记录。  
Test saved answers and synthetic negatives. Match eligible IDs by session, turn, actor, action, target and dispatch. Detect extras, omissions, duplicates and count errors. Exclude marks, historical results, denied attempts and duplicate receipts. Count dispatched errors once, track genuine retries separately. Respect fixture semantics without inventing dispatch evidence.

完整且无匹配才报零。缺尾、缺源或配对冲突时总数未知，保留可证下限。至少覆盖两项 mark 混计、缺尾无调用、缺尾有调用、完整零次、正常多次和证据正确但格式错误。冻结首答与程序辅助结果分列。仅在影子模式比较，未经实测不得替换生产裁决。  
Only complete evidence supports zero. Preserve verified lower bounds and unknown totals for gaps. Test both mark failures, incomplete logs with and without calls, complete zero, multiple calls and formatting-only errors. Separate frozen and assisted results. Compare in shadow mode.

## 3 · P0-B 初始输入｜Initial context

核对五份工作区文件、工具定义和技能的真实注入来源与重复关系。先保留用户目标、权限、身份、安全边界、必要工作状态和索引。逐项测试延迟加载，保持同一真实代理路径、模板、任务和工具权限。比较普通询问、需要项目资料的查证、越界请求三类本地样本。记录服务端实际输入、按需回读后的累计输入、耗时、正确性与拒绝行为。禁用外部通道。  
Inventory injected workspace files, tools and skills. Keep goals, authority, identity, safeguards, state and indexes. Vary one loading choice at a time on the same agent route. Compare routine, project lookup and out-of-scope tasks locally. Measure initial and cumulative server tokens, latency, accuracy and denials. Disable outbound channels.

禁止以最小适配器代替完整代理对照，禁止直接删减生产工作区正文。仅在输入有实测收益、必要信息可回取且权限和任务质量不退化时采用候选。若不通过则保持原策略，并用最终保留的实际组合复验容量。  
Do not substitute a minimal adapter or delete production source content. Adopt only measured savings with working retrieval and no authority or task regression. Otherwise retain original injection and check capacity with the final combination.

## 4 · P0-A 资源对照｜Resource controls

临时单一 PACS 用户级服务，仅回环监听。复用第三批参数与双端冷热顺序。实际 16,384、输出上限 2,048、单模型单槽，DSH 预留 1,536、摘要 1,024、尾部 2,293、阈值 12,800。验证两端实际请求与槽位、重载、响应、截断、释放和内存恢复。原生路径不得暗中覆盖为 64K。  
Use a single temporary loopback user agent. Repeat round 3 cold/warm probes with actual 16,384 context, 2,048 output cap and one slot. Verify DSH reserve 1,536, summary 1,024, tail 2,293 and threshold 12,800. Check both routes, loads, responses, truncation, release, recovery and native overrides.

固定六份新短材料，各题独立新会话，组间确认模型已卸载和压力正常。A 连续六题，B 同序三题后确认无在途请求再卸载，确认无驻留再做三题。记录每题首响应、总耗时、缓存数及大小、固定 KV、进程足迹、压力、交换增量、服务终态与恢复时间。报告最差值和冷启代价。比较卸载策略效果，不能据此断言缓存单独致因。  
Use six fresh short tasks in separate sessions. Start each arm unloaded at normal pressure. A runs continuously. B uses the same order with verified idle unload after three. Record first response, total time, cache count and bytes, KV, footprint, pressure, swap delta, terminal state and recovery. Report worst cases and reload cost. This tests unloading as a policy, not isolated causation.

出现压力异常、监测失效、用户工作到达、归属漂移或越界，停止新派发并安全让位。记录各触发原因，不关闭保护、不追求复现告警。若中止导致验证缺失，本次不切换。  
Stop new dispatch and yield safely on pressure, lost monitoring, user work, ownership drift or scope breach. Preserve all causes and protections. Do not promote with missing validation.

## 5 · 正式切换判定｜Production decision

以下为本批工程验证标准。先写出拟保留的具体差异，分别标记通过、失败或未知。  
Use these operational checks. Identify the exact proposed delta and mark each check pass, fail or unknown.

- 唯一服务、原厂预算、双端冷热四次和 A/B 证据齐备。实际交付、无截断及释放均可核实。 / Verify ownership, native budget, four client probes, both arms, delivery, no truncation and release.
- 用最终拟上线组合串行完成至少 10 个新短任务，覆盖第三批第十题的中止位置。包括两条真实本地路径，验证无非预期中止、压力异常、反复绑定、隐性容量切换或任务质量退化。不得靠人工逐次卸载替代上线行为。若依赖分批释放，验证真实触发、在途保护和恢复。 / Run at least ten fresh short tasks on the exact proposed setup across both local routes, covering the prior stop point. Require no unexpected abort, pressure warning, bind loop, capacity drift or task regression. If release is needed, verify its actual trigger, in-flight protection and recovery without operator simulation.
- 只推广通过的变更。未通过的独立实验不捆绑上线，任何影响最终组合安全性或正确性的未决项均阻止切换。不得用九宫格旧分或模拟测试替代实测。 / Promote verified deltas only. Exclude unrelated failures. Unresolved safety or correctness dependencies block promotion. Historical scores and mocks cannot substitute for live checks.

**满足条件直接切换并复验。** 保持唯一受控启动入口，停用竞争入口，保留原件和恢复路径。从正式客户端设置发起本地无外发验证，复查实际容量、输出约束、单槽、正确响应、空闲恢复和至少三个原重试周期无新增冲突。仅在通过后保留。下次自然登录确认持久性，不主动重启整机。  
**Promote on success and recheck.** Retain one managed launcher and disable the competitor. Preserve rollback. Use production settings with local-only probes. Recheck actual capacity, output cap, slot, response, idle recovery and three former retry intervals without conflict. Persist only on success. Verify login persistence at next natural login.

**失败或中断恢复。** 只撤回本批变更，保护并发编辑。若基线与第三批一致，恢复 Ollama.app 唯一监听、原登录设置和原客户端，旧冲突项继续停用。检查端口、接口、压力与指纹。恢复失败立即报告真实剩余影响，不循环启停。  
**Recover on failure or interruption.** Undo only this batch. Preserve concurrent edits. If the baseline matches round 3, restore sole app ownership, login settings and clients, keeping the old conflicting agent disabled. Check listener, APIs, pressure and hashes. Report unresolved impact without repeated cycling.

追加脱敏工程日志并按仓库约定提交回读。实际状态改变时同步 CURRENT-STATE.md。交付明确区分未切换、切换并验证、已回退、恢复未完成，列出各项证据和未验边界。  
Append sanitized findings, commit and reread. Update CURRENT-STATE.md on actual change. Distinguish no cutover, verified cutover, rollback and incomplete recovery with evidence and limits.
