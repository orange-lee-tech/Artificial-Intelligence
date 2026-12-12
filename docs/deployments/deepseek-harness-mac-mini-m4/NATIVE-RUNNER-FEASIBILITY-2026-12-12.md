# Mac mini 原生 Runner 可行性｜Native runner feasibility

**2026-12-12 · 仅设计，未部署**　依据 [Issue #5](https://github.com/orange-lee-tech/Artificial-Intelligence/issues/5)。本机报告 macOS 26.2、arm64。[GitHub 支持矩阵](https://docs.github.com/en/actions/reference/runners/self-hosted-runners)列有 macOS 及 ARM64。[官方发行列表](https://github.com/actions/runner/releases)可见 osx-arm64 制品。具备试点条件，未验证安装、注册、联网和实际作业。DSH 验收独立推进。  
**2026-12-12 · Design only**　The host reports macOS 26.2 on arm64. The [supported platforms](https://docs.github.com/en/actions/reference/runners/self-hosted-runners) and [official releases](https://github.com/actions/runner/releases) support a native pilot. Installation, registration, connectivity and real jobs remain untested. DSH acceptance is independent.

## 设计边界｜Boundaries

1. 仅绑定独立私有 CI 仓库。使用专用非管理员服务身份，禁止复用生产或 GUI 测试身份，不授予管理员权限、整盘访问或 GUI 权限。限制仓库写入者并保护工作流修改。遵循 [GitHub 安全指引](https://docs.github.com/en/actions/reference/security/secure-use)，公开仓库不接入本机 Runner。  
   Bind the runner to a single private CI repository. Use a dedicated standard service identity without admin, Full Disk Access or GUI privileges. Keep production and GUI test identities separate. Restrict writers and protect workflow edits. Follow [GitHub security guidance](https://docs.github.com/en/actions/reference/security/secure-use). Keep this public repository disconnected.
2. 初期只在本机人工启动。只接受可信维护者在受保护默认分支上手动触发的已审核工作流，不开放任意 ref、命令、URL、PR 或外部事件输入。Runner 标签仅用于调度。固定经过审核的公开源码提交与第三方 Action 的完整 SHA。令牌仅授予必要的 `contents: read`，不持久化检出凭据。工作流与所有可被调度的分支都需受控；无法限制写入者和调度来源时不注册。  
   Start manually on the Mac. Allow reviewed manual workflows on the protected default branch from trusted maintainers only. Exclude arbitrary refs, commands, URLs, pull requests and external triggers. Labels only route jobs. Pin reviewed public source and actions by full commit SHA. Grant only required read access to contents and disable checkout credential persistence. Control every schedulable ref. Decline registration if writers and dispatch sources cannot be constrained.
3. 内置 FileVault 保存 Runner 二进制、注册材料、临时脚本、诊断、原始日志和可信执行副本。外置 SSD 仅存非敏感工作目录、可重建缓存和脱敏结果。现有 noowners 卷不能提供账户隔离。运行前核对物理卷和内容，避免从可被其他账户修改的 SSD 直接执行脚本、依赖或缓存。遇到卷异常停止，不回退到伪挂载点。  
   Keep runner binaries, registration material, temporary scripts, diagnostics, raw logs and verified execution copies on internal FileVault storage. Use the external SSD for non-sensitive working files, rebuildable caches and redacted results. The noowners volume lacks account isolation. Verify the mount and content. Avoid executing mutable external code or caches directly. Fail closed on mount mismatch.
4. 原生 CLI 优先，不部署虚拟机、容器服务或第二套模型。先跑固定本地样例，再按需只读核对现有 Ollama 模型。每次只允许一个推理作业，工作流并发组配合主机独占锁，生产繁忙或内存压力异常则跳过。单独记录模型驻留、缓存 token、首片与总时长。不将 CI 计作 GUI/TCC 验收。  
   Use native CLI tools without VMs, container services or duplicate models. Begin with fixed local fixtures, then inspect the existing Ollama model if needed. Serialize inference with a workflow concurrency group and host lock. Skip when production is busy or memory is under pressure. Record model residency, cached tokens, first event and total duration separately. CI cannot certify foreground GUI or TCC.
5. 批准后验证出站 HTTPS、官方包校验值、更新策略、日志脱敏及停用演练。仅输出固定字段的状态摘要，禁传原始会话、提示词、模型、凭据和诊断包。失败时暂停调度、结束试点进程、注销 Runner 并撤销专用授权。保留证据，账户和数据删除单独批准。  
   After approval, verify outbound HTTPS, release checksums, updates, log redaction and deactivation. Emit allowlisted status fields only. Keep raw sessions, prompts, weights, credentials and diagnostics local. On failure, pause dispatch, stop the pilot, deregister the runner and revoke dedicated access. Retain evidence. Account and data removal require separate approval.

## 后续一次审批｜Future approval

单独申请私有仓库、独立非管理员身份、官方 ARM64 下载与校验、仓库级注册、受控网络与存储范围、一次人工测试和撤销演练。持久服务另行决定。本次未申请执行或产生费用。  
Seek separate approval for the private repository, service identity, verified ARM64 download, repository registration, storage and network scope, one manual job and a rollback drill. Decide on persistence separately. No execution or charges are requested here.
