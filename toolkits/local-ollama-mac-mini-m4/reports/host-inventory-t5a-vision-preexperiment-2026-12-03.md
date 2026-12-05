# 宿主只读盘点及恢复模型主线：T5-A合成视觉预实验（2026-12-03）

用户再次明确不得因辅助进程管理耽误主线：国产本地多模态模型、Python百宝箱、DSH执行扩展、复用现有OpenClaw/微信反馈；Mac完整按需CI托管保留独立待办；质量与端到端效率优先，串行优先必要时并行，预实验降低正式工作成本。依据ARCHITECTURE与BACKLOG，进程管理只读盘点后转入模型视觉能力验收，不先开发完整进程管理器。

## 本机只读快照（用户于2026-12-03 23:22 UTC+8提供）

PhysMem 15G used（1997M wired、2846M compressor）、244M unused；另一时刻memory_pressure free指标69%、throttled0，Pages free 4353、inactive 427766、compressor pages182168（16KiB/page，约2.78GiB），无驻留模型；Swap total/used/free=1024/122.38/901.62MiB，与T4-B首/峰/末值一致。top Swapins8(0)、Swapouts7832(0)，累计计数不是新单轮增量；未观察到Swap used继续增长。不将69%解释为物理RAM空闲比例，top与memory_pressure并非原子快照；inactive不全等同可立即回收空间。15G used不能单独证明资源危机或应用泄漏。VM vsize 339T并非物理占用。

Top30中已列出进程RSS小计（非完整进程树、非独占物理内存、不可当退出收益）：

| 归类 | RSS MiB | 建议 |
|---|---:|---|
| Chrome | 1348.70 | 最大已列出普通应用组；如不承担当前对话/登录/任务且已保存内容，可建议正常关闭闲置标签；不自动操作 |
| DSH及明确父子关系的Electron/node | 942.03 | 保留，未来主线依赖 |
| 另一未确认归属的node | 146.27 | 归属未核，保护 |
| 网络代理及其核心 | 142.02 | 保护网络与外部控制链 |
| UURemote所列两进程 | 95.70 | 保护远程控制，完整服务映射未核 |
| Terminal | 80.16 | 当前执行链祖先，保护 |
| BaiduNetdisk | 49.17 | 任务/同步状态未核，暂保留 |

当前终端链zsh→login→Terminal→launchd；不是完整保护集合，不从top30缺失推断OpenClaw/微信或Ollama server不存在。保护系统、未知node、通信与远控；不结束任何进程，不修改配置，不执行purge。原始用户路径、PID明细等留本机。TOOLS-02 保留TODO，完成初步盘点，后续随实际资源需求再做服务映射、退出收益、PID复用与恢复测试；不会阻断视觉及工具主线。

## T5-A：单次小尺寸合成视觉预实验（未在Mac执行）

从固定T4-B脚本（SHA256 6f6949e618570965dee34c10ad61b203dec39cbf427515a6193d0b091d65add2）派生 [pacs_mimo_t5a.py](../scripts/mac/pacs_mimo_t5a.py)，SHA256 311193897b8136ab77489b221f5ed9d697f844ac23e7aeaf028e5a1eac797246。Ollama [模型库](https://ollama.com/library/mimo-v2.6)标注vision， [视觉API文档](https://docs.ollama.com/capabilities/vision)说明REST messages[].images使用base64；但本机固定digest的实际能力不能仅凭在线标签证明。预检固定模型后读取 /api/show 的 capabilities；没有vision、HTTP异常、超限或无法解析时阻断，不启动推理。此预检与真实视觉路径尚未实机验证。

标准库生成128×128 RGB PNG（白背景、左蓝右红），请求提示只要求识别左右颜色，不给正确颜色；单次 /api/chat，原2K/128、think=false、temperature0、seed42、keep_alive0及30%启动/15%运行、Swap delta严格<128MiB、绝对Swap统计、240秒期限与60秒观察不变。图片文件写入本轮evidence，保留实际输入。评分只接受去除外围空白后的 BLUE RED，无工具调用、无thinking。不是实际桌面截图，不采集隐私，不涉及TCC；单次固定图片正确亦不足以证明通用视觉能力。模型自动预处理可能扩大图像和token开销，不能预先保证低分辨率足以降低内存；任一失败停止，保留证据。后续再验证不同图像、合成UI/截图ROI、真实工具回传闭环、陌生任务及DSH集成，按实际结果选择优先顺序。

隔离Python compile PASS；PNG编码/尺寸/关键像素、正常答案及四项错误答案检查PASS；HTTP模拟监督器8/8 PASS。未测试真实Mac /api/show、真实图像编码器、所有异常路径；无新依赖/安装/模型下载或生产修改。确认词MIMO-T5A，证据mimo-t5a-*。原T4-B严格格式FAIL及语义正确记录不变；兼容解析实施、真实连续闭环、Thinking和Qwen9B同级对照仍待验收，不反复重跑已知格式问题。

```mermaid
flowchart LR
    A["宿主盘点：不退出应用"] --> B["本机固定模型vision声明"]
    B -->|未确认| C["阻断 / 保存证据"]
    B -->|确认| D["单张合成图 / 受控请求"]
    D --> E["内容 / 资源 / 清理验收"]
    E --> F["合成UI / ROI / 后续集成"]
    A -.-> G["TOOLS-02后续按需"]
```
