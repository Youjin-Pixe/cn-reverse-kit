# cn-reverse-kit — 项目骨架

> 状态：骨架（SKELETON）。内容待完善。
> 本文件的读者是接手的 AI（DeepSeek）。先读完第 0 节再动手。

---

## 0. 给 DeepSeek 的任务说明（先读）

你要做的是把这个骨架填成一个可直接发布的开源仓库：`cn-reverse-kit`，中文逆向知识包 + MCP，让 AI 编码 agent 能直接调用中文逆向社区沉淀的工具、方法和经验。

规则：

1. **不要改骨架的目录结构、章节顺序、文件命名**——三层结构（知识条目 / Agent 技能 / MCP server）是错位设计，分别解决"AI 读什么""AI 怎么用""外部工具怎么接"。
2. **你负责填充的是内容**：每个知识条目 `ENTRY.md`、每个技能的 `SKILL.md`、MCP server 的实现、工具索引 `tools.json`、README。
3. 所有 `<!-- TODO -->` 和 `[占位]` 都必须被真实内容替换，不允许留空就提交。
4. **内容必须是可核实的技术事实**：工具名、命令、参数、平台、版本、来源 URL 都要准确；拿不准的写"需人工复核"并标注来源，不要编造命令或输出。
5. **只做知识整理与工具索引，不生成任何针对具体目标的攻击载荷、密钥或绕过成品**。本仓库是公开的工程方法论参考，交付物是结构化文档和查询接口。
6. 输出顺序：先填 3 个样板条目（脱壳识别 / 反调试对抗 / 静态反编译），跑通 MCP 查询，再批量铺其余分类。
7. 每完成一个条目，在 README 的 Collection 表里加一行（格式见第 4 节）。

交付判定：README 顶部有演示位、Collection 至少 20 个条目、3 个样板技能可跑、MCP server 能返回查询结果、License 为 MIT。

---

## 1. 项目定位（README 开头用）

一句话定位（可直接抄）：

> 中文逆向知识包 + MCP。把中文社区二十年沉淀的脱壳、调试、反编译、补丁方法写成 AI 能直接调用的技能，让编码 agent 在逆向任务里有据可依。

对这个项目的解释（README 第二节用）：

- 英文世界的逆向资料分散在博客、论坛、论文里，中文社区（看雪、吾爱破解等）的经验更是散落各处。`awesome-reverse-engineered` 用 17,000+ 工具索引证明了需求（增速 28 倍），但它是全球视角、英文组织。
- 本项目不是翻译，是**补齐中文语境**：中文工具链、中文社区的方法论、中文术语对照，整理成 AI 可读的结构化格式。
- 三种消费方式：① 人直接读 `knowledge/`；② AI agent 通过 `skills/` 按任务调用；③ 任意 MCP 客户端通过 `mcp-server/` 查询工具索引和方法条目。

README 顶部演示位（必须有两个）：

```
[ 无知识包：AI 对逆向任务给出泛泛而谈的回答 ]
              ↓
[ 接入 cn-reverse-kit：AI 给出具体工具名 + 命令 + 步骤 ]

演示动图占位：docs/assets/demo.gif
```

---

## 2. 目录结构（不要改）

```
cn-reverse-kit/
├─ README.md                  # 项目主页，含演示位、分类集合、用法
├─ LICENSE                    # MIT
├─ CONTRIBUTING.md            # 如何新增一个条目/技能
├─ docs/
│  └─ assets/
│     └─ demo.gif              # 顶部演示动图（最大的涨星杠杆）
├─ knowledge/                 # 知识条目：AI 和人都能读
│  ├─ _TEMPLATE/
│  │  └─ ENTRY.md              # 条目模板（第 3 节）
│  ├─ unpacking/               # 脱壳与查壳
│  ├─ debugging/               # 动态调试
│  ├─ decompilation/           # 静态反编译
│  ├─ anti-debug/              # 反调试与反反调试
│  ├─ patching/                # 二进制补丁
│  ├─ protocol/                # 协议与文件格式
│  └─ toolchain/               # 工具链速查
├─ skills/                    # Agent 技能：按任务触发
│  ├─ identify-packer/
│  │  └─ SKILL.md
│  ├─ static-decompile/
│  │  └─ SKILL.md
│  └─ anti-debug-bypass/
│     └─ SKILL.md
├─ mcp-server/                # MCP server：外部工具接入
│  ├─ package.json
│  ├─ index.js
│  └─ README.md
├─ data/
│  └─ tools.json               # 工具索引：名称/平台/用途/来源/许可证
└─ scripts/
   ├─ refresh.js               # 刷新工具索引（每日）
   └─ check.js                 # 校验：条目模板字段齐全、链接可达
```

三层职责：**knowledge** = 知识本体，**skills** = 任务化入口，**mcp-server** = 程序化查询。

---

## 3. 知识条目模板（ENTRY.md，逐字保留标题）

