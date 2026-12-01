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
