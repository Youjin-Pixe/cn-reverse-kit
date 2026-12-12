---
name: 加壳特征速查
description: 按节名、入口指令、导入表与熵四条线索快速比对常见壳的静态特征，用于查壳阶段的速判与交叉验证。触发词：加壳特征、节名 UPX0、入口 pushad、特征速查、壳识别表。
tags: [Windows, PE, 查壳, 速查表]
source: 
  - https://github.com/horsicq/Detect-It-Easy/blob/master/docs/RUN.md
  - https://evasions.checkpoint.com/src/Anti-Debug/techniques/debug-flags.html
  - https://github.com/erocarrera/pefile
verified: 部分需人工复核：节名与入口形态来自社区通行经验与公开资料，壳厂商可自定义节名与 stub，表中条目只作线索不作依据
---

# 加壳特征速查

## 适用场景
- 查壳阶段的速判表：DIE 给出壳名后，用本表核对节名 / 入口形态是否自洽；DIE 未识别时，用本表做特征组合判断。
- 编写自动化初勘脚本时的特征字典来源。
- 不适用：作为唯一判据。任何单项特征都可能被壳厂商改动或伪造。

## 工具与命令
- `objdump -h sample.exe`（节表）、`objdump -d sample.exe | head -40`（入口指令）
- `diec sample.exe`（签名扫描，命令行用法见 DIE 官方 RUN.md）
- Python `pefile` 读取 `OPTIONAL_HEADER.AddressOfEntryPoint` 与节属性（`Characteristics` 可判断节是否可写/可执行）
- `strings -n 6 sample.exe`（查找壳自带的标识字符串）

## 操作步骤
1. 采集四要素：节名列表、EP 所在节及前若干条指令、逐节熵、导入表规模（命令见 `knowledge/unpacking/packer-identification`）。
2. 按下表比对（仅作线索）：

   | 壳 | 常见节名 | 入口/结构特征 | 备注 |
   |---|---|---|---|
   | UPX | `UPX0` / `UPX1`（旧版另有 `UPX2`） | 入口常为 `pushad`；存在 `UPX!` 魔数 | 可被改名节名与改魔数 |
   | ASPack | `.aspack` / `.adata` | 入口 stub 带解密循环 | 需人工复核具体版本特征 |
   | FSG | 无固定节名（体积小） | 入口为紧凑解密 stub | 需人工复核 |
   | PECompact | `PEC2` / `PEC3`（需人工复核） | 入口 stub | 需人工复核 |
   | VMProtect | `.vmp0` / `.vmp1` | 入口为 VM dispatcher 分发 | 虚拟化是否启用取决于配置 |
   | Themida | `.themida` / `.winlice`（需人工复核） | 入口非普通 stub | 需人工复核 |

3. 交叉验证：单特征命中只记「可疑」，≥3 项特征同时命中才写「加壳」结论。
4. 记录不确定项：凡是标「需人工复核」的行，在分析记录里保留原始证据（节表输出、入口反汇编片段），不要凭印象补全。

## 判断依据
- 命中项与 DIE 结论一致 → 提高置信度，写入结论。
- 命中项与 DIE 结论冲突 → 以原始证据（节表/入口指令/熵/导入表）为准，重新判断 DIE 是否因签名库过旧或被伪造节名误导。
- 任何一行「需人工复核」未落实前，结论只能写「疑似」，不得写「已确认」。

## 常见坑
- 壳厂商可任意改节名与魔数：把 `UPX0` 改成 `.text`、抹掉 `UPX!`，本表即失效。
- 版本差异：同一壳不同版本的节名与 stub 形态都可能变化，表中只列社区常见形态。
- 强壳的虚拟化是配置项：报出 VMProtect/Themida 不代表样本一定被虚拟化保护。
- 混淆器（obfuscator）不是壳：控制流平坦化、字符串加密不改变 PE 结构，别误判为加壳。
- 不要凭单一节名就决定脱壳工具：先确认版本与位数。

## 术语对照
- 节名 = section name
- stub = 壳的引导代码段
- 魔数 = magic bytes / magic number
- 混淆器 = obfuscator（与 packer 的区别：不改变文件装载结构，只改代码形态）
- VM dispatcher = 虚拟机指令分发器
