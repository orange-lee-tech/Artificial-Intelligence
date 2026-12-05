# Mac 本地工作站 — 目录初始化及 Ollama 禁云恢复（2026-12-01）

**证据来源：** 用户实际终端执行并提供输出；非 CI、非助手远程运行。本报告记录指定范围通过，不代表所有服务已经部署或主机完整验收。

## CI-00 目录初始化 PASS

初始化脚本返回21项 DIR_OK（含既有 AI-Workspace），LAYOUT=PASS。外置卷实际 df：954GiB 总量、25GiB已用、929GiB可用、3%使用，挂载 /Volumes/SSD。目录按既定拓扑创建，保留现有模型/Runtime，不进行分区。目录结构参见 [目标拓扑](../../../docs/deployments/pacs-local-workstation/ARCHITECTURE.md) 与 [初始化脚本](../scripts/mac/init-workstation-layout.sh)。尚无 VM、Runner、托管服务或磁盘配额；250GiB CI 为逻辑预算，不是预分配。不能把 DIR_OK 解释成 CI 服务验收。

## AI-01 禁云恢复 PASS（当次启动）

- 先前 2026-12-01 15:28:05.395+08:00 日志 cloud disabled:false，进程 NO_CLOUD=0。
- 用户执行排他创建单键 server.json 的脚本，返回 OLLAMA_LOCAL_ONLY_CONFIG=CREATED / RESTART_REQUIRED=True / MODEL_FILES_UNCHANGED=True；原配置先前不存在，不覆盖。模型文件未被脚本操作；没有独立逐文件哈希对照。
- 用户正常退出并重开应用，提供新日志：`time=2026-12-01T23:49:54.467+08:00 level=INFO source=routes.go:2486 msg="Ollama cloud disabled: true"`。
- CLI version 0.40.19（上次0.40.18，升级来源未确认）；新 listener PID 10411 仅127.0.0.1:11434；ollama ps 无驻留，ollama list 保留 qwen3.5:4b、短ID7f3251fa6878、4.0GB；不重复下载4B。
- 禁云配置持久化和本次重启日志证明该启动禁云启用；不是全系统网络隔离证明。未再次测量 API 版本、实际 server OLLAMA_MODELS 或最新内存/Swap、旧MLX listener/VM状况，需在下一次执行前核实。没有证据表明先前调用了云推理。

## 下一步

MiMo-V2.6-Distill-Qwen-9B 精确 Ollama tag `mimo-v2.6:9b-q4_K_M`，官方页面短ID cc58eacf0e3e、6.6GB，见 https://ollama.com/library/mimo-v2.6:9b-q4_K_M 。避免 latest/9b 自动变体（可能选择更大 MLX NVFP4）。本次模型尚未下载，未推理。

将下载前预检与真实负载 watchdog 验收分开：仅下载不加载模型，在确认当前实际外置路径、manifest、禁云、loopback、无驻留/MLX listener、空间及资源快照后可执行一次指定 pull；严格保留下载后 digest/格式/量化/存储证据。下载是 registry 网络行为，不授权云推理。现有保护门槛不放宽；独立快速 Swap 监控、卸载失败/超时回归仍是首次推理之前的硬门槛。此次不安装新平台、不运行 VM、不改生产 DSH，不启动35B或4B；CI/微信继续按 BACKLOG 跟踪。
