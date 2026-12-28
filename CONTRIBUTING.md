# 维护 HardwareHub

硬件按处理器类型分类，软件栈按开发平台分类。一个专题只维护一份正文，跨分类的相关内容用链接关联。构建和测试只需要 Node.js 18 或更新版本。

## 新增一个型号或一篇软件专题

在仓库根目录运行下列命令之一。把示例路径的最后一段换成稳定的英文标识，使用小写字母、数字和短横线。

```sh
node scripts/new.mjs hardware/gpu/example-gpu "型号与架构"
node scripts/new.mjs software/cann/example-op "算子开发"
node scripts/new.mjs software/cuda/example-kernel "内核优化"
```

脚本检查所属分类并拒绝覆盖已有目录。每个目录独立维护以下文件。

| 文件 | 用途 |
| --- | --- |
| `module.json` | 标题、摘要、更新日期、搜索关键词与发布状态 |
| `article.html` | 正文片段。普通专题从 `<section>` 和 `<h2>` 写起，页面标题、摘要、面包屑和导航自动生成 |
| `style.css`、`script.js` | 可选。只在本专题加载，适合专用图表、计算器等交互 |
| `images/` | 可选。正文内用 `<img src="images/figure.svg" alt="图意说明">` 引用图片 |

新草稿的 `published` 默认为 `false`，不生成专题页，也不参与站内搜索或统计。**公开仓库中提交的草稿源码仍公开可读**。未准备公开的材料请保留在本地。

填写正文和非空 `summary`，核实 `date`（YYYY-MM-DD），填写 `tags` 中的别称、技术术语及型号。标清测试环境、单位与数据出处，区分理论值、实测值与推算结果。准备好后将 `published` 改成 `true`。

还可以设置以下选项，参考 [昇腾 910C 的配置](hardware/npu/ascend-910c/module.json)。

- `vendor` 和 `subtitle` 用于卡片展示与搜索。`cover` 为相对仓库根目录的封面文件路径。
- 没有封面时，可在正文中用 `<dl data-preview>` 标记一组简短的文字规格。目录卡片会复用这组内容，示例见 [NVIDIA H20](hardware/gpu/nvidia-h20/article.html)。
- `shortcuts` 形如 `[["架构图", "arch"], ["参考资料", "refs"]]`，对应正文里的 `id="arch"` 和 `id="refs"`。卡片显示前三个入口。
- `offline` 填写唯一文件名，如 `Example-GPU.html`。离线版内嵌样式、脚本及正文图片，交互所用数据也应随文件提供。外部参考资料链接仍需联网。
- 需要完全自定义版式时，在正文中提供 `<main>`，用 `{{breadcrumb}}` 插入分类路径，用 `{{root}}` 指向站点根目录。`legacyRoot` 专供 910C 兼容旧首页锚点，其他专题请留空。

## 增加 CPU 等新分类

往 [catalog.json](catalog.json) 中目标分组的 `categories` 数组添加一项。已有分类增加文章时无需改这个文件。

```json
{
  "id": "cpu",
  "name": "CPU",
  "subtitle": "中央处理器",
  "icon": "chip",
  "summary": "按微架构整理指令集、缓存与内存访问。"
}
```

重新构建即可生成 `hardware/cpu/`。图标可选 `chip`、`gpu`、`layers`、`code`。`related` 使用分类路径数组，如 `["software/cann"]`，支持多对多关联。需要双向展示时在两边分别登记。`links` 接收 `[名称, HTTPS 地址]` 组成的数组，展示在官方资料区。

## 共享整机视图

910C 和 Atlas A3 在各自的 `module.json` 内设置 `"viewSource": "hardware/systems/atlas-a3"`，在 `article.html` 中用 `{{sharedViews}}` 标出插入位置。构建器会从该已发布专题读取 `views.html`、`views.css` 和 `views.js`，同步写入两个入口及各自的离线版。整机参数、交换路径、通信算例与来源集中在这个目录。芯片参数表如需引用相同数值，请同时核对搜索、CSV 和参数行跳转。

NVIDIA H20、H200、B200 和 B300 共用 [H20 目录下的规格表](hardware/gpu/nvidia-h20/views.html)。性能估算和 CSV 导出直接读取该表。更新数值时请一并核对各型号的单卡摘要、算例和 README。

普通专题无需设置 `viewSource`。新增共享视图时，在各入口中登记相同的章节 ID，保持已有深链接有效，并用 `node --test` 检查各入口。

## 增加芯片与整机资料

保留常规专题的 `article.html` 写法。需要复用整机结构图、机型对比或分档算力表时，也可以参考 `hardware/systems/dgx-h200/module.json` 与 `hardware/npu/ascend-950dt/module.json`，在元数据中增加 `profile`。构建器会按 `profile.kind` 渲染 `system` 或 `chip`，这些专题不需要单独维护 HTML。

- 整机使用 `chip` 关联处理器，`count` 是物理设备数。每颗内存用 GB，每颗本地带宽用 TB/s，每颗双向互联用 GB/s，单路外部网络用 Gb/s。尚无装机证据的数值填写 `null`。单机算力需区分稠密和稀疏。
- 950 芯片的 `bins` 按白皮书表 3-1 的核心档位列出总算力、矩阵与向量分项，`mem`、`bw` 分别记录可用内存与带宽规格。使用不同架构时应增加相应渲染模板。
- 关联机型的渲染逻辑位于 `scripts/profiles.mjs`，浏览器交互与样式位于 `assets/profiles.js` 和 `assets/profiles.css`。补齐 `refs` 后执行构建和测试，检查单卡页反向链接、离线版及窄屏布局。

## 整机系列与机型

每款服务器或超节点使用独立的 `profile.kind = "system"` 专题。系列总览在同级 `module.json` 中用 `models` 按展示顺序列出机型目录名，用 `precision` 指定成员共有的对照精度。一个机型只能归入一个系列。总览自动读取机型规格，不计入机型数量。

超节点用 `profile.racks` 指定计算柜数量、交换柜数量、类型及说明，服务器用 `sockets` 指定 CPU 数量。整机浮点峰值单位为 PFLOPS，整数峰值单位为 POPS，其他档位写入 `alternatePeaks`。新增机型时检查总览、芯片反向链接、跨系列对比以及离线版。

## 构建与发布

```sh
node scripts/build.mjs
node --test
git status --short
```

构建脚本按目录发现专题，按更新日期排序，生成各层 `index.html`、离线文件、仓库横幅和 README 目录。直接编辑生成文件会在下次构建时丢失修改。分类页模板见 `scripts/library.mjs`，章节页模板见 `scripts/build.mjs`，共享资源放在 `assets/`。

预览时可在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，打开 [本机首页](http://127.0.0.1:8000/)。检查搜索、分类互链、图表与手机布局。把源文件与生成结果一同提交到 `main` 后，GitHub Pages 会自动更新。

移动、撤下或重命名已发布的专题时，先检查外部链接，处理旧地址和离线文件。构建器不会主动删除文件。
