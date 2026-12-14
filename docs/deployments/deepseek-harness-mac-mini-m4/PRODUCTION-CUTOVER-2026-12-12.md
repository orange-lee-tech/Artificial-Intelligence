# 生产切换集中审批清单｜Production cutover authorization

> **历史审批档案：R8 已完成可信原厂切换；勿重复执行旧切换门槛。服务恢复仍待独立验收。** [现行状态 / Current state](../../../CURRENT-STATE.md).
>
> Historical cutover authorization: R8 installed the trusted vendor build. Do not repeat old cutover gates; recovery remains unverified.

**R8 续验 · 2026-12-13**　[实测与用法](PRODUCTION-READINESS-2026-12-12.md)。生产 Desktop 新会话及按需只读 MCP 已通过。文件模式完成限定编辑。保留通用执行范围、输出失真与轻量计算错误记录。

**R8 follow-up**　[Results and usage](PRODUCTION-READINESS-2026-12-12.md). A live Desktop turn, on-demand read-only MCP and scoped editing passed. General scope, reply fidelity and calculation failures remain on record.

**第八轮切换时 / At cutover · 2026-12-13**　[生产实测](PRODUCTION-READINESS-2026-12-12.md)。微信 `/pacsnow` 已启用并由 owner 确认送达。原厂 rc.5 已安装，Headless 本地问答、Terminal 与文件回读有实证。范围控制失败，Desktop 新会话交互待验。

[Production results](PRODUCTION-READINESS-2026-12-12.md). The owner confirmed delivery. Vendor rc.5 is installed. Headless local answers, shell and file readback were observed. Scope discipline failed. Desktop chat remains unverified.

## 历史清单｜Historical checklist

**2026-12-12 · HOLD**　仅准备与演练。授权测试账户不包含生产替换。  
**2026-12-12 · HOLD**　Preparation and rehearsal only. Test account approval excludes production changes.

## 批准前的条件｜Prerequisites

- 按[第六轮路线](PRODUCTION-READINESS-2026-12-12.md)独立审批 DSH。核对受信任原厂来源、本地直连、私有回退材料与必要元数据。关键文件不可恢复或验签失败时停止。保留历史证据。QA7、完整 GUI、两次重启、系统重开与 T6 仅影响相应功能放行。

  Approve DSH separately. Verify vendor provenance, direct local access, private recovery materials and required metadata. Stop on signature failure or unrecoverable critical files. Preserve history. QA7, full UI, restarts, reopen and T6 gate only their respective features.
- 旧版与曾被改写的候选均隔离，禁止重新启动。离线准备另一份已验签的干净恢复来源。没有可信恢复来源时，只能保持 DSH 停用。  
  Keep the modified production bundle and affected candidate isolated. Prepare a separately verified clean recovery source offline. Keep DSH stopped when no trusted source is available.

## 一次审批的范围｜Single approval scope

1. **窗口与停机**　建议预留 30 分钟，属计划估计。先保存任务，暂停新的 DSH 请求。当场核对生产 UID、启动时间、可执行路径及父子关系，正常退出 `/Applications/DeepSeek Harness.app/Contents/MacOS/DeepSeek Harness`，检查其 Helper、Renderer、GPU、Utility 和 `dsh-desktop-host` 子进程退出。单独核对使用该包 `Contents/Resources/runtime/cli/bin/dsh` 或 `--profile headless` 的任务。若身份不明、仍有工作或拒绝退出，停止切换。禁止按名称批量终止。只影响 DSH 会话及依赖其响应的请求。  
   **Window and downtime**　Reserve an estimated 30 minutes. Save work and pause new DSH requests. Verify the production UID, start time, path and process tree. Quit the exact Desktop app normally and confirm exit of its helpers and host. Check each CLI and Headless job separately. Stop the change if identity is unclear, work remains or normal exit fails. No name-based bulk termination. Only DSH sessions and dependent requests should be affected.
2. **保全与隔离**　批准把原应用、`~/.dsh/profiles/{desktop,headless}`、`~/.dsh/AGENTS.md`、`.agent-presets`、第三方包与注册项、`dsh-go-unrestricted*`、`dsh-purge-community`、`dsh-go/plugins`、旧 Desktop 应用数据和恢复状态移入内置私有隔离区。检查依赖清单、Cordis 配置、登录项及重新打开路径，阻止旧副本被重新选择。保留哈希、属组、权限、ACL、扩展属性，逐项回读。原始资料不上传。  
   **Preservation and isolation**　Approve private on-device quarantine of the original bundle, listed profiles, instructions, presets, third-party packages and registrations, Desktop data and saved state. Review dependencies, Cordis configuration, login items and reopening paths. Verify hashes, group, mode, ACLs and extended attributes. Retain originals privately.
3. **安装与迁移**　只从已验证的只读映像将原厂应用复制至空的暂存位置。核对 DMG SHA-256、7,621 项内容清单、下列验签结果，安装到 Applications 后再验一次。新建官方 profile，只迁移审核后的本地 Provider、模型 ID、64K 上下文、必要界面设置和授权偏好。保留 Native Executor、PTC Runtime、Standard 所需的 Workflow。禁用团队和自动标题，Off 为默认，High 手选。按需切换工具。单次测试执行预设不继承。  
   **Installation and settings**　Stage the vendor app from the verified read-only image into an empty location. Check the image hash, 7,621-entry manifest and signatures before and after installing into Applications. Build fresh official profiles. Carry over only reviewed local provider, model, 64K context, display and authorization preferences. Retain Native Executor, PTC Runtime and Workflow for Standard. Disable team and automatic titles, default to Off, select High manually and enable extra tools on demand. Do not inherit test-only execution presets.

