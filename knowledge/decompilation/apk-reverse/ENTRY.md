---
name: APK 逆向
description: Android APK 静态分析流程：apktool 解资源、jadx 反编译 DEX、manifest 与加固识别、native so 定位。触发词：APK、Android 逆向、jadx、apktool、smali、dex、加固。
tags: [Android, APK, jadx, apktool, DEX, smali]
source: 
  - https://github.com/skylot/jadx
  - https://www.kali.org/tools/jadx/
  - https://ibotpeaches.github.io/Apktool/
  - https://docs.remnux.org/discover-the-tools/statically+analyze+code/android
verified: 已核实（jadx 官方仓库与 Kali 工具页的命令行选项、apktool 官方文档、REMnux 文档的许可标注）；加固壳识别与脱壳细节需人工复核
---

# APK 逆向

## 适用场景
- 拿到 APK，需要看 manifest、权限、组件、代码逻辑与 native 库。
- 判定是否被加固（dex 被加密/壳），决定后续走静态还是动态提取。
- 前置：安装 JDK（jadx/apktool 均需 Java 运行时，版本要求以各工具文档为准）。

## 工具与命令
- jadx（Apache-2.0）— DEX/APK → Java
  - 命令行（Kali 工具页与官方仓库已核实）：`jadx -d <outdir> app.apk`
  - 常用选项：`-d/--output-dir` 输出目录、`--deobf` 反混淆重命名、`--show-bad-code` 显示未能完整反编译的代码、`--no-res` 跳过资源解码（更快）、`--export-gradle` 生成 Gradle 工程
  - GUI：`jadx-gui app.apk`
- apktool（Apache-2.0）— 资源与 smali：`apktool d app.apk -o out`（解包）、`apktool b out -o rebuilt.apk`（回编译）
- 配套：`aapt2`/`aapt`（查看 manifest 与资源）、`unzip`（APK 本质是 zip）
- 加固识别：APKiD（需人工复核当前维护状态与签名库覆盖范围）
- native 层：`lib/<abi>/*.so` 用 Ghidra/IDA 分析（见 `knowledge/decompilation/static-decompiler-selection`）

## 操作步骤
1. 基础盘点：`file app.apk`、`unzip -l app.apk | head -50`，确认 `AndroidManifest.xml`、`classes.dex`、`lib/`、`assets/` 存在。
2. 解资源与 smali：`apktool d app.apk -o out`，读 `out/AndroidManifest.xml`（权限、exported 组件、application 名）。
3. 反编译 DEX：`jadx -d jadx_out app.apk`，从 `MainActivity` 与 manifest 中的入口组件开始读。
4. 判定加固：`classes.dex` 是否极小/高熵、`assets` 中是否有壳特征文件、`Application` 类是否被替换为壳的代理类（需人工复核各加固厂商特征）。
5. 定位关键逻辑：字符串搜索（域名、密钥常量、错误信息）→ 交叉引用 → 调用链。
6. native 层：若关键逻辑在 `lib/*/*.so`，单独用 Ghidra/IDA 分析，注意 JNI 入口（`Java_<pkg>_<class>_<method>` 或 `RegisterNatives`）。
7. 记录：apk 的 sha256、manifest 关键项、dex 数量与大小、native 库清单、关键类路径。

## 判断依据
- 静态分析完成判据：manifest 关键项已记录、入口组件可读、关键字符串能定位到代码。
- 加固判据：dex 体积异常小或熵高 + Application 被替换 + assets 中存在壳文件（需人工复核具体厂商特征）。
- 逻辑定位判据：关键类/方法有明确字符串或常量证据支撑。

## 常见坑
- jadx 对部分方法会输出错误注释（反编译失败），用 `--show-bad-code` 查看并回到 smali 核对。
- 混淆（ProGuard/R8）会让类名方法名不可读，`--deobf` 只能改善可读性不能还原语义。
- 加固 APK 的 dex 在运行时才解密，纯静态看不到真实代码，需要动态提取（内存 dump）——本仓库只给方法索引。
- APK 是 zip，直接 `unzip` 拿到的是二进制 `AndroidManifest.xml`，必须用 apktool/aapt 解码。
- 多 dex（`classes2.dex` 等）容易漏看。
- native 库 ABI 多样（arm64-v8a/armeabi-v7a/x86_64），选错 ABI 会分析到无意义的版本。
- 重打包后的 APK 签名校验会失败，分析时用原始样本，不要随意重打包。

## 术语对照
- 加固 = app hardening / packing（Android 语境）
- 反编译 = decompile；回编译 = rebuild / recompile
- 资源解码 = resource decoding
- 组件 = component（Activity/Service/Receiver/Provider）
- 原生库 = native library (.so)
- JNI = Java Native Interface
- 多 dex = multidex
