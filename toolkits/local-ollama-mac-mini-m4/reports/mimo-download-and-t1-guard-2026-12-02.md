# MiMo 9B 下载完成与首次推理监督器（2026-12-02）

## AI-03 实机下载 PASS

证据为用户在目标 Mac 终端提供的实际输出；未由助手直接操作主机。

- 下载脚本 SHA-256 PASS，Manifest self-test 9/9 PASS，dry-run PASS。
- qwen3.5:4b 保持完整摘要 7f3251fa6878a78a606bcb3c074283306e5ad2ea411a7774a9dd98a4bc7f2d13；v2-selected-blob，732个直接引用存在且大小匹配。
- mimo-v2.6:9b-q4_K_M：Ollama pull success（verifying sha256 digest, writing manifest），v2-direct，完整摘要 cc58eacf0e3e4a96556657fe6f29c80ca38401bf242eec83f4eee074dd02bc86，6550811033 bytes，5个直接引用存在且大小匹配。实际 API metadata：parent_model model-q4_K_M.gguf、format gguf、family qwen35、parameter_size 9.0B、quantization Q4_K_M、context_length 262144（模型标称值，不是本机运行预算）、embedding_length 4096、runner llamacpp。
- 下载前后 API 0.40.19 / PID 10411 / 禁云 PASS / 外置实际存储 PASS / 无驻留 / 18861未监听；Swap 0/0/0 MiB，pressure free 77%→71%，throttled 0。瞬时快照非连续峰值。
- 结论 MIMO_DOWNLOAD=PASS; INFERENCE=NOT_ATTEMPTED。未启动推理、未安装新框架或修改生产配置。4B MLX/NVFP4 与 MiMo llama.cpp/GGUF Q4_K_M 不属于严格同后端/同量化 A/B。Manifest SHA和引用大小检查不等于另行逐一全量权重SHA。

## AI-02/04 首次推理监督器

新增 [pacs_mimo_first_inference.py](../scripts/mac/pacs_mimo_first_inference.py)，SHA-256 9844204fc7098404c6d84b42013325c6ad489b69f8277839e855994c7d63e250。复用已校验下载脚本及原资源门禁；固定完整模型摘要、llamacpp、Ollama版本与独立预检。默认必须选择 --self-test / --dry-run / --run；用户明确输入 MIMO-T1 才进入真实测试。单个合成文本请求、2K context、128 output、think false、temperature 0、seed 42、keep_alive 0。要求精确输出 PACS-MIMO-TEXT-OK、正常 stop、实际 token 指标，记录首内容延迟（非严格TTFT）及解码速度。

```mermaid
flowchart TD
    A["只读预检 + 固定摘要"] --> B["独立快速Swap监控 0.25s目标"]
    A --> C["慢速资源及进程检查 1s目标"]
    B --> D["单次流式请求：独立子进程"]
    C --> D
    D --> E{"完成 / 超限 / 超时 / 异常"}
    E --> F["结束自有HTTP客户端"]
    F --> G["Ollama API请求卸载指定MiMo"]
    G --> H["检查无驻留及已观测新Runner退出"]
    H --> I["60s稳定性观察"]
    I --> J["功能、监控、清理分项判定"]
    B -.-> F
    C -.-> F
```

现有护栏不降低：Swap delta严格<128MiB，零分配合法，allocated free 384/256MiB，pressure 30/25%，throttled=0，内部盘20GiB、外置100GiB（下载预检110GiB），请求240s；监控采样缺失/过旧即失败。快速与慢速采样独立；清理期间继续监控，记录请求子进程退出、卸载确认、无驻留/已观测新Runner进程退出、60s观察。仅终止自身创建的HTTP客户端，不强杀Ollama服务器、不卸载其他模型。参考 [Ollama FAQ](https://docs.ollama.com/faq) keep_alive=0。服务端实际取消与卸载行为仍需真实Mac验证，断开HTTP并不是服务器停止的证明。

隔离 Linux 实测 py_compile PASS、模拟HTTP self-test 7/7 PASS（正常、Swap超限、请求超时、截断流、卸载失败、意外驻留其他模型、监控异常）。模拟通过不等于真实设备故障路径已验证。真实Mac --self-test/--dry-run/--run 待执行。仅记录采样RSS，非Metal/统一内存完整footprint；仅观察已发现的进程，不能证明未观测短暂进程或其他客户端的同模型请求不存在。没有全局独占锁、没有持续硬内存限制；用户需确认DSH/OpenClaw空闲、VM关闭。若清理失败停止后续负载并只读取证。不自动重试、不升级或更改生产配置，不启动4B/35B。微信既有OpenClaw、CI托管及工具箱待办不变。
