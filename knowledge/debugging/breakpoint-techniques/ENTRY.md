---
name: 动态调试断点技巧
description: 按调试目标选择断点类型：软件断点、硬件断点、内存断点、API/符号断点、条件断点与日志断点。触发词：断点、下断、硬件断点、内存断点、条件断点、bp、int3。
tags: [Windows, Linux, x64dbg, gdb, 断点]
source: 
  - https://help.x64dbg.com/en/latest/introduction/Commandline.html
  - https://sourceware.org/gdb/current/onlinedocs/gdb.html/Breakpoints.html
  - https://github.com/NtQuery/Scylla
verified: 已核实（gdb 官方手册断点章节；x64dbg 官方文档命令行页）；x64dbg 图形界面断点菜单的具体快捷键随版本变化，需人工复核
---

# 动态调试断点技巧

## 适用场景
- 需要在特定地址 / 特定 API / 特定内存区域 / 特定条件下暂停执行时选择断点类型。
- 前置：已确认目标可被调试器载入或 attach；反调试对抗见 `knowledge/anti-debug/anti-debug-countermeasures`。

## 工具与命令
- x64dbg（Windows，GPLv3）：反汇编视图 `F2` 软件断点；右键地址 > Hardware breakpoint（执行/读/写）；内存映射右键 > Set memory breakpoint
  - 命令行/脚本语法（官方文档）：`bp <addr>`、`bph <addr> r|w|x`（硬件断点，语法细节需人工复核）
- gdb（Linux/macOS，GPL）：
  - `break *0x401000` / `break malloc`（符号断点）
  - `hbreak *0x401000`（硬件断点）
  - `watch *(int*)0x601000`（写观察点）、`awatch`（读写）、`rwatch`（读）
  - 条件断点：`break *0x401000 if $eax == 1`
  - 命令断点：`commands 1 ... end`
- WinDbg（Windows，微软）：`bp`、`ba e1 <addr>`（硬件执行断点）、`ba w4 <addr>`（硬件写断点）、`.writemem`；语法细节需人工复核
- Frida（跨平台插桩）：`Interceptor.attach(Module.getExportByName('kernel32.dll','VirtualAlloc'), {...})`，见 `knowledge/debugging/frida-instrumentation`

## 操作步骤
1. 明确断点目的：定位调用点（API 断点）、观察数据变化（内存/硬件断点）、停在特定逻辑（地址断点）、只在特定条件下停（条件断点）。
2. 选类型：
   - 代码地址、允许改写字节 → 软件断点（`int3`，会改写目标字节，可能触发自校验）。
   - 不能改写目标字节（自校验/只读页）或断点数量 ≤4（x86 硬件断点寄存器上限）→ 硬件断点。
   - 关注「某段内存被读/写/执行」而非具体指令 → 内存断点（页级粒度，命中后需再缩小范围）。
   - 关注 API 调用 → 对导出符号下断点（gdb `break malloc`；x64dbg 对 `kernel32.VirtualAlloc` 下断）。
3. 下断后先验证命中：单次运行确认断点地址与预期一致，记录命中次数与寄存器上下文。
4. 条件过滤：命中过于频繁时加条件（寄存器值、调用计数、返回地址），gdb 用 `break ... if <cond>`，x64dbg 在断点属性里填条件（UI 字段需人工复核）。
5. 记录：断点地址、类型、命中时的寄存器/栈快照，作为后续结论的证据。

## 判断依据
- 断点生效判据：命中断点时 EIP/RIP 等于断点地址，且栈与寄存器状态符合预期（例如调用栈中能看到预期的返回地址）。
- 硬件断点未命中但软件断点命中 → 说明硬件断点寄存器已被占用或地址/类型选错。
- 内存断点命中在非目标指令 → 页级粒度导致，需缩小到具体地址再下硬件断点。

## 常见坑
- 软件断点改写目标字节：遇到自校验（CRC/哈希）样本会直接触发失败，此时改用硬件断点。
- x86 硬件断点只有 4 个（DR0–DR3），超限后新断点不生效或覆盖旧断点。
- 内存断点是页级粒度，大页命中噪声大；x64dbg/gdb 的实现方式不同（页保护 vs 观察点），性能影响也不同。
- API 断点命中的是导出 thunk：多个调用点会命中同一地址，需结合返回地址判断来源。
- gdb 的 `watch` 对只读内存无效；`awatch` 语义与硬件观察点数量限制需注意。
- 反调试样本会检测断点字节或调试寄存器（DR0–DR3 非零），断点设置本身可能成为检测信号。

## 术语对照
- 断点 = breakpoint
- 软件断点 = software breakpoint（`int3` / `0xCC`）
- 硬件断点 = hardware breakpoint（调试寄存器 DR0–DR7）
- 内存断点 = memory breakpoint / guard page
- 观察点 = watchpoint
- 条件断点 = conditional breakpoint
- 调用栈 = call stack；返回地址 = return address
