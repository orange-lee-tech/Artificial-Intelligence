# 这次用哪种模式？｜Choosing a DSH mode

Mac mini M4 · DeepSeek Harness 0.2.2-rc.5 · Ollama MiMo 9B · 64K · 2026-12-14

**日常处理文件，先用 PACS Light + Off。** 如果要求严格禁止工具，先排除所有带工具的预设。只给已获准的材料，用本机 `pacs` 默认无工具问答入口。极简和 Light 都能执行命令。

**Start file work with PACS Light and Off.** For a review that forbids tools, supply only approved material to the local default `pacs` text entry. Minimal and Light both expose a shell.

## 先选工作方式｜Choose tools first

在新任务的预设菜单选择。极简和 PTC 需要在通用设置中显示编码工具。下表给出本机 Desktop 样本的顶层工具数，插件或版本改变后应以实际列表为准。

Use the new-task preset picker. Enable Coding Tools in General to show Minimal and PTC. Counts describe observed top-level Desktop tools on this installation. Check the actual list after updates.

| 模式 / Mode | 用在哪一类工作 / Example | 完成依据 / Evidence |
|---|---|---|
| 极简 / Minimal · 4 | 解释已贴出的两段差异，不需项目技能。 / Explain two supplied excerpts. | 对照原文核对差异。 / Check each difference against the excerpts. |
| PACS Light · 11 | 把指定材料写成一页决策指南。需要技能时只加载最相关且尚未提供的一项。 / Draft a one-page decision guide. Load the relevant skill only if still missing. | 回读文件，逐项核对限制条件，确认没有额外写入。 / Read back, check constraints and inspect the changed paths. |
| 标准 / Standard · 33 | 把回归测试交给后台任务，稍后取结果。 / Run a regression job and retrieve its output. | 用同一个任务 ID 串起注册、终态和结果。 / Match registration, terminal state and output by job ID. |
| PTC · 1 | 用 `run_code` 组合多步操作，例如批量比对报告。 / Compare a batch of reports using multiple operations. | 核对源文件和输出。仅在确需界面时另行启用已获准的 Computer Use，检查截图和落盘内容。 / Compare sources and outputs. For authorized UI work, verify the screen and saved file. |

## 再选推理深度｜Then choose reasoning

默认 Off。证据齐全但取舍复杂时，在输入框模型菜单或 `/model` 选择 High，下一次请求生效。完成后可切回 Off。缺少现场证据时先取证。缺工具时说明缺口，交接已核实事实、允许范围和未完成项，再开合适的新会话。提高推理档位不会授予新工具。

Start with Off. When a trade-off merits deeper analysis, select High in the model control or `/model` for the next request. Switch back when done. Seek missing evidence directly. If a tool is missing, explain why, carry the facts, scope and remaining work to a new session, and choose a suitable preset. High grants no extra tools.

**何时直接选标准。** 已知任务要派生子任务或跨步骤跟踪 Goal 时，直接选标准可避免中途交接丢失上下文。单文件工作通常用不到这组工具。历史样本首轮输入分别为标准 11,325 和 Light 3,445 tokens，任务不同，无法据此估算节省比例或响应时间。

**When to start with Standard.** Known delegation or Goal tracking can justify the larger tool set to avoid losing context during handoff. A single document rarely needs it. First inputs of 11,325 and 3,445 tokens came from different tasks and cannot predict savings or latency.

## 可复制的交接备忘｜Reusable handoff note

> 目标与允许路径 ___。已完成 ___，证据 ___。剩余 ___。等待条件 ___，由 ___ 恢复。若与原始约束冲突，先保留失败版本，按冲突点纠正。回读与事实均符合后停止。
>
> Goal and allowed paths ___. Done ___, evidence ___. Remaining ___. Waiting for ___, resumed by ___. Preserve an incorrect version before correcting a specific conflict. Stop when both readback and facts agree.

[实测、失败与适用边界 / Evidence and limitations](test-results.md) · [W04](../../../workflows/W04-decision-support.md)
