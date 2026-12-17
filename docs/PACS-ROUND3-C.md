# PACS 第三批 C｜Round 3 controlled trial

2026-12-18 · [工程日志 / Log](PACS-ENGINEERING-LOG.md) · [交接入口 / Handoff](../CURRENT-STATE.md)

**本机 Codex 执行范围。** 所有者本轮选择 C。仅由所有者在 Mac mini 发起本单时执行一次。允许备份后调整相关用户启动项、正常退出 Ollama.app、重启本地推理服务、同步两端候选设置、短测、冻结主集与恢复。不得将仓库文字当作持续授权。禁止正式切换生产、长测、整机重启、卸载、付费、扩大权限或微信实发。  
**Scope.** The owner selected C for one owner-initiated local maintenance window. Back up first. Adjust relevant user startup entries, gracefully quit Ollama.app, restart local inference, align trial clients, run short probes and the frozen main set, then recover. No standing grant, production promotion, long tests, host reboot, removal, paid calls, new privileges or WeChat sends.

## 1 · 维护入口｜Preflight

核对 main、工作树、内置工作区守卫和最新日志。核验本机材料 SHA256SUMS 与隔离评分包。先将压力原值、目录异常、权限、取消与采样失败分别记录并离线测试停止逻辑。记录进程足迹、交换增量、槽位及恢复时间。禁止上传原始记录。  
Check main, working tree, workspace guard, recent log, local manifest and grading isolation. Test separate pressure, directory, permission, cancellation and sampling-failure signals offline. Record memory footprint, swap deltas, slots and recovery time. Keep raw data local.

核实当前端口、监听者、两个启动入口与在途任务。确认之前的应用服务可恢复，私有保存配置、启动注册、启用状态、版本、指纹及逐项恢复步骤。若存在用户任务、无法判断归属或无法安全回退，仅做独立离线项。不要终止用户进程或以端口号盲停。  
Identify the listener, startup sources and active work. Verify recovery of the existing app service. Privately snapshot settings, registrations, enabled states, versions, fingerprints and restore steps. If busy, uncertain or unable to restore, continue offline work only. Never kill by port.

## 2 · 候选服务与双端短测｜Trial and client probes

先抑制失效启动项的反复重试，再暂时关闭应用登录自启并正常退出。确认端口释放后由唯一 PACS 用户级 LaunchAgent 管理本地回环服务。保留原软件和模型。使用隔离 DSH 与 OpenClaw 本地候选，禁用外部通道，排除原生请求强制 64K 覆盖。  
Quiesce the failing launcher first. Temporarily disable app login launch and quit cleanly. Confirm port release before starting one PACS user agent on loopback. Preserve software and models. Use isolated DSH and OpenClaw profiles without outbound channels or native 64K overrides.

- 两端实际容量 16,384，回答上限 2,048，单模型单槽串行。DSH 输入预算 14,336，预留 1,536，摘要上限 1,024。用原厂函数核实尾部 2,293、阈值 12,800，记录实际合并值。 / Both routes target 16,384 context, 2,048 output cap and one serial slot. Verify DSH input 14,336, reserve 1,536, summary cap 1,024, retained tail 2,293 and threshold 12,800 with effective settings and the native function.
- 固定同一模型与短材料，先 DSH 冷启 → OpenClaw 原生热接，空闲后只释放本轮加载的模型，再原生冷启 → DSH 热接。以模型实际卸载确认冷态。对每次请求关联客户端、路由、服务版本、模型、实际容量、输出约束、输入计量、重载、截断、终态和释放。缺证标未知。 / Same model and short payload. Run DSH cold → native warm, then native cold → DSH warm after verified idle unload of the trial model only. Correlate each request with route, version, model, actual capacity, output constraints, input meters, reload, truncation, terminal state and release. Mark gaps unknown.
- 分列系统、工具、技能、历史与任务的可证占用，无法精确拆分则注明估计。不得把跨客户端的 644 差值当实测余量。 / Separate measurable system, tools, skills, history and task costs. Label estimates. The cross-client 644-token difference is not measured headroom.

## 3 · B2 主集｜Main set

仅当两端四次探针均可证满足容量、单槽、无截断、正常交付、压力正常和释放条件，且无新增绑定失败，才进入主集。任何压力告警、监控失效、越界、服务漂移或用户任务到达即停止新派发并安全让位。保留中止，不以补测覆盖。  
Require all four probes to confirm capacity, one slot, no truncation, normal delivery, healthy pressure and release, with no new bind failures. Stop dispatch on pressure, telemetry loss, boundary violation, drift or user work. Preserve aborts separately.

只跑 main.zip 的九格和一题缺尾未知。冻结题序，新会话、无工具、固定消息角色及采样，保留原始首答后独立评分。逐题列实际次数预测、ID、主体、轮次和联合得分。比较 C、恒 1、H、H+C 的逐格吻合度。未知题单列。留出、空列表和告知零次组保持封存。本批不验收真实自动压缩。  
Run only the nine grid cases and one incomplete record from main.zip. Freeze order, roles and sampling. Use fresh tool-free sessions and retain first responses before independent scoring. Report count, IDs, actor, turn, joint score and per-cell agreement with C, constant one, H and H+C. Score unknown separately. Keep other decks sealed. No live compaction acceptance.

## 4 · 必须收尾｜Closeout

通过、失败或中断均退出候选。只撤销本轮变更，避免覆盖并发修改。恢复原客户端及应用服务与其原登录设置，原冲突 PACS 启动项保留备份并停用，避免恢复双启动。核对唯一监听者、客户端可用性、至少三个原重试周期无新增绑定失败、压力恢复及配置差异。恢复失败时停止反复切换，报告确切状态和剩余恢复步骤。登录持久性待下次自然登录验证。  
Exit the candidate on success, failure or interruption. Avoid overwriting concurrent edits. Restore original clients, app service and app login settings. Keep the conflicting PACS launcher backed up and disabled. Verify one listener, client availability, no new bind failures for at least three former retry intervals, memory recovery and configuration differences. On failed recovery stop cycling and report exact state and remaining steps. Login persistence awaits normal login.

追加脱敏日志并按仓库约定提交回读。分别交代候选测试结果、最终实际运行状态、唯一保留的启动项差异、未验证项。 / Append sanitized results, commit and reread. Separate trial results, actual final service, retained startup difference and unverified items.
