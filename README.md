[![HardwareHub · AI 硬件与软件栈](assets/cover.svg)](https://oumaekumi.github.io/hardwarehub/)

# HardwareHub

[打开资料库](https://oumaekumi.github.io/hardwarehub/)　·　[硬件目录](https://oumaekumi.github.io/hardwarehub/hardware/)　·　[软件栈目录](https://oumaekumi.github.io/hardwarehub/software/)　·　[新增专题指南](CONTRIBUTING.md)

从芯片架构到算子开发，按处理器种类和软件平台组织中文技术图解。硬件与软件栈可以相互关联，每篇专题有独立地址。

<!-- catalog:start -->
| 方向 | 分类 | 专题 |
| --- | --- | --- |
| [硬件](https://oumaekumi.github.io/hardwarehub/hardware/) | [NPU](https://oumaekumi.github.io/hardwarehub/hardware/npu/) | [昇腾 910C](https://oumaekumi.github.io/hardwarehub/hardware/npu/ascend-910c/) |
| [硬件](https://oumaekumi.github.io/hardwarehub/hardware/) | [GPU](https://oumaekumi.github.io/hardwarehub/hardware/gpu/) | 待收录 |
| [硬件](https://oumaekumi.github.io/hardwarehub/hardware/) | [整机](https://oumaekumi.github.io/hardwarehub/hardware/systems/) | [Atlas A3](https://oumaekumi.github.io/hardwarehub/hardware/systems/atlas-a3/) |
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

## 本地维护

使用 Node.js 18 或更新版本，无需安装依赖。注册分类、创建专题、发布与测试的操作见 [CONTRIBUTING.md](CONTRIBUTING.md)。

```sh
node scripts/build.mjs
node --test
```

GitHub Pages 从 `main` 分支根目录发布。请同时提交专题源文件和构建结果。
