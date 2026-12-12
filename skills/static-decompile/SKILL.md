---
name: static-decompile
description: 把二进制交给反编译器做静态分析：选型、导入与自动分析、定位关键逻辑、阅读与验证伪代码。触发词：反编译、静态分析、Ghidra、IDA、radare2、rizin、伪代码、交叉引用、反编译产物解读。
---

# 静态反编译（技能）

## 何时使用

- 已有干净样本（必要时先按 `identify-packer` 脱壳），需要把机器码还原成可读伪代码。
- 需要无头/批量处理，或需要脚本化标注与导出。
- 只需快速初勘时不必上反编译器，先看 `file` / `strings` / `objdump`。

## 权威内容位置

- 选型与流程：[knowledge/decompilation/static-decompiler-selection/ENTRY.md](../../knowledge/decompilation/static-decompiler-selection/ENTRY.md)
- 产物整理与重建：[knowledge/decompilation/decompile-output-reconstruction/ENTRY.md](../../knowledge/decompilation/decompile-output-reconstruction/ENTRY.md)
- 反汇编基础：[knowledge/decompilation/disassembly-basics/ENTRY.md](../../knowledge/decompilation/disassembly-basics/ENTRY.md)
- 符号恢复：[knowledge/decompilation/symbol-recovery/ENTRY.md](../../knowledge/decompilation/symbol-recovery/ENTRY.md)
- 平台专项：[knowledge/decompilation/apk-reverse/ENTRY.md](../../knowledge/decompilation/apk-reverse/ENTRY.md)、[knowledge/decompilation/dotnet-reverse/ENTRY.md](../../knowledge/decompilation/dotnet-reverse/ENTRY.md)、[knowledge/decompilation/js-deobfuscation/ENTRY.md](../../knowledge/decompilation/js-deobfuscation/ENTRY.md)
- 工具与许可：[knowledge/toolchain/toolchain-quickref/ENTRY.md](../../knowledge/toolchain/toolchain-quickref/ENTRY.md)

程序化查询可用 MCP 工具 `list_methods`、`get_entry`、`search_tools`（见 [mcp-server/README.md](../../mcp-server/README.md)）。

## 执行顺序

1. 确认格式与干净程度：`file <sample>`，必要时先脱壳。
2. 按目标格式与授权选型（Ghidra / IDA / radare2 / jadx / ilspycmd，决策表见选型条目）。
3. 导入并完成自动分析；无头模式用 `analyzeHeadless`（Ghidra）或 `idat -A -S`（IDA）。
4. 从入口与关键字符串入手，用交叉引用走调用链。
5. 阅读伪代码并对照反汇编验证；重命名与类型恢复改善可读性。
6. 归档：分析工程、脚本、导出的伪代码与结论。

## 结论纪律

- 反编译是视图不是事实：控制流、调用目标、常量都要能在反汇编里找到对应指令。
- 函数边界异常时先核对原始字节，手工修正后再信伪代码。
- 无头脚本必须等自动分析结束（IDA 用 `ida_auto.auto_wait()`，结尾 `idc.qexit(0)`），否则会静默产出 0 个函数。
- 改字节的脚本只在副本上跑，保留原件 sha256。

## 边界

本技能只做静态分析与产物整理，不生成针对具体目标的补丁、密钥或绕过成品。
