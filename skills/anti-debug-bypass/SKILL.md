---
name: anti-debug-bypass
description: 识别样本中的反调试与环境检测手段，按类别盘点检测链，并给出观测与缓解层次。触发词：反调试、anti-debug、IsDebuggerPresent、PEB、NtGlobalFlag、调试器检测、ScyllaHide、反虚拟机、沙箱检测、样本在调试器下异常。
---

# 反调试对抗（技能）

## 何时使用

- 样本在调试器下行为异常（提前退出、崩溃、走入假分支）。
- 动态调试前的必做功课：先静态盘点检测点，再决定调试策略。
- 样本在虚拟机/沙箱里空跑，怀疑环境检测。

## 权威内容位置

- 反调试检测分类：[knowledge/anti-debug/anti-debug-countermeasures/ENTRY.md](../../knowledge/anti-debug/anti-debug-countermeasures/ENTRY.md)
- 反虚拟机与沙箱检测：[knowledge/anti-debug/anti-vm-detection/ENTRY.md](../../knowledge/anti-debug/anti-vm-detection/ENTRY.md)
- 混淆还原：[knowledge/anti-debug/deobfuscation/ENTRY.md](../../knowledge/anti-debug/deobfuscation/ENTRY.md)
- 断点与调试器用法：[knowledge/debugging/breakpoint-techniques/ENTRY.md](../../knowledge/debugging/breakpoint-techniques/ENTRY.md)、[knowledge/debugging/x64dbg-workflow/ENTRY.md](../../knowledge/debugging/x64dbg-workflow/ENTRY.md)
- 工具与许可：[knowledge/toolchain/toolchain-quickref/ENTRY.md](../../knowledge/toolchain/toolchain-quickref/ENTRY.md)

程序化查询可用 MCP 工具 `list_methods`、`get_entry`、`search_tools`（见 [mcp-server/README.md](../../mcp-server/README.md)）。

## 执行顺序

1. 静态盘点候选点并按类别归类：API 标志、结构标志（PEB/NtGlobalFlag/堆标志）、时间差、断点与调试寄存器、环境特征、异常行为。
2. 逐个下断点，记录命中顺序与返回值，得到完整检测链。
3. 判断每个点的判定方式：检测即退出，还是走入假分支。
4. 选择处理层次（由轻到重）：只读观察 → 调试器插件批量缓解 → 定点处理单个检测点。
5. 每处理一处重新运行验证，确认行为变化符合预期且无新异常。
6. 记录：地址、类别、判定方式、处理方式、验证结果。

## 结论纪律

- 只改一个点不算搞定：反调试通常成链，漏一个仍会失败。
- 插件不是万能：ScyllaHide 只覆盖已知常见检测点，对时间差、硬件指纹、自定义校验无效。
- 软件断点本身是检测信号（`0xCC`、DR 寄存器非零），必要时改用硬件断点。
- PEB 偏移与 NtGlobalFlag 取值随 Windows 版本与位数变化，硬编码偏移要核对目标环境。
- 结论必须标注「在处理过反调试的条件下得到」，并说明处理了哪些点。

## 边界

本技能提供检测手段的识别与观测方法，不生成针对具体目标的绕过成品或补丁；具体处理动作在授权环境内自行执行并留档。
