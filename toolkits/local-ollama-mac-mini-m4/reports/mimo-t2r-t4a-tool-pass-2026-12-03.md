# MiMo T2-R失败与T4-A原生工具调用通过（2026-12-03）

用户终端实测，非助手直接运行Mac。补记此前GitHub限流期间的T2-R（2026-12-02报告日期），本次T4-A结果于2026-12-03 22:19 UTC+8提供。两次错误确认词取消未进入真实推理，不计模型试验。原T1-R 3/3 PASS及T2失败不变。

## 固定条件

Ollama API 0.40.19 / PID10411 / 禁云与实际外置路径检查通过；MiMo `mimo-v2.6:9b-q4_K_M` digest cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86、5/5引用大小通过；4B基准不变，732/732通过。2K上下文、128输出上限、think=false、temperature0、seed42、keep_alive0，30%启动/15%运行实验红线、Swap delta严格<128MiB、其他门禁及240s请求和60s观察不变。用户确认其他Agent空闲/VM关闭，非全局锁。

## T2-R复测失败（补归档）

证据 mimo-t2r-p8fwndhz；脚本SHA ca005c4ebea16c0afb174387923f411e124a188726307da63d25ba034772b3dd，Mac自测14/14、监督8/8。原T2顺序 D B C F E A，违反E→C、A→D；T2-R顺序 A D B C F E，违反E→C、F→A。两次均排列完整、事实/权限/反馈三字段通过。T2-R修复一条、保留一条、引入一条违规；task score failed。新版独立评分保留指标。仅限本题与关闭Thinking配置，不代表其他模式或总体推理能力。停止同题循环修正；确定性排序交给Python；真实状态、授权、资源检查须独立实施。

## T4-A真实原生调用通过

证据 mimo-t4a-ailo8d52；[脚本](../scripts/mac/pacs_mimo_t4a.py) SHA256 20d09455a3fcbc7c857e9fe0124bce511cfb6554d66ac408eeb9bddd107643b3。此前隔离编译及15/15评分、8/8监督测试通过；Mac评分15/15、监督8/8、dry-run PASS。单一合成工具、提示明确给定工具名称和参数，不能推广为开放工具选择或任意自然语言依赖抽取。API返回结构化调用 ID call_s24nbild，function index 0，name resolve_plan，arguments {"fixture_id":"ci-switch-01"}；五项评分全部true，text/thinking为空。Python graphlib.TopologicalSorter 计算 B E C F A D，side_effect none，executed_plan false。仅纯函数计算，不执行VM、Shell或真实任务。没有将结果回传模型。T4A_RESULT=PASS，failures=[]。

| 指标 | T2-R | T4-A |
|---|---:|---:|
| 启动pressure % | 71 | 74 |
| 基线Swap total/used/free MiB | 0/0/0 | 0/0/0 |
| 输入/输出tokens | 297/35 | 156/24 |
| first_content（或tool）seconds | 6.161105708997638 | 11.896308791008778 |
| decode tok/s | 18.096356376199466 | 18.864409697249805 |
| load_duration_ns | 4585057875 | 9628755958 |
| total_duration_ns | 8089980541 | 11943580750 |
| fast/slow samples | 270/68 | 285/72 |
| min_pressure_free % | 25 | 19 |
| peak_swap_delta_MiB | 0 | 122.38 |
| sampled descendant RSS MiB | 6218.984375 | 5953.15625 |
| cleanup | 4/4 | 4/4 |

T4-A client_exited/unload_ack/runner_absent/observation_complete均true。功能PASS、资源门禁PASS但接近红线：Swap预算95.61%，仅余5.62MiB；最低19%仅高于15%四个百分点。122.38是含60s观察期的采样峰值，非最终Swap值；尚未确定峰值时刻、最终值、Swap I/O、压力恢复、采样最大间隔及加载/生成/清理阶段归属。不能将峰值归因于工具schema，不能用RSS推断完整Metal footprint；采样非硬实时保障。解码24token不是持续吞吐。不同请求及初始状态非严格A/B。

```mermaid
flowchart TD
  A["T2/T2-R排序失败"] --> B["MiMo生成合法原生tool_calls"]
  B --> C["Python白名单及参数校验"]
  C --> D["可信图拓扑排序：PASS"]
  D --> E["T4-A PASS：未执行计划"]
  E --> F["Swap近红线：先只读取证"]
  F --> G["资源恢复核实"]
  G -.-> H["T4-B：结果回传与理解"]
```

下一步暂停新增推理，先读取 mimo-t4a-ailo8d52 的 fast/slow.jsonl 和当前 /api/ps、sysctl vm.swapusage、memory_pressure；核实峰值/末值、间隔、异常样本和当前恢复情况，不强制清零Swap、不purge、不重启、不降低门槛。后续T4-B建议先以已验证工具调用与实际纯函数结果构成第二段对话，独立卸载的单次请求验证结果理解，避免直接引入热驻留或复杂多轮；确认真实API格式及回传协议后实现，尚未执行。新用例还须测试工具选择、多参数、错误结果及授权。通用工具箱、Thinking对照、Qwen同级对照、视觉、DSH、OpenClaw、微信反馈、CI保持待办。上一轮本地报告原件保留于对话文件，本文合并其事实与本轮结果；不提交原始私人日志，不更改生产配置。
