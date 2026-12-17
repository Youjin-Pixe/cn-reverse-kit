[![M8ven Score](https://m8ven.ai/badge/mcp/youjin-pixe-cn-reverse-kit-gyge24?v=e7c81f0f7a665841777e6a1edfe2e153)](https://m8ven.ai/mcp/youjin-pixe-cn-reverse-kit-gyge24?s=readme)

# cn-reverse-kit

[![Awesome](https://awesome.re/badge.svg)](https://awesome.re)
[![Entries](https://img.shields.io/badge/entries-28-blue)](./knowledge)
[![Last Update](https://img.shields.io/badge/last%20update-2026--12--12-green)](./data/index.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![MCP](https://img.shields.io/badge/MCP-stdio-purple)](./mcp-server)
[![CI](https://github.com/Youjin-Pixe/cn-reverse-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/Youjin-Pixe/cn-reverse-kit/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Youjin-Pixe/cn-reverse-kit)](https://github.com/Youjin-Pixe/cn-reverse-kit/releases/latest)

> 中文逆向知识包 + MCP。把中文社区二十年沉淀的脱壳、调试、反编译、补丁方法写成 AI 能直接调用的技能，让编码 agent 在逆向任务里有据可依。

```
[ 无知识包：AI 对逆向任务给出泛泛而谈的回答 ]
              ↓
[ 接入 cn-reverse-kit：AI 给出具体工具名 + 命令 + 步骤 ]

演示动图：docs/assets/demo.gif
```

![演示：接入前后的回答对比](docs/assets/demo.gif)

上图是文字版对比动画（非真实录屏）。真实终端录屏由维护者补充，替换同名文件即可。

## What is cn-reverse-kit?

三层结构，分别解决「AI 读什么」「AI 怎么用」「外部工具怎么接」：

| 层 | 目录 | 消费方式 |
|---|---|---|
| 知识本体 | `knowledge/` | 人直接读；AI 按路径读取 `ENTRY.md` |
| 任务化入口 | `skills/` | Agent 按任务触发 `SKILL.md`，正文只引用条目，不重复内容 |
| 程序化查询 | `mcp-server/` | 任意 MCP 客户端通过 stdio 调用 `search_tools` / `get_entry` / `list_methods` |

与英文逆向索引的差异：

| 维度 | 英文索引（awesome-reverse-engineering 等） | cn-reverse-kit |
|---|---|---|
| 组织方式 | 工具清单，按字母/类别罗列 | 方法条目，按场景组织，每条含命令、步骤、判断依据、坑 |
| 语境 | 英文工具与英文资料 | 中文工具链、中文社区方法论、中英术语对照 |
| 消费方式 | 人读列表 | 人读 + Agent 技能 + MCP 查询 |
| 可核实性 | 链接为主 | 每条带来源 URL 与 `verified` 核实状态，拿不准的写「需人工复核」 |
| 边界 | 不限 | 只做方法论索引，不含针对具体目标的载荷、密钥或绕过成品 |

## Quick Start

### ① 读文档

```bash
git clone <repo-url> cn-reverse-kit
cd cn-reverse-kit
# 从查壳开始
cat knowledge/unpacking/packer-identification/ENTRY.md
```

### ② 装技能

把 `skills/` 下的目录复制到 Agent 的技能目录（不同 Agent 的路径不同，以各自文档为准）：

```bash
cp -r skills/identify-packer skills/static-decompile skills/anti-debug-bypass <你的技能目录>/
```

每个 `SKILL.md` 只写触发条件、执行顺序与结论纪律，技术内容引用 `knowledge/` 里的条目。

### ③ 配 MCP

```json
{
  "mcpServers": {
    "cn-reverse-kit": {
      "command": "node",
      "args": ["<仓库绝对路径>/mcp-server/index.js"]
    }
  }
}
```

自测（不需要客户端）：

```bash
node mcp-server/index.js --selftest
```

## Collection

按场景分组，共 28 个条目。

### 查壳与脱壳

- **查壳与脱壳识别** — 拿到未知 PE/ELF 样本先判断是否加壳、壳名与版本、位数，再决定脱壳路径（`knowledge/unpacking/packer-identification/ENTRY.md`）
- **加壳特征速查** — 按节名、入口指令、导入表与熵四条线索快速比对常见壳的静态特征，用于查壳阶段的速判与交叉验证（`knowledge/unpacking/packer-signature-cheatsheet/ENTRY.md`）
- **UPX 压缩壳脱壳** — 识别为 UPX/ASPack/FSG 等压缩壳后的脱壳流程：官方解包优先，失败走 ESP 定律与内存断点，最后 Scylla 修 IAT（`knowledge/unpacking/upx-unpack/ENTRY.md`）

### 动态调试

- **动态调试断点技巧** — 按调试目标选择断点类型：软件断点、硬件断点、内存断点、API/符号断点、条件断点与日志断点（`knowledge/debugging/breakpoint-techniques/ENTRY.md`）
- **调试器脚本与自动化** — 把重复的调试动作脚本化：x64dbg 命令脚本、gdb Python、WinDbg 脚本与 Frida 脚本的选型与写法（`knowledge/debugging/debugger-scripting/ENTRY.md`）
- **Frida 动态插桩用法** — Frida 的核心命令行用法：枚举进程、attach/spawn、hook 导出函数与 Objective-C/Java 方法、trace，以及版本匹配与常见失败排查（`knowledge/debugging/frida-instrumentation/ENTRY.md`）
- **注入方法分类** — 按实现原理梳理进程内代码注入的常见类别（远程线程、APC、线程劫持、手动映射、DLL 劫持等）与各自的观测点，用于分析样本行为与理解加载器结构（`knowledge/debugging/injection-methods/ENTRY.md`）
- **x64dbg 调试工作流** — Windows 下用 x64dbg 载入、attach、单步、看栈与寄存器、下断点、dump 与 Scylla 修复的标准流程（`knowledge/debugging/x64dbg-workflow/ENTRY.md`）

### 静态分析

- **APK 逆向** — Android APK 静态分析流程：apktool 解资源、jadx 反编译 DEX、manifest 与加固识别、native so 定位（`knowledge/decompilation/apk-reverse/ENTRY.md`）
- **反编译产物重建** — 把反编译伪代码整理成可读、可编译的近似源码：函数边界修正、类型与结构体恢复、重命名、常量还原与导出验证（`knowledge/decompilation/decompile-output-reconstruction/ENTRY.md`）
- **反汇编基础** — 读懂反汇编所需的基础：x86/x64 常见指令形态、调用约定、栈帧布局、以及如何对照伪代码验证（`knowledge/decompilation/disassembly-basics/ENTRY.md`）
- **.NET 逆向** — .NET 程序集的静态分析：ILSpy/ilspycmd 反编译、de4dot 去混淆、混淆器识别与产物核对（`knowledge/decompilation/dotnet-reverse/ENTRY.md`）
- **JS 混淆还原** — 还原被压缩/混淆的 JavaScript：格式化 beautify、字符串数组与解码函数还原、控制流还原思路、以及 hook 运行时取值（`knowledge/decompilation/js-deobfuscation/ENTRY.md`）
- **静态反编译** — 按目标格式、预算与协作需求在 Ghidra / IDA / radare2 / rizin / jadx / ILSpy 之间选型，并说明各自产物形态与限制（`knowledge/decompilation/static-decompiler-selection/ENTRY.md`）
- **符号恢复** — 在无符号或符号被剥离的二进制里恢复函数名与类型：符号表、动态符号、导出表、FLIRT/库函数识别、字符串与常量特征（`knowledge/decompilation/symbol-recovery/ENTRY.md`）

### 对抗与绕过

- **反调试对抗** — 梳理 Windows 常见反调试手段的原理与识别方法（API 标志、PEB/NtGlobalFlag、进程堆标志、时间差、断点检测、调试寄存器、硬件/环境特征），以及分析时的观测与处理思路（`knowledge/anti-debug/anti-debug-countermeasures/ENTRY.md`）
- **反虚拟机与沙箱检测** — 识别样本中的虚拟机/沙箱环境检测手段（硬件特征、注册表/设备、指令行为、时间与资源特征），并给出分析环境的搭建与观测思路（`knowledge/anti-debug/anti-vm-detection/ENTRY.md`）
- **反混淆** — 对花指令、控制流平坦化、字符串加密三类常见混淆的识别与还原思路，以及还原后的验证方式（`knowledge/anti-debug/deobfuscation/ENTRY.md`）

### 补丁与修改

- **二进制补丁原理** — 字节级补丁的原理与流程：定位判定点、选择修改方式（改指令/改标志/改返回）、保持文件结构一致、以及补丁的可回滚与验证（`knowledge/patching/binary-patching/ENTRY.md`）
- **补丁验证与回滚** — 补丁后如何验证行为、定位副作用、保留可回滚记录，以及常见「补丁生效但程序崩溃」的排查顺序（`knowledge/patching/patch-verification/ENTRY.md`）

### 协议与格式

- **文件格式解析** — 解析未知二进制文件格式：魔数定位、结构推断（定长头/变长记录/索引表）、Kaitai Struct 描述与解析器实现、以及交叉验证（`knowledge/protocol/file-format-parsing/ENTRY.md`）
- **固件提取** — 从固件镜像中提取文件系统与组件：binwalk 扫描签名、文件系统挂载/解包、组件清单、以及常见失败原因（`knowledge/protocol/firmware-extraction/ENTRY.md`）
- **协议逆向流程** — 从抓包到协议结构重建的通用流程：流量捕获、字段切分、长度/类型推断、加密识别与密钥定位、状态机重建与重放验证（`knowledge/protocol/protocol-reverse-workflow/ENTRY.md`）

### 平台专项

- **Windows 内核工具** — Windows 内核态分析的常用工具与观测手段：驱动加载、进程/线程与模块观测、内核调试，以及分析时的权限与环境前提（`knowledge/toolchain/windows-kernel-tooling/ENTRY.md`）

### 工具链

- **社区资源索引** — 中文与英文逆向社区的资料入口：论坛、工具集、论文与文档站，以及如何判断资料可用性（`knowledge/toolchain/community-resources/ENTRY.md`）
- **配置与凭证存储定位** — 定位程序中配置与凭证的存储位置与保护方式：硬编码常量、配置文件、注册表、数据库、密钥派生链（`knowledge/toolchain/credential-storage-locating/ENTRY.md`）
- **哈希与校验识别** — 识别样本中的哈希/校验算法：常量表指纹、长度特征、调用位置，以及用工具比对已知算法（`knowledge/toolchain/hash-checksum-identification/ENTRY.md`）
- **工具链速查** — 按任务类型速查常用逆向工具的安装方式、验证命令、许可与官方来源，避免重复检索（`knowledge/toolchain/toolchain-quickref/ENTRY.md`）

## What's Inside

每个条目是一个目录 `knowledge/<分类>/<slug>/ENTRY.md`，统一模板：

| 章节 | 内容 |
|---|---|
| frontmatter | `name` / `description`（含触发词）/ `tags` / `source` / `verified` |
| 适用场景 | 什么时候用、前置条件 |
| 工具与命令 | 工具名、命令、参数，标注平台与版本 |
| 操作步骤 | 编号步骤，每步一个动作 |
| 判断依据 | 成功/失败的关键信号 |
| 常见坑 | 失败原因、环境差异、版本陷阱 |
| 术语对照 | 中英文术语对照 |

模板文件：`knowledge/_TEMPLATE/ENTRY.md`。

目录索引：`data/index.json`（由 `scripts/refresh.js` 生成）；工具索引：`data/tools.json`（26 个工具）。

## MCP Tools

| 工具 | 作用 | 参数示例 |
|---|---|---|
| `search_tools` | 检索工具索引 | `{"query": "脱壳", "limit": 3}` |
| `get_entry` | 读取一个条目的完整 `ENTRY.md` | `{"id": "unpacking/packer-identification"}` |
| `list_methods` | 列出条目，可按分类/标签/关键词过滤 | `{"category": "anti-debug"}` |

返回内容是 JSON 文本；`get_entry` 的 `content` 字段是完整 Markdown。详见 [mcp-server/README.md](mcp-server/README.md)。

## Contributing

见 [CONTRIBUTING.md](CONTRIBUTING.md)。新增条目后请运行：

```bash
node scripts/refresh.js     # 重建 data/index.json
node scripts/check.js       # 校验字段、章节、引用与 README 一致性
```

## CI

每次 push 与 PR 会跑 [.github/workflows/ci.yml](.github/workflows/ci.yml)（Node.js 20）：

| 步骤 | 命令 | 说明 |
|---|---|---|
| MCP server 自测 | `node mcp-server/index.js --selftest` | 12 项，失败即阻断 |
| 仓库一致性校验 | `node scripts/check.js` | 36 项，失败即阻断 |
| 索引可重建性 | `node scripts/refresh.js` | 校验 `tools.json` 结构与 frontmatter |
| 来源链接探测 | `node scripts/refresh.js --probe` | `continue-on-error`，外部站点限流不阻断合并 |

## 版本

当前版本 [v1.0.0](https://github.com/Youjin-Pixe/cn-reverse-kit/releases/tag/v1.0.0)，变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 社区

- [Discussions](https://github.com/Youjin-Pixe/cn-reverse-kit/discussions) — 用法讨论、经验交流、方法探讨
- [Issues](https://github.com/Youjin-Pixe/cn-reverse-kit/issues) — 条目修正、工具缺陷（已配模板）
- [Security](SECURITY.md) — 安全问题走私有安全公告，不开公开 Issue

## License

MIT，见 [LICENSE](LICENSE)。

**免责声明**：本仓库收录的工具、方法与术语归各自原作者所有，本项目仅作索引与方法论整理。所有命令与参数以各工具官方文档为准；标注「需人工复核」的内容使用前请自行核对目标版本。本仓库不含针对具体目标的攻击载荷、密钥生成或授权绕过成品，使用者需自行确保在授权范围内使用。
