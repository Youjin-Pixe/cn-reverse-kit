---
name: identify-packer
description: 识别二进制是否加壳并判断壳名、版本与位数，给出脱壳路径建议。触发词：查壳、加壳识别、壳名、packer、疑似加壳、熵高、导入表极小、UPX、VMProtect、Themida、unpack 前的识别。
---

# 查壳与脱壳识别（技能）

## 何时使用

- 拿到未知 PE/ELF/Mach-O 样本，静态初勘出现「可读字符串极少 / 节名异常 / 导入表只有几个 API / 整体熵 > 7.0」。
- 动态调试前需要区分「观察到的行为属于壳 stub 还是程序本体」。
- 已经知道确切壳名、只差脱壳动作时，直接走脱壳流程，不必重复识别。

## 权威内容位置

不要在本文件里重复技术内容，按需读取：

- 识别主流程：[knowledge/unpacking/packer-identification/ENTRY.md](../../knowledge/unpacking/packer-identification/ENTRY.md)
- 特征速查表：[knowledge/unpacking/packer-signature-cheatsheet/ENTRY.md](../../knowledge/unpacking/packer-signature-cheatsheet/ENTRY.md)
- 压缩壳脱壳：[knowledge/unpacking/upx-unpack/ENTRY.md](../../knowledge/unpacking/upx-unpack/ENTRY.md)
- 工具与许可：[knowledge/toolchain/toolchain-quickref/ENTRY.md](../../knowledge/toolchain/toolchain-quickref/ENTRY.md)

程序化查询可用 MCP 工具 `list_methods`、`get_entry`、`search_tools`（见 [mcp-server/README.md](../../mcp-server/README.md)）。

## 执行顺序

1. 记录基线：文件大小、sha256、`file <sample>`。
2. 签名扫描：`diec <sample>`，记录壳名 / 版本 / 编译器 / 入口点特征。
3. 四特征交叉：节名、EP 所在节、逐节熵、导入表规模（命令与脚本见识别条目）。
4. 记录 EP 前若干条指令形态（`pushad` / VM dispatcher 等），供脱壳阶段定位 OEP。
5. 输出结论三档之一：明确壳名 / 未知壳 / 无壳，并写明依据条目。

## 结论纪律

- 「未识别」≠「无壳」：签名库不全时必须用四特征判断，未知壳走手动流程。
- 节名只作线索：壳可把 `UPX0` 改成 `.text`。
- 壳名 ≠ 壳配置全开：VMProtect/Themida 是否启用虚拟化由构建选项决定。
- 结论必须附证据：节表输出、熵数值、导入表规模、入口反汇编片段。
- 不确定的项写「需人工复核」，不要编造壳名或版本。

## 边界

本技能只做识别与路径建议，不生成针对具体目标的脱壳成品或补丁。识别完成后，脱壳动作按对应条目与授权环境自行执行。
