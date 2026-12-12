---
name: 反汇编基础
description: 读懂反汇编所需的基础：x86/x64 常见指令形态、调用约定、栈帧布局、以及如何对照伪代码验证。触发词：反汇编、汇编、调用约定、栈帧、pushad、寄存器、x86、x64。
tags: [x86, x64, 汇编, 反汇编, 基础]
source: 
  - https://sourceware.org/binutils/docs/binutils/objdump.html
  - https://learn.microsoft.com/en-us/cpp/cpp/calling-conventions
  - https://www.felixcloutier.com/x86/
verified: 已核实（objdump 官方手册、微软调用约定文档、felixcloutier x86 指令参考）；具体指令编码细节以目标架构手册为准
---

# 反汇编基础

## 适用场景
- 反编译器输出不可信或缺失（强混淆、手写汇编、内联）时，直接读反汇编。
- 需要判断函数调用约定与参数传递方式。
- 验证伪代码与实际指令是否一致。

## 工具与命令
- `objdump`（binutils，GPL）：`objdump -d sample`（反汇编）、`objdump -d -M intel sample`（Intel 语法）、`objdump -h`（节表）、`objdump -f`（文件头/入口）
- `readelf`（ELF）：`readelf -s sample`（符号）、`readelf -S`（节）、`readelf -r`（重定位）
- Ghidra / IDA 的 Listing 视图（带地址与字节）
- 指令速查：felixcloutier.com/x86（x86/x64 指令与操作数说明）

## 操作步骤
1. 确认架构与语法：x86/x64 用 `-M intel` 更贴近主流逆向资料；ARM/MIPS 注意指令集与 Thumb 模式。
2. 识别函数序言/尾声：`push ebp; mov ebp,esp` / `sub esp, N` / `leave; ret`（x64 常见 `push rbp; mov rbp,rsp; sub rsp,N`）。无 frame pointer 的函数要按 rsp 偏移跟踪。
3. 判断调用约定（微软文档）：x86 常见 `__cdecl`（调用者清栈）、`__stdcall`（被调用者清栈）、`__fastcall`（前两个参数走 ECX/EDX）；x64 Windows 用 RCX/RDX/R8/R9 + 影子空间，Linux x64 用 RDI/RSI/RDX/RCX/R8/R9。
4. 跟踪数据流：从入口参数（寄存器/栈）出发，沿赋值与调用走；用交叉引用定位读写点。
5. 识别常见模式：循环（比较 + 条件跳转 + 自增）、字符串操作（`rep movsb`/`rep stosb`）、查表（基址 + 索引*4）、异或/移位（解密）。
6. 与伪代码对照：伪代码里的每个分支、调用、常量都能在反汇编里找到对应指令；找不到就说明伪代码失真。

## 判断依据
- 读懂判据：能说出函数的参数来源、返回值位置、循环终止条件与关键常量。
- 伪代码一致性判据：控制流与调用目标一一对应；不一致处记录为「反编译失真」。
- 调用约定判断判据：与清栈方式（`add esp,N` 出现在调用后还是 ret 前）及参数寄存器使用一致。

## 常见坑
- AT&T 与 Intel 语法混用导致操作数顺序读反（`mov a, b` 方向相反），先统一语法。
- x64 与 x86 的调用约定不同，套错会导致参数错位。
- 尾调用优化会让函数边界看起来「缺尾声」，别误判为函数结束。
- 编译器优化（内联、常量折叠、循环展开）会让代码与源码结构差别很大，按语义而非按源码形态阅读。
- 混淆样本里的花指令会破坏线性反汇编，需切到控制流视图或手工修正。
- 浮点/SIMD 指令（x87、SSE/AVX）用独立寄存器组与栈，别按通用寄存器规则推断。

## 术语对照
- 反汇编 = disassembly
- 调用约定 = calling convention
- 栈帧 = stack frame；帧指针 = frame pointer (EBP/RBP)
- 序言/尾声 = prologue / epilogue
- 尾调用 = tail call
- 花指令 = junk code / anti-disassembly
- 间接调用 = indirect call
