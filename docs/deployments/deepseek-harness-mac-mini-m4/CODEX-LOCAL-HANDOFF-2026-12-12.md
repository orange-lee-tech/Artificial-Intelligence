# PACS 本机施工交接｜Codex local handoff

**2026-12-14 · R14 续接入口 / R14 resume entry**

**现行状态与优先事项 / Current status and priorities:** [CURRENT-STATE.md](../../../CURRENT-STATE.md).

原 12 月 12 日完整性恢复交接全文保存在 [固定 R14 历史快照](https://github.com/orange-lee-tech/Artificial-Intelligence/blob/481acc8dc30b140a9189fed4fb89216ef549533d/docs/deployments/deepseek-harness-mac-mini-m4/CODEX-LOCAL-HANDOFF-2026-12-12.md)，包括全部 M0/I0/I1/R1–R3/P9 门槛、原始证据索引及回退资料。旧门槛不再是现行施工清单。  
The complete December 12 recovery handoff is retained in the pinned historical snapshot. Its gates, evidence and rollback material are historical, not a fresh installation checklist.

## 本机路径｜Local paths

```sh
WORKSPACE_ROOT=/Volumes/SSD/AI-Workspace/pacs-mimo-integration
PRIVATE_EVIDENCE_ROOT="$HOME/AIWorkspace/PACS-M0-20261212"
HISTORICAL_SOURCE_ROOT="$HOME/AIWorkspace/pacs-mimo-integration"
```

- Git 工作副本 / Local checkout: `${WORKSPACE_ROOT}/repo/Artificial-Intelligence`.
- R14 脱敏交付 / Redacted outputs: `${WORKSPACE_ROOT}/runs/CODEX-20261214-R14/`.
- R14 私有证据 / Private evidence: `${PRIVATE_EVIDENCE_ROOT}/round14/`；检查 `checked.json` 和实际文件，未实查不得宣称校验通过。 / Check actual files and manifest on host.
- 历史原件保留在 HISTORICAL_SOURCE_ROOT，公开仓库不纳入私有日志、配置、凭据、截图或备份。 / Keep raw private artifacts off the public repo.

## 续接纪律｜Resume discipline

Codex 保持 main 日常主写入者。先核对远端 main 和本地工作树，干净时仅快进同步。不得覆盖未提交工作、强推、自动合并历史 PR 或启动旧修改版 DSH。  
Codex remains the routine primary writer. Check main and local working tree; fast-forward only if clean. Never overwrite uncommitted work, force-push, auto-merge legacy PRs or launch the old modified DSH.

[已批准待办](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/6#issuecomment-7700954416) 继续有效；当前优先顺序以 CURRENT-STATE 为准。高影响变更、真实外发、付费和停机仍需相应批准。  
The approved backlog remains in effect. Use CURRENT-STATE for priorities. High-impact changes, outbound delivery, paid actions and downtime retain approval requirements.
