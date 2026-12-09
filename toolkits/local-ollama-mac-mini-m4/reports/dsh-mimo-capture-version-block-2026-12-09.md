# DSH-01-A版本门禁阻断与恢复（2026-12-09）

用户21:02 UTC+8提供Mac终端：CAPTURE_SELF_TEST=PASS (wire 7/7, HTTP single/repeat PASS)，确认DSH-MIMO-CAPTURE后 BLOCKED: server version changed。未展示实际新版API版本、PID及启动时间，不能认定自动更新、服务替换或其他原因。助手未直接操作Mac。

## 源码定位

当前Draft分支固定capture脚本SHA256 9a32287041664d425f92cd5b2086adbf0276d0485754d0b8969ea0198953242f、T6-B SHA256 1fa3c2ff006eebcc482e815ed67d08faabf2181f925675bc1f94fc18f64fa921；本地附件已计算验证与此前交付一致。T6-B setup调用固定pacs_mimo_download_v2.py（Git blob d5170c8a37089336035e982c2de9aa2c39a47dc5）preflight。源码明确 require(api('/api/version').get('version') == '0.40.19', 'server version changed')。按执行路径，此版本比较之前已完成capture四个保护文件指纹、CLI目标、T6-B/download guard哈希、外置存储/磁盘门槛、唯一11434监听/loopback、进程OLLAMA_MODELS匹配；后续禁云配置与日志、驻留状态、MLX端口、资源及模型manifest验证尚未完成。不是完整预检PASS。阻断早于创建capture evidence目录、mock服务、临时配置、启动DSH；无真实推理、无需卸载本轮模型或重新安装DSH。无本轮LOG_DIR。

## 初始下一步（探针执行前的状态；已由下文实测更新）

仅只读核实当前服务端/api/version（loopback、禁代理）、CLI版本及路径、监听PID/绑定/启动身份、两模型摘要及后端、驻留、禁云配置及最新日志布尔值、Swap/pressure。输出最少字段，不输出完整进程命令行/环境变量、凭据、原始配置或日志。实际服务端版本未知，先不改固定版本值、不接受任意新版、不降级、不重启、不重复执行capture。若确认为合法更新且其他检查通过，再依据实际版本重新验证manifest/API/禁云等契约，派生版本化预检和依赖链（保留历史脚本及其哈希），优先恢复零转发capture；避免将历史版本门禁误当DSH能力失败。运行时迁移属于独立工程校准，不改变128/512MiB及其他资源/权限红线。所有未完成事项保留，不重跑35B或基础模型题。当前无脚本、生产配置或设备变更。


## 2026-12-09 21:02+08:00：实际版本已确认，兼容性待验收

用户提供的只读终端证据：CLI 与 `/api/version` 均为 `0.40.21`；监听 PID 1540，绑定 `127.0.0.1:11434`；`ollama ps` 为空；MiMo `mimo-v2.6:9b-q4_K_M` ID 前缀 `cc58eacf0e3e`、Qwen 4B 前缀 `7f3251fa6878` 均与此前记录的身份前缀一致；最新云策略日志为 `Ollama cloud disabled: true`；Swap total/used/free 均为 0 MiB；memory_pressure free 83%，pages throttled 0。

这确认先前的 `server version changed` 是旧门禁固定要求 0.40.19 与实际 0.40.21 不一致所致，不是模型部署失败。官方 Ollama v0.40.21 发布日期 2026-12-04；官方说明列出 Qwen4-35B-A3B 支持、llama.cpp 更新至 b12973、show API licenses 文档更新。发布说明不能单独证明本项目 MiMo/MLX/DSH 全链路兼容。

### 21:02 快照时的待验证项（已由后续探针覆盖）

- 进程环境中的 `OLLAMA_MODELS` 是否仍指向外置 SSD 模型库；
- `~/.ollama/server.json` 的 `disable_ollama_cloud` 是否为 true（日志为 true，但配置文件本身尚未提供）；
- 两个模型 API 完整 digest 与本地 manifest/blob/layer 校验；
- MiMo `/api/show` capability 与 `llamacpp` runner 元数据；
- MLX 18861 端口、磁盘余量及新鲜资源预检。

### 当时的决策（探针执行前）

不降级、不重启、不下载、不推理、不修改资源红线。下一步执行只读兼容性探针：核对 0.40.21 API、完整模型摘要及本地 manifest、模型目录、禁云配置、runner/backend、端口、磁盘与资源。仅当所有检查通过，才更新下载预检脚本的精确版本允许列表和依赖 SHA256（保留旧版本记录），重跑自测与 dry-run，再进入 DSH 零转发捕获。未知版本仍 fail-closed。


## 兼容性探针实测 PASS（2026-12-09）

