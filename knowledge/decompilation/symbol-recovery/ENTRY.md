---
name: 符号恢复
description: 在无符号或符号被剥离的二进制里恢复函数名与类型：符号表、动态符号、导出表、FLIRT/库函数识别、字符串与常量特征。触发词：符号恢复、strip、符号表、导出表、FLIRT、库函数识别、命名。
tags: [跨平台, ELF, PE, 符号, FLIRT]
source: 
  - https://sourceware.org/binutils/docs/binutils/objdump.html
  - https://sourceware.org/binutils/docs/binutils/readelf.html
  - https://docs.hex-rays.com/licenses/apache-license-for-ghidra
verified: 已核实（objdump/readelf 官方手册）；FLIRT 签名文件的具体名称与适用编译器版本随 IDA 版本变化，需人工复核
---

# 符号恢复

## 适用场景
- 目标是 stripped 二进制或符号被混淆，反编译器里全是 `sub_401000`。
- 需要区分「库函数」与「用户代码」，把精力集中在后者。
- 前置：样本已脱壳、已确认格式（PE/ELF/Mach-O）。

## 工具与命令
- `readelf -s`（ELF 符号表）、`readelf --dyn-syms`（动态符号）、`objdump -T`（动态符号）
- PE：`objdump -p`（导入/导出）、pefile 读取 `DIRECTORY_ENTRY_EXPORT`
- Ghidra：符号表视图、库函数识别（Function ID / library signatures，具体功能名称随版本变化，**需人工复核**）
- IDA：FLIRT 签名（`File > Load file > FLIRT signature file...`），IDA 自带 `sig/` 目录
- 字符串与常量：`strings -n 6`、错误信息、日志格式串是高质量命名线索

## 操作步骤
1. 盘点现有符号：`readelf -s sample | head`（ELF）或 `objdump -p sample`（PE 导入导出）。
2. 判断是否 stripped：静态符号表为空但动态符号表存在，说明仅保留导出/导入信息。
3. 应用库函数识别：Ghidra 的库函数识别或 IDA 的 FLIRT 签名，把编译器运行时与标准库函数标出来，剩下的即用户代码。
4. 用字符串与常量命名：把引用了可读错误信息的函数按语义命名（`parse_header`、`check_license`）。
5. 用调用关系命名：被多处调用且参数形态统一的函数常是工具函数；出现在入口路径上的按阶段命名。
6. 用结构一致性命名：同类型处理函数（读/写/校验）成组命名，便于后续检索。
7. 记录命名依据：每个重命名都应能说清依据（字符串、常量、调用位置、库签名），避免主观臆测。

## 判断依据
- 恢复有效判据：用户代码函数数量显著下降，且剩余函数名有明确依据。
- 命名可复查判据：每个名字都能回溯到具体证据（字符串地址、常量、调用点）。
- 库函数识别判据：识别出的函数在多份同编译器样本上结果一致。

## 常见坑
- 带壳样本跑签名识别会失效：FLIRT 匹配的是脱壳后的真实库，先脱壳。
- 混淆/自定义编译的库函数无法被签名库匹配，会被误判为用户代码。
- 命名过度依赖猜测会让后续分析建立在错误假设上，务必保留依据。
- 批量重命名脚本要先只读验证再写库，避免大规模错误标注。
- 符号名可能带误导性（开发者故意改名的导出），不要盲信名字。

## 术语对照
- 符号表 = symbol table；剥离符号 = stripped
- 动态符号 = dynamic symbol
- 导出表 = export table；导入表 = import table
- 库函数识别 = library function identification
- 签名匹配 = signature matching (FLIRT)
