---
name: .NET 逆向
description: .NET 程序集的静态分析：ILSpy/ilspycmd 反编译、de4dot 去混淆、混淆器识别与产物核对。触发词：.NET、C#、IL、ILSpy、ilspycmd、de4dot、ConfuserEx、反混淆。
tags: [Windows, .NET, CIL, ILSpy, ilspycmd, de4dot]
source: 
  - https://github.com/icsharpcode/ILSpy/blob/master/ICSharpCode.ILSpyCmd/README.md
  - https://github.com/0xd4d/de4dot
  - https://docs.remnux.org/discover-the-tools/statically+analyze+code/.net
verified: 已核实（ilspycmd 官方 README 的安装与选项、de4dot 仓库、REMnux 许可标注）；de4dot 对新混淆器版本的支持情况需人工复核
---

# .NET 逆向

## 适用场景
- 目标是 .NET 程序集（`.exe`/`.dll`，含 CIL 元数据），可直接反编译到 C#/VB。
- 目标被 .NET 混淆器（字符串加密、控制流混淆、代理调用、native 化）处理过。
- 前置：确认是托管程序集而非原生 PE（用 `file` 或看是否含 CLR 头）。

## 工具与命令
- ilspycmd（ILSpy 命令行版，MIT）
  - 安装（官方 README）：`dotnet tool install --global ilspycmd`
  - 常用（官方 README 已核实）：
    - `ilspycmd sample.dll` — 反编译输出到标准输出
    - `ilspycmd -o <dir> sample.dll` — 输出到目录（单文件）
    - `ilspycmd -p -o <dir> sample.dll` — 生成可编译工程（需配合 `-o`）
    - `ilspycmd -t <type-name> sample.dll` — 只反编译指定类型
    - `ilspycmd --nested-directories -p -o <dir> sample.dll` — 按命名空间嵌套目录
  - 版本注意：官方 README 说明部分平台为 Native AOT 构建、其余需 .NET 运行时，安装/更新需要较新的 .NET SDK（具体版本号以 README 为准，**需人工复核**）
- ILSpy GUI（MIT）：交互式浏览类型、搜索、导出
- de4dot（GPL-3.0）：去混淆与脱壳 `de4dot sample.exe -o out.exe`（对新混淆器版本的支持需人工复核）
- 辅助：`ildasm`（Windows SDK）、`monodis`（Mono）、dnSpy 系（维护状态需人工复核）

## 操作步骤
1. 确认托管程序集：检查 CLR 头与元数据（`file`、或用 ILSpy 打开看是否有类型树）。
2. 直接反编译：`ilspycmd -o out sample.dll`，先看类型与入口（`Main`）。
3. 混淆识别：字符串是否被加密成资源/数组、方法名是否为无意义短名、是否存在大量代理调用或控制流异常。
4. 去混淆：`de4dot sample.exe -o deobf.exe`，然后重新反编译对比（去混淆后应能读到真实字符串与方法名）。
5. 定位关键逻辑：搜索关键字符串/常量 → 交叉引用 → 调用链；注意 async/await 状态机与 LINQ 表达式会显著改变代码形态。
6. 记录：程序集版本、目标框架、混淆器类型与版本、关键类型与方法全名。

## 判断依据
- 反编译成功判据：能读到完整类型树、入口方法与关键字符串。
- 去混淆有效判据：重新反编译后字符串可读、方法名恢复语义、控制流正常。
- 定位判据：关键逻辑有字符串或常量证据支撑。

## 常见坑
- de4dot 对新版本混淆器可能无效甚至破坏程序集，先备份原文件。
- .NET 混淆器种类多（字符串加密、控制流平坦化、代理调用、资源加密、native 化），单一工具覆盖不全。
- async/await 生成的状态机类（`<MethodName>d__N`）会让人误判逻辑，需要识别状态机再读。
- 混淆后重新编译的代码不可靠，结论要回到 IL 层面核对。
- Native AOT 编译的 .NET 程序不再是托管程序集，ILSpy/de4dot 不适用，需按原生 PE 流程处理。
- 强名称签名与篡改检测会导致修改后的程序集加载失败。

## 术语对照
- 托管程序集 = managed assembly
- 中间语言 = CIL / IL (Common Intermediate Language)
- 元数据 = metadata
- 去混淆 = deobfuscation
- 字符串加密 = string encryption
- 控制流混淆 = control flow obfuscation
- 状态机 = state machine（async/await 编译产物）
