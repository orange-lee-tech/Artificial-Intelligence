# DSH-01 只读指纹核实与MiMo零转发capture（2026-12-05）

用户提供Mac只读输出，非助手远程操作。CLI /usr/local/bin/dsh 指向应用内 runtime/cli/bin/dsh，DSH 0.2.2-rc.3，version exit0；sandbox-exec和PyYAML存在；ollama ps为空。未重新运行模型。

| 文件 | bytes | SHA256 |
|---|---:|---|
| desktop cordis.patch.yml | 1297 | 93a74b8cf5bc1baa7e2b114f4f04677cd9bd6c2ef5c0a9f791b5593850e54926 |
| headless cordis.patch.yml | 217 | ef189a8c27db6d63930aa3046a3040482e952eafcb7487c644d508e8d461f027 |
| 历史provider patch | 758 | 64f308b344e8cb273695157592609d758581f8b628135648de8cc4057a1bb7a2 |
| 历史minimal patch | 603 | 18566c4a7618c3fcf4e69840bec8459ea1c674ac794a9a47cf7112d2bd856c6d |
| P1 v1 | 未报告 | 0f37c3acbbb15de8049906dac105f4072cc3d63636000aef2acb8b81e36b2d48 |
| P1 v2 | 未报告 | 6833bd4a44405435e337063fc6dea1659a75e8bb1c74ce77c030c08dc240f5e5 |
| P1 v3 | 未报告 | 3294115e2b3c2a346bea9779fffd928c3c53104ce037bb256fdf35edddec4410 |

v3指纹与历史记录一致，但助手可读取的附件是v1，未独立读取v3源码，不能称复用了v3精确实现。根据可读v1和历史修复记录编制独立capture-only入口：localhost端口Seatbelt语法、内置headless不使用from-default-profile。参考[DSH CLI官方源码文档](https://github.com/deepseek-ai/deepseek-harness/blob/master/apps/cli/reference/README.md)及[Seatbelt端口规则示例](https://github.com/openai/codex/blob/main/codex-rs/sandboxing/src/seatbelt.rs)；当前上游文档不能证明安装版本兼容，需实机探针。

脚本 [pacs_dsh_capture_mimo.py](../scripts/mac/pacs_dsh_capture_mimo.py)，SHA256 9a32287041664d425f92cd5b2086adbf0276d0485754d0b8969ea0198953242f。校验四个保护文件及CLI实际路径，固定已通过实机的T6-B脚本SHA256，复用其setup/fast/slow/identity及旧下载预检；不执行T6-B推理或历史P1。创建私有evidence目录、隔离HOME/DSH_HOME/XDG/tmp、空工作目录，临时provider指向随机loopback capture port，历史provider模型名替换为固定MiMo tag，maxTokens128；客户端contextWindow6400仅沿用已知诊断绕行，绝非模型真实上下文设定。复制固定minimal patch，禁用云、标题、遥测等辅助行，静态YAML核验27个禁用项；先实测允许capture/拒绝decoy与直连11434/拒绝读取生产.dsh。沙箱限制不等于完整IPC隔离证明，生产端到端安全未验收。

本地mock仅GET /v1/models及一次合规POST /v1/chat/completions，严格模型、stream、128输出预算、无工具/图片、用户任务及1800文本字节检查。合规POST也故意返回HTTP400 PACS_CAPTURE_ONLY_NO_INFERENCE，预期DSH退出1；无任何上游转发代码。记录脱敏wire摘要，不输出完整配置或凭据；原始stdout/stderr保留私有本地目录。快速/慢速资源监测复用128/512MiB、30/15%、throttled0等门禁，要求Ollama一直无驻留、无观察到的runner；不主动卸载他人模型、不重启、不修改生产。每个沙箱子任务90s上限，仅清理自身新建进程组；不能保证未观察到的重父化/脱组进程完整追踪。无推理故不增加60秒模型卸载观察。

隔离Linux实际Python compile PASS；wire 7/7、HTTP单次/重复拒绝PASS。未在Mac测试沙箱规则、配置dump、provider模型ID格式、27行禁用、真实DSH请求、资源监测集成或进程清理；不把这些称为已验证。若Mac出现失败保留证据，不自行改门禁或绕过。启动命令先SHA验证，--self-test、--run，确认DSH-MIMO-CAPTURE。成功标准：SANDBOX_PROBE/ISOLATED_CONFIG PASS、locked0/capture1、forwarded0、wire符合预算、protected_unchanged/ollama_idle/cleanup true、errors空。成功后再准备真实本地推理代理，必须明确实际2K/128预算、受控请求及卸载；本轮不做真实推理，不重试35B，不改变生产配置。模型对照、真实工具/视觉/负反馈、CI及微信待办保留。
