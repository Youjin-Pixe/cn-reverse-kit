---
name: 二进制补丁原理
description: 字节级补丁的原理与流程：定位判定点、选择修改方式（改指令/改标志/改返回）、保持文件结构一致、以及补丁的可回滚与验证。触发词：补丁、patch、修改跳转、字节修改、nop、绕过验证、crack。
tags: [Windows, PE, ELF, 补丁, patch]
source: 
  - https://sourceware.org/binutils/docs/binutils/objdump.html
  - https://github.com/erocarrera/pefile
  - https://github.com/NationalSecurityAgency/ghidra/blob/master/Ghidra/Features/Base/src/main/help/help/topics/HeadlessAnalyzer/HeadlessAnalyzer.htm
verified: 已核实（objdump 官方手册、pefile 库、Ghidra 官方文档）；补丁字节的具体值取决于目标指令与架构，必须逐样本实测
---

# 二进制补丁原理

## 适用场景
- 已定位到判定逻辑（校验、许可、配置开关），需要在不重新编译的前提下改变行为。
- 用于验证分析结论：把某个分支改掉，看行为是否如预期变化。
- 本条目讲原理与流程；本仓库不提供针对具体目标的补丁成品。

## 工具与命令
- 静态分析与定位：Ghidra / IDA / radare2（见 `knowledge/decompilation/static-decompiler-selection`）
- 字节查看与修改：ImHex（GPL-2.0）、010 Editor（商业）、`xxd`/`hexdump`（binutils）、Python 直接读写
- 脚本化补丁：Python `pefile`（读 PE 结构）+ 文件偏移换算；Ghidra/IDA 脚本内的 `setByte`/`patch_byte`
- 汇编级修改：Ghidra/IDA 的汇编功能，或 `keystone`（需人工复核当前维护状态）

## 操作步骤
1. 定位判定点：确认地址、所在节、文件偏移（VA → RVA → 文件偏移的换算必须准确）。
   - RVA = VA − ImageBase；文件偏移 = RVA − 节 RVA + 节 PointerToRawData（pefile 可直接换算）
2. 选择修改方式：
   - 改条件跳转方向：`jne` ↔ `je`（改操作码字节），或把条件跳转改成无条件 `jmp`/nop
   - 改返回值：把返回值寄存器赋值改掉（如 `mov eax, 1` 替代 `xor eax,eax`）
   - 改标志位判断：把比较操作数或立即数改掉
   - 跳过整段调用：把 `call` 改成 `nop`（注意栈平衡与返回值语义）
3. 备份原件，记录 sha256 与补丁前后差异（偏移 + 原字节 + 新字节）。
4. 写入补丁：优先脚本化（可复现），手工改字节用十六进制编辑器并核对文件偏移。
5. 结构一致性检查：补丁不应跨越节边界或破坏对齐；修改后 `file`/PE 头校验应正常。
6. 验证：在隔离环境中运行，确认行为变化符合预期，且未引入新崩溃。
7. 归档：补丁脚本、diff 记录、验证日志。

## 判断依据
- 补丁生效判据：目标行为按预期改变，且无新增异常。
- 补丁正确性判据：修改位置正好是判定点（改其他位置行为不变可反证），文件结构未被破坏。
- 若补丁后程序直接崩溃，先检查是否破坏了指令边界或栈平衡。

## 常见坑
- VA / RVA / 文件偏移换算错误是最常见失败原因，务必用工具核对而非手算。
- 改 `call` 为 `nop` 会破坏栈平衡与返回值语义，可能导致后续崩溃。
- 补丁跨越指令边界会产生非法指令；改字节前先确认指令长度与对齐。
- 自校验（CRC/哈希/签名）会让补丁后的文件直接拒绝运行，需先处理校验逻辑。
- 内存补丁（运行时改）与文件补丁（落盘改）效果不同：前者不落盘但需要每次注入。
- 补丁会破坏证据完整性：分析记录里必须保留原件 sha256 与补丁差异。
- 修改商业软件的许可校验属于授权问题，本仓库只提供方法论，不提供针对具体产品的补丁。

## 术语对照
- 补丁 = patch
- 文件偏移 = file offset；相对虚拟地址 = RVA；虚拟地址 = VA
- 条件跳转 = conditional jump；无条件跳转 = unconditional jump
- 空操作 = nop
- 栈平衡 = stack balance
- 自校验 = self-integrity check
- 内存补丁 = memory patch；文件补丁 = file patch
