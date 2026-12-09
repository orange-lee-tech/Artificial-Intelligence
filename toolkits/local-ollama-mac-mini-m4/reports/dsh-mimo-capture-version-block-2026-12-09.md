# DSH-01-A版本门禁阻断（2026-12-09）

用户21:02 UTC+8提供Mac终端：CAPTURE_SELF_TEST=PASS (wire 7/7, HTTP single/repeat PASS)，确认DSH-MIMO-CAPTURE后 BLOCKED: server version changed。未展示实际新版API版本、PID及启动时间，不能认定自动更新、服务替换或其他原因。助手未直接操作Mac。

## 源码定位

当前Draft分支固定capture脚本SHA256 9a32287041664d425f92cd5b2086adbf0276d0485754d0b8969ea0198953242f、T6-B SHA256 1fa3c2ff006eebcc482e815ed67d08faabf2181f925675bc1f94fc18f64fa921；本地附件已计算验证与此前交付一致。T6-B setup调用固定pacs_mimo_download_v2.py（Git blob d5170c8a37089336035e982c2de9aa2c39a47dc5）preflight。源码明确 require(api('/api/version').get('version') == '0.40.19', 'server version changed')。按执行路径，此版本比较之前已完成capture四个保护文件指纹、CLI目标、T6-B/download guard哈希、外置存储/磁盘门槛、唯一11434监听/loopback、进程OLLAMA_MODELS匹配；后续禁云配置与日志、驻留状态、MLX端口、资源及模型manifest验证尚未完成。不是完整预检PASS。阻断早于创建capture evidence目录、mock服务、临时配置、启动DSH；无真实推理、无需卸载本轮模型或重新安装DSH。无本轮LOG_DIR。

## 下一步

仅只读核实当前服务端/api/version（loopback、禁代理）、CLI版本及路径、监听PID/绑定/启动身份、两模型摘要及后端、驻留、禁云配置及最新日志布尔值、Swap/pressure。输出最少字段，不输出完整进程命令行/环境变量、凭据、原始配置或日志。实际服务端版本未知，先不改固定版本值、不接受任意新版、不降级、不重启、不重复执行capture。若确认为合法更新且其他检查通过，再依据实际版本重新验证manifest/API/禁云等契约，派生版本化预检和依赖链（保留历史脚本及其哈希），优先恢复零转发capture；避免将历史版本门禁误当DSH能力失败。运行时迁移属于独立工程校准，不改变128/512MiB及其他资源/权限红线。所有未完成事项保留，不重跑35B或基础模型题。当前无脚本、生产配置或设备变更。
