---
name: 静态反编译
description: 按目标格式、预算与协作需求在 Ghidra / IDA / radare2 / rizin / jadx / ILSpy 之间选型，并说明各自产物形态与限制。触发词：反编译、静态分析、Ghidra、IDA、radare2、选型、反编译器。
tags: [跨平台, Ghidra, IDA, radare2, rizin, 反编译]
source: 
  - https://github.com/NationalSecurityAgency/ghidra/blob/master/Ghidra/Features/Base/src/main/help/help/topics/HeadlessAnalyzer/HeadlessAnalyzer.htm
  - https://docs.hex-rays.com/licenses/apache-license-for-ghidra
  - https://hex-rays.com/pricing?section=individuals
  - https://github.com/rizinorg/rizin
  - https://github.com/skylot/jadx
verified: 已核实（Ghidra Headless 官方帮助文档、Ghidra Apache-2.0 许可、IDA 官方定价页对 Free 版能力的说明）；各工具的 GUI 快捷键与版本差异需人工复核
---

# 静态反编译

## 适用场景
- 已有干净样本（必要时先脱壳，见 `knowledge/unpacking/`），需要把机器码还原成可读伪代码做逻辑分析。
- 需要批量/脚本化处理时选无头模式。
- 前置：确认样本未被加壳、未被强混淆；反编译不能替代反汇编核对。

## 工具与命令
- Ghidra（Apache-2.0，NSA 出品，跨平台，PE/ELF/Mach-O 全支持）
  - 安装：官方 GitHub release 解压即用；运行需要 JDK 21（版本要求随 Ghidra 版本变化，以官方 release 说明为准，**需人工复核**）
  - 启动：`./ghidraRun`（GUI）；无头：`./support/analyzeHeadless`（Windows 为 `analyzeHeadless.bat`）
  - 无头语法（官方文档已核实）：`analyzeHeadless <project_location> <project_name> [-import <file>] | [-process <project_file>] [-preScript ...] [-postScript ...] [-scriptPath ...] [-log <path>]`
- IDA（商业版 / IDA Free）— 官方定价页说明 Free 版含 x86/x64 反汇编器与云端反编译器，仅限非商业用途
  - 无头批处理：`idat -A -S"script.py" -L"log.txt" sample`（IDA 9 起 32/64 位合一，可执行文件不再带 64 后缀，**需人工复核目标版本**）
- radare2 / rizin（命令行框架，radare2 为 LGPL-3.0-or-later 等多许可组合，rizin 为其 fork）
  - 常用：`r2 -A sample`（分析）、`pdf`（打印函数反汇编）、`aaa`（全分析）、`iz`（字符串）
- jadx（Apache-2.0）— Android DEX/APK 反编译，见 `knowledge/decompilation/apk-reverse`
- ILSpy / ilspycmd（MIT）— .NET 程序集反编译，见 `knowledge/decompilation/dotnet-reverse`

## 操作步骤
1. 确认样本类型与干净程度：`file sample`、壳识别四特征（见 `knowledge/unpacking/packer-identification`）。
2. 选型（决策表）：

   | 需求 | 首选 | 备选 |
   |---|---|---|
   | 免费 + 全格式 + 团队协作 | Ghidra | radare2/rizin |
   | 有商业授权、需要 FLIRT 与成熟 Hex-Rays | IDA Pro | Ghidra |
   | 无授权但只要 x86/x64 且非商业 | IDA Free | Ghidra |
   | 命令行 / 脚本化 / 低内存 | radare2 或 rizin | Ghidra headless |
   | Android DEX/APK | jadx | apktool（资源）+ smali |
   | .NET 程序集 | ILSpy / ilspycmd | dnSpy 系（需人工复核当前维护状态） |

3. 导入并自动分析：Ghidra `File > Import File` → `Analyze`；无头用 `analyzeHeadless <proj_dir> <proj_name> -import sample.bin`。
4. 定位入口与关键字符串：入口点在 Program Trees 标为 `entry`；用字符串搜索与交叉引用（References）定位关键逻辑。
5. 阅读伪代码：先看函数签名与调用链，再核对反汇编；反编译是视图不是事实。
6. 改善可读性：重命名函数与变量、设置类型与结构体，让类型传播改善后续输出。
7. 脚本化重复动作：Ghidra 用 `-postScript`；IDA 用 `idat -A -S`（脚本开头 `ida_auto.auto_wait()`，结尾 `idc.qexit(0)`）。
8. 归档：分析工程、脚本、导出的伪代码与关键结论一起保存。

## 判断依据
- 分析完成判据：自动分析结束且函数列表非空、入口点已识别、关键字符串有交叉引用。
- 伪代码可信度判据：与反汇编对照一致（控制流、调用目标、常量），不一致时以反汇编为准。
- 无头脚本成功判据：日志无异常且产物（函数清单/导出文件）计数符合预期；空产出要区分「脚本失败」与「样本确实没有用户代码」。

## 常见坑
- Ghidra 需要较高内存，低内存环境分析大二进制会卡死，应换 radare2/rizin 或缩小分析范围。
- Java 版本不匹配会导致启动失败（`UnsupportedClassVersionError`），以官方 release 要求的 JDK 为准。
- Ghidra 内置脚本解释器是 Jython 2.7，不是 Python 3：不能用 f-string 等 Python 3 语法，也无法直接 import pip 安装的三方库；需要现代 Python 能力时用 `ghidra-bridge` 之类的外部驱动（需人工复核当前可用方案）。
- IDA 无头模式下脚本与自动分析并行，不 `auto_wait()` 会静默产出 0 个函数。
- IDA Free 无本地 Hex-Rays 反编译（官方定价页说明为云端反编译），缺反编译能力时直接用 Ghidra。
- 反编译对混淆代码（花指令、控制流平坦化、无 frame pointer、尾调用）会产生错误函数边界与假参数，需手工修正边界。
- Hex-Rays 偶发内部错误（interr）导致进程崩溃，换 Ghidra 互证，不要在同一函数上硬刚。
- 改字节的脚本直接写当前 Program/数据库，务必先另存副本再操作。

## 术语对照
- 反编译 = decompilation；反汇编 = disassembly
- 伪代码 = pseudocode
- 交叉引用 = cross reference (xref)
- 无头模式 = headless mode
- 自动分析 = auto-analysis
- 函数边界 = function boundary
- 类型传播 = type propagation
- 签名识别 = FLIRT signature（IDA）/ library function recognition
