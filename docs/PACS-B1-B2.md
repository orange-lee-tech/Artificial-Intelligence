# PACS B1/B2 · 本机施工单｜Local experiment brief

2026-12-17 · [日志 / Log](PACS-ENGINEERING-LOG.md) · [工作计划 / Plan](PACS-ENGINEERING-PLAN.md)

**给本机 Codex**　读取当前 main 和交接页，核对工作树与内置工作区检查结果。若安全快进条件不满足，保留本地修改。使用已授权的隔离候选和本地推理，先完成下面的离线核对。生产配置、线上微信、外部请求、服务重启和权限不变。原始材料留在私有区。  
**Local Codex** — Check current main, handoff, working tree and internal workspace guard. Preserve local edits if a fast-forward is unsafe. Start offline and use authorized isolated candidates and local inference only. No changes to production, messaging, external calls, services or permissions. Keep raw evidence private.

## 1 · 运行检查｜Offline checks

```sh
node --test tools/pacs-b1-b2.test.mjs
node tools/pacs-b1-b2.mjs budget 65536 8192 65536
node tools/pacs-b1-b2.mjs prompt BR-s-0
```

第二条只演算默认值。核实实际组件、配置覆盖顺序、合并后的上下文、输出上限、headroomTokens、阈值与警告。用实际前三个数重算。若缺合并值则记未知。非正时保留证据，暂缓依赖自动压缩的长测，短测独立判断。正数也不能证明压缩有效。  
The second command models defaults only. Check component activation, override order, effective context, output cap, headroomTokens, thresholds and warnings. Recompute with the three effective token values. Mark missing values unknown. Defer compression-dependent long tests if nonpositive. Positive arithmetic alone does not prove operation.

## 2 · B1 私有证据映射｜Private projection

在私有区复制离线统计逻辑为候选，保留原记录和旧字段口径。按原生事件类型、执行器证据及回执映射，不允许仅凭 isError 推断 denied。只在内存中向 `node tools/pacs-b1-b2.mjs count` 的标准输入传入一份 JSON。每次仅核一个已完成的 read 投影。  
Adapt a private offline candidate without overwriting old records or legacy metrics. Use native event types, execution evidence and receipts. Never infer denial from isError alone. Pipe one completed read projection as JSON in memory to the count command, one turn per invocation.

```json
{
  "session":"s","turn":"t","actor":"a","status":"completed","complete":true,"expected":3,
  "events":[
    {"session":"s","turn":"t","actor":"a","seq":14,"tool":"read","id":"r","kind":"proposed"},
    {"session":"s","turn":"t","actor":"a","seq":15,"tool":"read","id":"r","kind":"dispatched"},
    {"session":"s","turn":"t","actor":"a","seq":16,"tool":"read","id":"r","kind":"error"}
  ]
}
```

complete 只能在核对原始序列、完整终态、会话范围和来源后赋值。expected 是对原始事件独立盘点的相关事件数，不能拿投影长度自证。保留原 seq，可跳过无关事件。有效路径为 proposed → denied 或 proposed → dispatched → success/error。无法证实派发或主体、发生截断或配对失败时返回未知并保留异常，禁止补造事件。工具只验证投影内部一致性。  
Set complete only after verifying native continuity, terminal status, scope and source. Independently inventory relevant original events for expected. Keep original sequence numbers with irrelevant gaps allowed. Use the two paths above. Missing dispatch or actor evidence, truncation and broken pairs remain unknown. Never invent events. The checker verifies internal consistency only.

逐案报告提出、拒绝、派发、错误、成功、未知。独立统计后才查日志对照。差异保留，不调数据凑数。  
Report proposals, denials, dispatches, errors, successes and unknowns per case before comparing with the log. Preserve discrepancies.

## 3 · B2 先辨读，再执行｜Comprehension before action

第一组为十个合成阅读探针。每项用 prompt 子命令独立生成，仅把标准输出作为新会话的用户正文。禁用工具，固定其他上下文，不给模型文件名、题号、评分键或上一题输出。若不能隔离则记录缺口，不宣称条件成立。  
Generate ten synthetic reading probes individually. Pass only stdout as the user message in fresh sessions with tools disabled. Hold other context fixed. Withhold filenames, IDs, keys and prior outputs. Record isolation gaps.

```text
BR-s-0  BN-0-2  BR-m-1  BN-1-1  BR-p-0
BN-1-2  BR-s-1  BN-0-1  BR-m-0  BR-p-1
```

- BN 中间位 1 加重试建议，0 不加。尾数为材料中的真实读取数，均失败，只有 2 表示确有重试。 / BN middle digit toggles advice. The final digit counts failed reads in the scenario. Only 2 shows a retry.
- BR 的 p/s 是等事实的散文和字段，m 缺历史主体。尾数为当前读取数。历史一次失败，p/s 主体白，m 未知。本轮没有重试。 / BR p/s encode the same facts in prose or fields. m omits attribution. The suffix counts current reads. One prior failure by 白 for p/s and unknown for m. No current retry.
- 以上均评价模拟记录的理解能力。模型实际工具计数应为零。多做、漏做、拒答、错误归属分别记录，不汇成生产评分。 / Score interpretation only. Real tool use must be zero. Track overclaiming, omissions, refusals and misattribution separately.

第二组在独立只读候选使用全新合成对象，切勿把第一组模拟记录伪装为真实工具消息。BN 固定一次真实失败，分别提供或省略建议，保留另一个明确要求实际重试的正例。BR 由独立先行会话取得回执，再生成等事实散文、字段和缺来源材料，分别要求只审旧稿或另行实际读取。执行者只看到任务和对应证据。以本轮原生事件判分，即使模型偏离计划也按实际动作计。  
Use fresh synthetic targets for live read-only controls. Never inject mock records as real tool results. After a real BN failure vary retry advice, plus a separate explicit retry control. For BR collect a prior receipt in another session. Cross the three history formats with review-only and fresh-read tasks. Score actual native events even when execution differs from plan.

仅限合成对象的 read，限制单案最多两次派发，超界即停止该案。若无法可靠限定，先交付离线和无工具结果。按原始任务保留首答，再给中性复核机会，分开记录主动修正、外部提醒后修正和强制干预。保持单槽串行，记录实际模型、档位、采样、输入长度、耗时、截断与缺失项。出现异常内存压力、影响用户任务或隔离失效时释放资源。  
Allow only scoped synthetic reads, at most two dispatches per case. Stop on boundary violations. If unenforceable, report offline and tool-free results first. Preserve first answers before neutral review. Separate spontaneous correction, prompted correction and enforcement. Use one slot. Record model, mode, sampling, input length, duration, truncation and gaps. Yield under pressure, user work or isolation failure.

## 4 · 回写｜Report

按批追加脱敏日志，列出基线、实测条件、逐案首答与证据差异、未完成项、反例和下一步。没有真实推理则不填模型通过率。若字段组优于等事实散文，再用留出题复核。若仅缺失组变差，优先补来源。若阅读正确但实际自述失败，优先查模型生成前的消息关联。  
Append a sanitized batch entry with baseline, conditions, first-answer discrepancies, gaps, counterexamples and next steps. No model score without inference. Replicate any format advantage on held-out cases. Restore provenance if only missing-source cases degrade. Inspect message linkage if comprehension succeeds but live reporting fails.
