# DeepSeek Harness Adapter Profile

> [当前状态 / Current state](../../../CURRENT-STATE.md)：R14 Headless 远端 GitHub MCP 限定通过；Desktop 未配置远端服务。本机无需重复安装 Skills 或 PACS Light。 / Scoped Headless remote MCP verified; Desktop remote MCP unconfigured. No reinstall on the existing host.

状态：DOCUMENTED｜当前安装实测：[PARTIAL，整体验收 FAIL](test-results.md)

Local integration is partial. Conformance failed.
项目优先级：第一批

[日常模式选择 / Daily preset guide](DAILY-USE.md)

## 官方机制
DeepSeek Harness 是 DeepSeek AI 开源的 Agent Harness，采用 everything-is-a-plugin 架构。公开文档提供 Skill Provider/Registry/Loader、Subagent、Workflow、工具、MCP 和人类审批等能力。项目 README 当前标记为 Developer Preview，明确提示可能出现兼容性破坏变更。

Skill 文件系统 Provider 支持目录形式 <name>/SKILL.md 或平铺 <name>.md。项目级默认扫描 .dsh/skills 与 .agents/skills；用户级扫描 Harness/Agents 用户目录。YAML frontmatter 必须包含 name 和 description；技能主体按需加载。

## PACS 映射
- C01–C12：通过 Skill Provider 导入为独立 Skill。
- W01–W05：保持 PACS Workflow 文件作为规范；复杂并行编排可由 workflow 工具脚本与 subagent 执行。
- C05/C06：映射 Harness 工具注册、运行循环、任务日志和后台任务。
- C09：映射 approval / permission policy，必须 fail-closed。
- C08：结合 Session 持久化和仓库状态文件。

## 导入方式
1. 将 PACS 导出到项目根目录下的 .dsh/skills/<skill-name>/SKILL.md。
2. 或复制到当前 Harness 用户 Skills 目录。
3. 确认 Skill Provider 和 model-facing skill loader 已在所用 profile 中启用。
4. 对多 Agent Workflow，另行配置对应插件和工具；单纯复制 Markdown 不会自动启用所有 Harness 插件。
5. 运行一致性测试，并记录 Harness 版本、profile、插件配置。

## 已知限制
- 当前为 Developer Preview，升级可能造成兼容性破坏。
- Skill 文件存在不等于 profile 已挂载 Skill Provider/Loader。
- Workflow、Subagent、Approval 等能力依赖对应插件和配置。
- rc.5 已验证 Desktop 的单一 MCP 计数和有指导的视觉文档纠错。详见 [R12 实测](test-results.md)。 / Desktop count and guided visual correction were tested on rc.5.

## PACS Light（rc.5）｜Optional local preset

将 [预设清单](pacs-light/package.json) 和 [声明模板](pacs-light/cordis.patch.yml.in) 放在同一受信任的本地目录中。将模板中的 `@FILTER@` 替换为已审查的 [过滤器](route_filter.py) 在本机的绝对路径，文件名改为 `cordis.patch.yml`。通过插件页添加本地目录并启用，在项目新会话中选择 PACS Light。使用本地脚本前核对 OpenClaw 路径。现有部署不需要重复安装。

Keep the manifest and template in one trusted local directory. Substitute the absolute path to the reviewed filter and save as `cordis.patch.yml`. Check the OpenClaw path. Install through the official Plugins page and select PACS Light per new session. Skip installation on the existing host.

[GitHub 只读候选](github-read.candidate.yml) 单独放置，需要独立的最小范围凭据。未认证前不加载，不将其设为日常依赖。 / The GitHub read-only candidate requires a separate scoped credential. Leave it detached until authorized.

本机 Headless 默认停用 credentials。仅在单次受控读取中通过启动补丁启用原厂本地凭据组件。保留模板引用，禁止把令牌写入补丁或复用 gh 登录。此配置不随 Light 加载。

This Headless profile disables credentials by default. Enable the local provider only for a scoped invocation. Keep the template reference. Never embed a token in a patch or copy the gh login. Light stays independent.

R14 已验证 Headless 单次认证读取。使用独立只读引用和服务器公布的固定提交资源模板，见[取证方法](DAILY-USE.md)。Desktop 尚未装配远程服务。

R14 verified a scoped Headless read using an independent credential and the commit-specific resource template. Desktop has no remote GitHub MCP configuration.

## 官方来源
- https://github.com/deepseek-ai/deepseek-harness
- https://github.com/deepseek-ai/deepseek-harness/tree/master/packages/skill
- https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/subsystems/workflow.md
- https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/interaction/user-approval/README.md
