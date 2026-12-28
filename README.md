[![HardwareHub · AI 硬件与软件栈](assets/cover.svg)](https://oumaekumi.github.io/hardwarehub/)

# HardwareHub

[打开资料库](https://oumaekumi.github.io/hardwarehub/)　·　[硬件目录](https://oumaekumi.github.io/hardwarehub/hardware/)　·　[软件栈目录](https://oumaekumi.github.io/hardwarehub/software/)　·　[新增专题指南](CONTRIBUTING.md)

从芯片架构到算子开发，按处理器种类和软件平台组织中文技术图解。硬件与软件栈可以相互关联，每篇专题有独立地址。

<!-- catalog:start -->
| 方向 | 分类 | 专题 |
| --- | --- | --- |
| [硬件](https://oumaekumi.github.io/hardwarehub/hardware/) | [NPU](https://oumaekumi.github.io/hardwarehub/hardware/npu/) | [昇腾 950DT](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-950dt/) · [昇腾 950PR](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-950pr/) · [昇腾 910C](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-910c/) |
| [硬件](https://oumaekumi.github.io/hardwarehub/hardware/) | [GPU](https://oumaekumi.github.io/hardwarehub/hardware/gpu/) | [NVIDIA B200](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-b200/) · [NVIDIA B300](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-b300/) · [NVIDIA H20](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-h20/) · [NVIDIA H200](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-h200/) |
| [硬件](https://oumaekumi.github.io/hardwarehub/hardware/) | [整机](https://oumaekumi.github.io/hardwarehub/hardware/systems/) | [Atlas A3](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a3/) · [Atlas A5](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a5/) · [Atlas 650E](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-650e/) · [Atlas 800I A3](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-800i-a3/) · [Atlas 800T A3](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-800t-a3/) · [Atlas 850](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-850/) · [Atlas 850E](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-850e/) · [Atlas 900 A3 SuperPoD](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-900-a3-superpod/) · [Atlas 950 SuperPoD](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-950-superpod/) · [PowerEdge XE9680](https://oumaekumi.github.io/hardwarehub/hardware/systems/dell-xe9680-h20/) · [DGX B200](https://oumaekumi.github.io/hardwarehub/hardware/systems/dgx-b200/) · [DGX B300](https://oumaekumi.github.io/hardwarehub/hardware/systems/dgx-b300/) · [DGX H200](https://oumaekumi.github.io/hardwarehub/hardware/systems/dgx-h200/) |
| [软件栈](https://oumaekumi.github.io/hardwarehub/software/) | [CANN](https://oumaekumi.github.io/hardwarehub/software/cann/) | 待收录 |
| [软件栈](https://oumaekumi.github.io/hardwarehub/software/) | [CUDA](https://oumaekumi.github.io/hardwarehub/software/cuda/) | 待收录 |
<!-- catalog:end -->

## 昇腾 910C

[在线阅读](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-910c/)　·　[数据通路](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-910c/#flow)　·　[性能估算](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-910c/#model)　·　[离线版](https://oumaekumi.github.io/hardwarehub/downloads/Ascend-910C.html)

[高清 PNG](assets/ascend-910c/architecture.png)　·　[矢量 SVG](assets/ascend-910c/architecture.svg)

<details>
<summary>展开 910C 完整架构图与规格</summary>

![昇腾 910C 架构全图](assets/ascend-910c/architecture.png)

| CloudMatrix384 配置 | 一个计算裸片 | 一颗物理 NPU |
| --- | ---: | ---: |
| AIC / AIV | 24 / 48 | 48 / 96 |
| HBM 容量 | 64 GB | 128 GB |
| 本地 HBM 峰值带宽 | 1.6 TB/s | 3.2 TB/s 合计 |
| 灵衢单向带宽 | 196 GB/s | 392 GB/s |
| RDMA 单向带宽 | 200 Gb/s | 400 Gb/s |

两颗计算裸片走 SIO 通路，单向带宽 270 GB/s。规格取自 [CloudMatrix384 论文 v2 图 3](https://arxiv.org/pdf/2506.12708v2#page=11)，各型号以实机为准。

</details>

## Atlas A3 整机与互联

[整机配置](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a3/)　·　[算力档位](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a3/#spec)　·　[卡间通信](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a3/#fabric)　·　[集合通信](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a3/#collectives)　·　[离线版](https://oumaekumi.github.io/hardwarehub/downloads/Atlas-A3.html)

| 机型与产品规格 | 物理 NPU | 满配 FP16 峰值 | 每颗 NPU 折算 |
| --- | ---: | ---: | ---: |
| [Atlas 900 A3](https://e.huawei.com/cn/products/computing/ascend/atlas-900-a3-superpod) | 384 | 307.2 / 288.7 PFLOPS | 800 / 约 752 TFLOPS |
| [Atlas 800T A3](https://e.huawei.com/cn/products/computing/ascend/atlas-800t-a3) | 8 | 6.0 PFLOPS | 约 750 TFLOPS |
| [Atlas 800I A3](https://e.huawei.com/cn/products/computing/ascend/atlas-800i-a3) | 8 | 4.48 PFLOPS | 560 TFLOPS |

训练机名称中的 800T 是机型标识。[Ascend GHA Runners 设备清单](https://github.com/ascend-gha-runners/docs/blob/main/docs/user-manual-gha-zh.md)标注了 800T A3 的 752T 配置，按 8 颗合计为 6.016 PFLOPS。产品页仅列一位小数。三档算力用于比较公开配置，完整芯片料号以华为产品资料为准。

## NVIDIA 数据中心 GPU

[单卡对照表与 CSV 导出](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-h20/#compare)　·　[Roofline 估算](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-h20/#roofline)　·　[规格来源](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-h20/#refs)

| 型号 | 架构 | 显存 | 带宽 (TB/s) | 稠密 BF16 / FP16 (TFLOPS) | 双向 NVLink (GB/s) |
| --- | --- | ---: | ---: | ---: | ---: |
| [H20](hardware/gpu/nvidia-h20/) | Hopper | 96 GB HBM3 | 4.0 | 148 | 900 |
| [H200 SXM](hardware/gpu/nvidia-h200/) | Hopper | 141 GB HBM3e | 4.8 | 989.5 | 900 |
| [B200 SXM](hardware/gpu/nvidia-b200/) | Blackwell | 180 GB HBM3e | 8.0 | 2250 | 1800 |
| [B300 SXM](hardware/gpu/nvidia-b300/) | Blackwell Ultra | 288 GB HBM3e | 8.0 | 2250 | 1800 |

带宽与算力均为单卡理论峰值。H20 的算力与带宽参考[公开报道](https://www.tomshardware.com/news/nvidias-latest-regulation-compliant-gpu-for-china-has-been-delayed-to-early-next-year)。B 系列显存采用 [NVIDIA HGX 参考架构表 1](https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components) 的上限。[Blackwell Ultra 规格表第 5 页](https://dam-cdn.nvd.orangelogic.com/AssetLink/1k0p832eq8r5ca0u5383ie5o4tp3bst1.pdf#page=5) 另列 HGX B300 单卡 270 GB、7.7 TB/s。

## 芯片与对应整机

[Atlas A3 系列总览](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a3/) · [Atlas A5 系列总览](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a5/)

| 芯片 | 服务器与超节点 | 查询重点 |
| --- | --- | --- |
| [H20](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-h20/) | [PowerEdge XE9680](https://oumaekumi.github.io/hardwarehub/hardware/systems/dell-xe9680-h20/) | Dell HGX H20 96 GB 选件 |
| [H200](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-h200/) | [DGX H200](https://oumaekumi.github.io/hardwarehub/hardware/systems/dgx-h200/) | H200 SXM 八卡互联 |
| [B200](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-b200/) | [DGX B200](https://oumaekumi.github.io/hardwarehub/hardware/systems/dgx-b200/) | NVLink 5 与 ConnectX-7 |
| [B300](https://oumaekumi.github.io/hardwarehub/hardware/gpu/nvidia-b300/) | [DGX B300](https://oumaekumi.github.io/hardwarehub/hardware/systems/dgx-b300/) | FP4 稠密峰值与 ConnectX-8 |
| [昇腾 910C](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-910c/) | [Atlas 800T A3](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-800t-a3/)、[Atlas 800I A3](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-800i-a3/)、[Atlas 900 A3 SuperPoD](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-900-a3-superpod/) | 训练、推理与 384 卡超节点 |
| [昇腾 950PR](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-950pr/) | [Atlas 850](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-850/) | 预填充与推荐 |
| [昇腾 950DT](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-950dt/) | [Atlas 850E](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-850e/) · [Atlas 650E](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-650e/) · [Atlas 950 SuperPoD](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-950-superpod/) | 解码、训练与多柜互联 |

[昇腾 950 NPU 架构白皮书表 3-1](https://public-download.obs.cn-east-2.myhuaweicloud.com/ascend/%E6%98%87%E8%85%BE950%20NPU%E6%9E%B6%E6%9E%84%E7%99%BD%E7%9A%AE%E4%B9%A6.pdf#page=13)给出芯片可选规格。整机采用对应型号的装机数据，未核实的容量或互联速率留空。

## 本地维护

使用 Node.js 18 或更新版本，无需安装依赖。注册分类、创建专题、发布与测试的操作见 [CONTRIBUTING.md](CONTRIBUTING.md)。

```sh
node scripts/build.mjs
node --test
```

GitHub Pages 从 `main` 分支根目录发布。请同时提交专题源文件和构建结果。
