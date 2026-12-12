---
name: 固件提取
description: 从固件镜像中提取文件系统与组件：binwalk 扫描签名、文件系统挂载/解包、组件清单、以及常见失败原因。触发词：固件、firmware、binwalk、文件系统、提取、squashfs、embedded。
tags: [Linux, 固件, binwalk, 嵌入式, 提取]
source: 
  - https://github.com/ReFirmLabs/binwalk
  - https://tracker.debian.org/media/packages/b/binwalk/copyright-2.3.4dfsg1-1
  - https://github.com/nationalsecurityagency/ghidra/blob/master/Ghidra/Features/Base/src/main/help/help/topics/HeadlessAnalyzer/HeadlessAnalyzer.htm
verified: 已核实（binwalk 官方仓库与 Debian copyright 记录的 MIT/Expat 许可）；binwalk v3 与 v2 的命令行为差异较大，具体版本需人工复核
---

# 固件提取

## 适用场景
- 拿到路由器/摄像头/IoT 设备固件，需要提取其中的文件系统与可执行组件。
- 需要确认固件是否加密/压缩。
- 前置：有固件镜像文件；解包后的组件按 ELF 流程分析。

## 工具与命令
- binwalk（MIT/Expat，见 Debian copyright）
  - 扫描签名：`binwalk firmware.bin`
  - 熵图：`binwalk -E firmware.bin`（判断加密/压缩分布）
  - 自动提取：`binwalk -e firmware.bin`（v2 行为；v3 的提取方式与依赖有变化，**需人工复核目标版本**）
  - 验证：`binwalk --help` / `binwalk --version`
- 文件系统工具：`unsquashfs`（squashfs-tools）、`7z`（多格式解包）、`dd`（按偏移切块）
- 分析：Ghidra/IDA（ELF 组件，见 `knowledge/decompilation/static-decompiler-selection`）
- 辅助：`file`、`strings`、`readelf`、`hexdump`

## 操作步骤
1. 基线：记录固件 sha256 与大小，`file firmware.bin`。
2. 签名扫描：`binwalk firmware.bin`，记录识别到的文件系统/压缩块及偏移与大小。
3. 熵分析：`binwalk -E firmware.bin`，整体高熵且无签名 → 可能加密或整体压缩。
4. 提取：按扫描结果用 `binwalk -e`，或手工 `dd if=firmware.bin of=fs.bin bs=1 skip=<offset> count=<size>` 后用 `unsquashfs`/`7z` 解包。
5. 组件清单：遍历解包结果，列出 ELF 可执行文件、脚本、配置、证书与密钥文件。
6. 单组件分析：ELF 用 Ghidra/IDA；脚本直接读；配置与凭证定位见 `knowledge/toolchain/credential-storage-locating`。
7. 记录：偏移表、提取命令、组件清单、分析结论。

## 判断依据
- 提取成功判据：文件系统完整解包，组件清单可遍历，ELF 可被反编译器正常加载。
- 加密判据：整体高熵 + 无已知签名 + 常见偏移处无文件系统头。
- 若只解出零散文件而文件系统不完整，检查是否有多层压缩或厂商私有封装。

## 常见坑
- binwalk 版本差异：v2 与 v3 的提取行为、依赖与输出格式不同，命令需按实际版本核对（**需人工复核**）。
- 加密固件无法静态提取：需要从设备运行时内存或升级流程中获取解密后镜像（涉及具体设备，**需人工复核**）。
- 厂商私有封装/自定义偏移会让签名扫描漏检，需要手工定位文件系统头。
- 文件系统解包需要相应工具（squashfs、JFFS2、UBIFS 等），缺失时安装对应包。
- 大小端与架构差异：MIPS/ARM 组件需用支持对应架构的反编译器。
- 解包过程中的符号链接与权限位可能丢失，影响后续运行验证。
- 固件中的凭证与密钥属于敏感数据，分析记录应避免不必要地复制原始密钥。

## 术语对照
- 固件 = firmware
- 镜像 = image
- 文件系统 = filesystem（squashfs / JFFS2 / UBIFS / cramfs）
- 签名扫描 = signature scan
- 熵图 = entropy plot
- 偏移 = offset
- 嵌入式 = embedded