用户已在 Mac 实机执行该探针，终端完整返回 `COMPAT_021_PROBE=PASS; READ_ONLY=TRUE; INFERENCE=NOT_ATTEMPTED; DOWNLOAD=NOT_ATTEMPTED`。探针 SHA256 为 `300f4906ee873e1e377ef01282fe09170cea6bef665490428a289c47724c57bf`，且 `SCRIPT_SHA256=PASS`、四项依赖指纹通过。实测：CLI/API 均为 0.40.21；Ollama PID 1540、父 PID 1538，监听仅 127.0.0.1:11434，模型目录匹配；server.json 与最新日志均确认禁云；MiMo 完整 digest `cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86`，GGUF/Q4_K_M/llamacpp，capabilities 为 completion/vision/tools/thinking；Qwen 4B 完整 digest `7f3251fa6878a78a606bcb3c074283306e5ad2ea411a7774a9dd98a4bc7f2d13`；模型均未驻留，MLX 18861 空闲；DSH CLI 0.2.2-rc.3；Swap 0/0/0 MiB，pressure free 82%，throttled 0，内置可用 114.98 GiB、外置 922.49 GiB。

**结论边界：** 已验证 0.40.21 的部署身份、模型存储/Manifest、API 元数据与能力声明、禁云、资源及 DSH CLI 前置条件；没有执行真实 completion，因此尚未证明 llama.cpp 推理回归或 DSH 端到端兼容。


## 0.40.21 的模型回归顺序

官方 0.40.21 发布说明包含 llama.cpp 更新至 b12973。MiMo 9B 在本机 API 元数据中标注 runner=llamacpp，因此这项变更与 MiMo 执行后端相关；发布说明和只读元数据均不能证明真实推理兼容。下一步按顺序：

1. 将下载预检的 API 版本门禁改为显式 allowlist，仅接受已验证的 `0.40.19` 与本次只读预检通过的 `0.40.21`；未知版本继续 fail-closed。
2. 更新下载脚本 SHA256 → T6-B 的下载脚本 pin → DSH Capture 的 T6-B pin；不改其他保护文件、资源阈值或执行策略。
3. **已完成代码门禁更新：** 下载预检只允许 `0.40.19` 与 `0.40.21`；当前新指纹为 download `39e67b2a11bd994288bdb7be4147f11fe65ff8587fd639644ed329810ebf2160`、T6-B `83c69886b7720547003de9fd52133005cdfe9a8d8a6cf1477fc012960a398cf8`、Capture `576be47e7b4168331c1679a52a1285d22fea45e0e6fe418955f51b5b449d4458`。未知版本仍拒绝。
4. Mac 同步这三个新脚本后，运行下载预检 `--self-test`、T6-B `--self-test`、Capture `--self-test` 和完整 `--dry-run`；全部通过后才执行零转发 capture。
5. Capture 通过后，使用同一多因子监督器执行一次短文本 direct API smoke（串行、单模型、无工具、无图像、无并行），核对正确输出、完成状态、卸载确认、runner 消失、Swap/pressure/磁盘与观察窗口。
6. Direct API smoke 通过后，再进行 DSH 单轮真实推理。

不得重跑整套 T1-T6 回归，也不得改变 128/512 MiB Swap 门禁或 15% pressure 红线。当前尚未执行真实推理、DSH Capture 或模型卸载。

## 0.40.21 版本门禁更新（2026-12-09，Mac 验证待执行）

在上述只读兼容探针 PASS 后，已在 Draft PR 中将下载预检版本门禁改为精确 allowlist：`0.40.19` 与 `0.40.21`。未知版本（包括相邻的 `0.40.20`）及非字符串版本继续 fail-closed；新增 4 项版本策略自测（两个允许、两个拒绝），输出 API 版本改为实际检测值。未放宽模型身份、禁云、loopback、磁盘、Swap、pressure 或进程监督门禁。

依赖指纹链已更新并复核一致：

- download preflight SHA256：`39e67b2a11bd994288bdb7be4147f11fe65ff8587fd639644ed329810ebf2160`
- T6-B SHA256：`83c69886b7720547003de9fd52133005cdfe9a8d8a6cf1477fc012960a398cf8`（其中 DOWNLOAD_SHA 指向上项）
- DSH Capture SHA256：`576be47e7b4168331c1679a52a1285d22fea45e0e6fe418955f51b5b449d4458`（其中 GUARD_SHA 指向 T6-B）

更新后的只读指纹探针附件 `pacs_ollama_021_compat_probe_v2.py` SHA256：`9bdbc369ed9594d60b454873db52d43e5f18f17b9c30ff9923bfab2072b4c54a`。它只将原探针的三项脚本指纹更新为新链，不执行推理或写入生产配置。

**当前状态：** GitHub Draft PR 已提交并复核；尚未把三个新脚本同步到 Mac Downloads，尚未在 Mac 执行新版探针、四项自测或 dry-run。PR 当前 HEAD：`eb7ecff6039de94e3ab705241e1924e188a20869`。需 Mac 验证通过后才进入零转发 Capture。