```sh
app='/Applications/DeepSeek Harness.app'
/usr/bin/codesign --verify --deep --strict -R='anchor apple generic and identifier "com.deepseek.dsh" and certificate leaf[subject.OU] = "NAN929V4UM"' "$app"
/usr/sbin/spctl --assess --type execute -vv "$app"
```

4. **权限与放行**　首先在生产账户核对实际 Headless profile、签名、插件和指令。验证本地问答、临时文件回读、Terminal 内核查询。以独立临时配置指向不可用回环地址，要求失败可见且无付费回退；再核对实际路由。Desktop 启用时单独核对应用数据、profile 与完整性。辅助功能、屏幕录制、自动化和文件访问仅在功能需要时由用户按系统提示批准。P9 独立推进。

   **Permissions and release**　Check actual production Headless profile, signature, plugins and instructions. Test local Q&A, temporary files and a Terminal query. Exercise failure in a separate local-only configuration and verify the active route. Validate Desktop data, profile and integrity separately before Desktop use. The user grants only required macOS prompts. P9 proceeds independently.
5. **回滚**　出现完整性变化、未知插件、非本地模型请求、权限失配或时限耗尽时，停止接入并正常退出新实例，保留失败现场。只恢复独立核验的原厂应用和干净配置。无法恢复则保持 DSH 停用并报告。原修改版、补丁备份及其整套配置永不作为可信回滚。不得停 Ollama、OpenClaw 或更改微信所有者校验、模型权重、Keychain、SIP、Gatekeeper、TCC 数据库。  
   **Rollback**　On drift, unknown plugins, nonlocal inference, permission mismatch or window expiry, stop intake, quit the new instance normally and preserve evidence. Restore only independently verified vendor software and clean settings, otherwise keep DSH offline and report. Exclude modified builds, patch backups and entire old profiles. Preserve Ollama, OpenClaw, WeChat owner checks, weights, Keychain and system protections.

本轮只演练临时目录中的隔离、拒绝旧副本、保持停用和可信配置恢复。没有演练真实安装、TCC 迁移、独立灾备或实际停机。  
The rehearsal covered quarantine, rejection of the old fixture, remaining stopped and restoring a verified configuration in a temporary directory. Real installation, TCC migration, independent disaster recovery and downtime remain untested.

## 第五轮修订｜Round 5 revision

遵循 [Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5)。生产在用户正常权限下优先使用原生 CLI，其次为受支持的 MCP，必要时操作 GUI。第四轮的外层测试沙箱、按命令过滤的代理、临时令牌和单次权限预设均不迁入生产。保留 macOS 原生权限、远程身份校验和高影响动作的单独批准要求。只有已授权的本地任务可使用对应宿主能力。  
Follow [Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5). On the production host, prefer native CLI, then supported MCP, then GUI as needed. Keep the outer test sandbox, per-command proxy, temporary tokens and one-off test presets out of production. Preserve macOS controls, remote identity checks and explicit authorization for high-impact operations. Match host capabilities to authorized local tasks.

- **普通任务**　MiMo 9B、64K、[V2b](MIMO-AGENTS-V2b.zh-CN.md)、Off，关闭自动标题和团队模式。保留精简工具与按需完整工具、High。GUI 分开验证 Standard 和已启用官方 Computer Use 的 PTC 会话。只给已核对身份的 helper 批准所需权限，分别记录启动实例、权限状态、目标应用授权、操作与独立回读。  
  **Routine work**　Keep MiMo 9B, 64K, [V2b](MIMO-AGENTS-V2b.zh-CN.md) and Off. Disable model titles and teams. Retain slim tools and on-demand full tools and High. Test Standard separately from PTC with the vendor Computer Use bundle. Verify the running helper before grants. Record actual permissions, target app consent, actions and independent readback.
- **生产复测**　获批切换后在真实生产账户中用无敏感内容的临时文件完成读写回读、Terminal 内核查询，图形操作按需另验。记录工具参数、退出状态和最终结果。分开测量模型未驻留、已驻留无缓存、缓存命中，记录首片、总耗时与内存压力。只使用本地路由，不可自动付费回退。  
  **Production retest**　After authorized cutover, use the real production account for a non-sensitive temporary file round trip, a Terminal kernel query and, separately when needed, a reversible GUI operation. Capture arguments, exit status and final state. Separate unloaded, resident uncached and cached runs, recording first event, elapsed time and memory pressure. Require local inference without automatic paid fallback.
- **后续 P9**　保持 OpenClaw 与微信所有者校验。用无敏感内容的所有者请求核对入口、会话、模型、结果和回复关联。验证不具备所有者身份的测试输入无法触发宿主操作。不要从外部文本直接拼接命令。重开和持久性另验。  
  **Later P9**　Preserve OpenClaw and WeChat owner checks. Correlate one non-sensitive owner request through ingress, session, model, result and reply. Confirm that non-owner test input cannot trigger host operations. Never construct host commands directly from external text. Verify reopen and persistence separately.
