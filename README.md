[![HardwareHub · 昇腾 910C 双裸片架构与推理性能](assets/cover.svg)](https://oumaekumi.github.io/hardwarehub/)

# HardwareHub · AI 硬件图解

**[在线阅读](https://oumaekumi.github.io/hardwarehub/)　·　[下载离线报告](https://github.com/oumaekumi/hardwarehub/raw/refs/heads/main/downloads/Ascend-910C.html)　·　[高清架构图](assets/ascend-910c/architecture.png)　·　[矢量图](assets/ascend-910c/architecture.svg)**

一颗昇腾 910C 封装了两个计算裸片。按华为 [HCCL 的 A3 设备定义](https://www.hiascend.com/doc_center/source/zh/canncommercial/900/API/hcclug/hcclug_000066.html)，两个裸片分别对应两个 Device。估算单个 rank 的显存容量与搬运时间，应先看每侧的本地资源。

## 昇腾 910C 速查

| CloudMatrix384 配置 | 一个计算裸片 | 一颗物理 NPU |
| --- | ---: | ---: |
| 矩阵核 AIC / 向量核 AIV | 24 / 48 | 48 / 96 |
| HBM 容量 | 64 GB | 128 GB |
| 本地 HBM 峰值带宽 | 1.6 TB/s | 3.2 TB/s 合计 |
| 灵衢单向带宽 | 196 GB/s | 392 GB/s |
| RDMA 单向带宽 | 200 Gb/s | 400 Gb/s |

两个裸片通过 SIO 互联，单向 270 GB/s。整颗 3.2 TB/s 的 HBM 带宽需要两个裸片并发访问各自的本地数据。上表依据 [CloudMatrix384 论文 v2 图 3](https://arxiv.org/pdf/2506.12708v2#page=11) 整理。

## 按问题阅读

| 想了解什么 | 进入章节 |
| --- | --- |
| 为什么 FP16 峰值有 800 和 752 TFLOPS 两种说法？ | [算力与型号](https://oumaekumi.github.io/hardwarehub/#spec) |
| 怎样放置权重、选择并行方式？ | [完整架构图](https://oumaekumi.github.io/hardwarehub/#arch) |
| 一块数据如何到达 Cube 和 Vector？ | [四条数据通路](https://oumaekumi.github.io/hardwarehub/#flow) |
| 跨节点和同节点的时延差多少？ | [互联和实测](https://oumaekumi.github.io/hardwarehub/#network) |
| 增加输入行数，何时从访存受限转为计算受限？ | [交互式 Roofline 算例](https://oumaekumi.github.io/hardwarehub/#model) |
| 单请求输出速度和多请求吞吐如何换算？ | [DeepSeek-R1 案例](https://oumaekumi.github.io/hardwarehub/#inference) |
| 在 A3 上如何复核性能指标？ | [验证步骤](https://oumaekumi.github.io/hardwarehub/#check) · [资料来源](https://oumaekumi.github.io/hardwarehub/#refs) |

<details>
<summary>在 GitHub 查看完整逻辑架构图</summary>

![910C 双裸片封装、HBM、片内互联和计算核数据流](assets/ascend-910c/architecture.png)

</details>

图示按公开资料重绘，连线表示逻辑关系。性能数据来自注明测试环境的公开研究，算例仅提供理论下限。不同 A3 机型的算力、核数和显存可能不同。

## 离线阅读与维护

下载 [单文件 HTML](https://github.com/oumaekumi/hardwarehub/raw/refs/heads/main/downloads/Ascend-910C.html) 后直接在浏览器打开，架构图、数据通路和算例均可离线使用。访问外部文献需要联网。

站点由 GitHub Pages 从 `main` 分支根目录发布。页面入口为 `index.html`，样式和交互见 `assets/site.css` 与 `assets/site.js`，图源位于 `assets/ascend-910c/`。修改后用 Node.js 18 或更新版本重新生成离线版和封面，无需安装依赖。

```sh
node scripts/build.mjs
```