```markdown
---
name: [条目名，如 "UPX 脱壳识别"]
description: [一句话说明 + 触发条件，用于 AI 路由；写法参照 SKILL.md 规范]
tags: [平台/工具/场景标签]
source: [来源 URL 或社区出处，可多个]
verified: [已核实 / 需人工复核]
---

# [条目名]

## 适用场景
<!-- TODO: 什么时候用这个方法，前置条件是什么 -->

## 工具与命令
<!-- TODO: 具体工具名、命令、参数。每条命令标注适用平台和版本 -->

## 操作步骤
<!-- TODO: 编号步骤，每步一个动作 -->

## 判断依据
<!-- TODO: 怎么判断成功/失败，关键信号是什么 -->

## 常见坑
<!-- TODO: 失败原因、环境差异、版本陷阱 -->

## 术语对照
<!-- TODO: 中英文术语对照，便于 AI 理解中文社区资料 -->
```

`SKILL.md` 用 Agent Skills 规范：`name` + `description` 元信息，正文引用 `knowledge/` 里的对应条目，不重复内容。

---

## 4. 第一批条目清单（README Collection 表）

按此表铺开；README 里写成「**加粗条目名** — 一句话用途」。

### 首批样板（先做这 3 个，跑通流程）
| 条目 | 目录 | 内容种子（待 DeepSeek 核实展开） |
|---|---|---|
| 查壳与脱壳识别 | `knowledge/unpacking/` | 常见壳的特征识别、入口点特征、脱壳工具链 |
| 反调试对抗 | `knowledge/anti-debug/` | 常见反调试手段的识别与原理，检测方法分类 |
| 静态反编译 | `knowledge/decompilation/` | 主流反编译器选型、适用场景、产物解读 |

### 第二批（铺量，凑齐 20+）
动态调试断点技巧、注入方法分类、二进制补丁原理、协议逆向流程、文件格式解析、符号恢复、APK 逆向、.NET 逆向、JS 混淆还原、固件提取、哈希与校验识别、加壳特征速查、Od/Dbg 脚本、Frida 用法、IDA/Ghidra 对比、反编译产物重建、配置与凭证存储定位、Windows 内核工具、反汇编基础、社区资源索引。

> 提示：种子描述是提纲，不是事实。命令、参数、平台必须查证后填入，查不到的标注"需人工复核"。

README 的 Collection 按场景分组（不要按工具字母序）：
`查壳与脱壳` / `动态调试` / `静态分析` / `对抗与绕过` / `补丁与修改` / `协议与格式` / `平台专项` / `工具链`。

---

## 5. README 剩余章节（按顺序补齐）

1. 标题 + 徽章区：[Awesome] [Count] [Last Update] [License: MIT] [MCP]
2. 定位与演示位（第 1 节）
3. What is cn-reverse-kit? — 三层结构说明（knowledge / skills / mcp-server）+ 与英文版逆向索引的对比表
4. Quick Start — 三种消费方式：① 读文档 ② 装技能 ③ 配 MCP（给出 mcp 配置片段模板）
5. Collection — 第 4 节的表，按场景分组
6. What's Inside — 第 3 节模板表 + 每条目文件路径说明
7. MCP Tools — 列出 server 暴露的工具（如 `search_tools` / `get_entry` / `list_methods`），含参数示例
8. Contributing — 见 CONTRIBUTING.md
9. License — MIT + 免责声明（工具与方法归原作者所有，本项目仅作索引与方法论整理）

---

## 6. 给 DeepSeek 的 TODO 清单

- [ ] 填 3 个样板条目的 `ENTRY.md`（查壳脱壳 / 反调试对抗 / 静态反编译）
- [ ] 写 3 个对应的 `SKILL.md`（identify-packer / static-decompile / anti-debug-bypass）
- [ ] 实现 `mcp-server/`：至少暴露 `search_tools`、`get_entry`、`list_methods` 三个工具
- [ ] 生成 `docs/assets/demo.gif` 的占位与说明（真实录屏由人工补）
- [ ] 补齐第 5 节 README 的 9 个章节
- [ ] 写 `CONTRIBUTING.md`（新增条目/技能的步骤 + PR 检查项）
- [ ] 写 `scripts/refresh.js`（工具索引刷新）与 `scripts/check.js`（校验模板字段与链接）
- [ ] 铺第二批到 20+ 条目
- [ ] 全文检查：无 `<!-- TODO -->` 残留、无编造的命令/输出、Collection 条目数与目录数一致

---

## 7. 不做什么（边界）

- 不做针对具体目标的攻击载荷、密钥生成、授权绕过成品——本仓库是**公开的方法论索引**，不是武器化工具。
- 不做英文资料的全文翻译——英文版已有且质量高，重复无价值；只补中文语境与中文社区沉淀。
- 不做闭源格式、不做需要付费 API 才能用的功能。保持纯 Markdown + 本地可跑的 MCP。
- 不收录无法核实来源的命令或方法；宁可少一个，不要凑数。
