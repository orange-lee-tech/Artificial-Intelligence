# MiMo 9B 下载前置检查 — 旧4B manifest 阻断（2026-12-01）

**状态：BLOCKED；下载 NOT ATTEMPTED；推理 NOT ATTEMPTED。** 用户终端实际输出：

| 项目 | 结果 |
|---|---|
| 外置/内置可用 | 928.56 / 115.78 GiB |
| 实际 Ollama 模型存储 | PASS（外置目标） |
| API version | 0.40.19 |
| CLOUD_POLICY / SINGLE_MODEL_PREFLIGHT | PASS / PASS（无驻留、18861未监听等脚本子项；不等于完整进程隔离） |
| Swap total/used/free | 0/0/0 MiB（合法动态零分配） |
| Pressure free / throttled | 77% / 0 |
| RESOURCE_PREFLIGHT | PASS |
| 旧4B manifest校验 | BLOCKED: local manifest digest mismatch |

下载脚本在验证已有 qwen3.5:4b 时停止，发生于 pull 之前。原校验假定 /api/tags digest 等于旧式 manifests/registry.ollama.ai/library/qwen3.5/4b 原始文件 SHA-256。未输出双方摘要、实际 manifest 类型或引用图，故无法判定损坏、旧副本、新索引、变体选择或其他原因。上游 main 的 [manifest路径](https://github.com/ollama/ollama/blob/main/manifest/paths.go)、[解析](https://github.com/ollama/ollama/blob/main/manifest/manifest.go)、[列表](https://github.com/ollama/ollama/blob/main/server/model_list.go) 存在 manifests-v2 与多变体处理，但 v0.40.19 固定源码本轮未能获取，不能认定本机必然采用此机制。下一步只读取 /api/tags 中目标4B完整digest、外置 manifest 候选、引用blob、摘要/大小及类型（不输出完整模型模板或配置），确定真实映射后再修复。禁止删除/重下载4B、跳过验证、改生产配置或运行推理。新增模型下载仍阻断，首次推理仍须通过快速Swap监督及清理回归。

用户同时确认 Mac 已部署 OpenClaw，微信 ClawBot 通过现有 OpenClaw 介入。此前“未安装”是错误记录，已修正架构和待办；不重复安装、重绑或更改配置。版本、具体插件、实际绑定状态和本地9B端到端反馈尚未独立验证。当前主线仍为MiMo 9B，CI/微信后续任务保留。

## 补充取证与校验器修订（2026-12-02）

**根因：旧校验器将旧式命名 Manifest 当作当前 API 选中 Manifest，假设不成立。** 用户实机输出：

| 对象 | SHA-256 | 大小 / 直接引用 |
|---|---|---|
| API qwen3.5:4b（3973305013 bytes；safetensors/NVFP4/MLX） | `7f3251fa6878a78a606bcb3c074283306e5ad2ea411a7774a9dd98a4bc7f2d13` | 原基准 ID 不变 |
| manifests/registry.ollama.ai/library/qwen3.5/4b | `3b6225ff07117608fdd54a729806671494c57980272eab2b7e7dd2b972423c1c` | 150854 bytes；733 layers + config，734/734 size OK |
| manifests-v2/ollama.com/library/qwen3.5/4b | `492e37dc69072c5a189a0cf21d32d844c983d599e4553a1e4d2ebd3f6b1299e2` | 470 bytes；v2 list，2 descriptors；旧诊断0/2 size verified |
| blobs/sha256-7f3251fa… | 与完整 API digest 一致 | 150533 bytes；731 layers + config，732/732 size OK |

```mermaid
flowchart TD
    A["qwen3.5:4b"] --> B["API digest 7f3251fa…"]
    A --> C["v2 named index: 2 descriptors"]
    C -.->|membership 待新脚本核实| D["selected manifest blob"]
    B -->|SHA256 match| D
    D --> E["732 / 732 direct refs size OK"]
    A -.-> F["legacy manifest: 3b6225ff…"]
    F --> G["734 / 734 refs size OK"]
```

直接引用大小通过不等于全部权重内容哈希通过。索引两个引用旧诊断未核实，可能因 descriptor 缺 size（公开上游示例存在不含 size 的 descriptor），也可能有未下载变体；本机字段与 membership 尚待检查。不将其视作损坏，也不跳过索引关系。参考 [v0.40.19 manifest package](https://pkg.go.dev/github.com/ollama/ollama%40v0.40.19/manifest)（索引可检索，完整页面抓取失败）、[上游路径代码](https://github.com/ollama/ollama/blob/main/manifest/paths.go)、[上游解析代码](https://github.com/ollama/ollama/blob/main/manifest/manifest.go)、[公开无size descriptor示例](https://github.com/ollama/ollama/issues/18847)。未获得固定版本完整源码。

新脚本 [pacs_mimo_download_v2.py](../scripts/mac/pacs_mimo_download_v2.py)：优先 named v2，要求 API digest 唯一匹配索引描述符，校验选中 blob 内容 SHA-256、可选 descriptor size、所有 config/layers 文件存在、路径边界及声明大小；v2 不存在才兼容 legacy；不要求所有未选中变体已下载。固定基准4B完整摘要，限定 MiMo 官方精确 Q4_K_M tag 与公开短ID cc58eacf0e3e（[官方页面](https://ollama.com/library/mimo-v2.6:9b-q4_K_M)）。后验验证量化/格式，若摘要与公开ID不同则停止并保留文件。默认 dry run，--pull 显式下载，不执行推理。下载前后重核资源、实际外置路径、禁云配置及最近日志、0.40.19、loopback、Ollama空闲/MLX端口和4B身份；这些是瞬时检查，非独占锁或持续监控。OpenClaw/DSH/CI 负载须由用户保持空闲。未做全量权重哈希，未关联最新日志与 PID 的精确启动时刻。未测试真实 Mac/API/pull，首次推理前独立快速 Swap watchdog 与卸载/超时回归仍为硬门槛。

隔离 Linux 代码环境：py_compile PASS，9/9 合成 Manifest 回归 PASS（legacy、v2 direct、list 有/无 size，未关联、descriptor size 不符、SHA 不符、layer size 不符、layer 缺失均按预期）。测试脚本 SHA-256 `f93713815a5512b6801f6ad272405cf7360bea4db72011147c6fc60eb1007906`，Git blob `d5170c8a37089336035e982c2de9aa2c39a47dc5`。本机 dry-run/pull 待执行；AI-02 仍有监督器待办，AI-03 未下载。不改生产配置、不删除或重拉4B、不运行35B、不修改现有 OpenClaw/微信。
