---
name: Windows 内核工具
description: Windows 内核态分析的常用工具与观测手段：驱动加载、进程/线程与模块观测、内核调试，以及分析时的权限与环境前提。触发词：内核、驱动、driver、WinDbg、kd、ETW、内核调试、rootkit 分析。
tags: [Windows, 内核, 驱动, WinDbg, 调试]
source: 
  - https://learn.microsoft.com/en-us/windows-hardware/drivers/kernel/
  - https://learn.microsoft.com/en-us/windows-hardware/drivers/debuggercmds/windbg-command-line-preview
  - https://learn.microsoft.com/en-us/windows/win32/etw/about-event-tracing
  - https://learn.microsoft.com/en-us/sysinternals/downloads/procmon
verified: 已核实（微软官方文档：内核驱动、WinDbg 命令行、ETW 概述、Sysinternals）；具体版本的内核调试配置（符号路径、调试端口）需人工复核
---

# Windows 内核工具

## 适用场景
- 目标是内核驱动（`.sys`）或涉及内核态行为的样本。
- 需要观测进程/线程/模块加载等系统级行为。
- 前置：需要管理员权限；内核调试通常需要两台机器或虚拟机 + 调试管道。

## 工具与命令
- WinDbg（微软官方，含内核调试）
  - 用户态：`windbg <file>` 或 attach；内核：`windbg -k com:pipe,port=\\.\pipe\dbg,baud=115200`（虚拟机串口调试，具体参数以官方文档为准，**需人工复核**）
  - 符号路径：`srv*C:\symbols*https://msdl.microsoft.com/download/symbols`（公开符号服务器）
  - 常用命令：`bp`、`bl`、`g`、`k`（调用栈）、`!process`、`lm`（模块）；完整命令集见官方文档
- Sysinternals：Process Monitor（文件/注册表/进程事件）、Process Explorer（进程与模块）、`driverquery`（Windows 自带，列出驱动）
- ETW（Event Tracing for Windows，官方文档）：`logman`、`tracelog`、`xperf`/`wpa`（Windows Performance Toolkit）
- 驱动分析静态：Ghidra / IDA（`.sys` 是 PE，按 PE 流程分析）；`dumpbin`（MSVC 工具，需人工复核）

## 操作步骤
1. 确认目标类型：用户态进程还是内核驱动（`.sys` / 服务项）。
2. 静态盘点驱动：按 PE 流程分析（节表、导入表、入口 `DriverEntry`、设备对象创建），见 `knowledge/decompilation/static-decompiler-selection`。
3. 观测系统行为：Process Monitor 过滤目标进程/驱动相关事件；`driverquery /v` 列出已加载驱动。
4. 内核调试（需要调试环境）：
   - 配置被调试机调试模式与调试管道/网络
   - 配置符号路径（公开符号服务器）
   - 连接后在模块加载时断下（`bp` 在驱动入口或用 `bu` 模块加载断点，语法以官方文档为准）
5. 采集证据：模块列表、调用栈、关键结构内容，记录到分析记录。
6. 验证：静态推断与动态观测对照，确认驱动行为与预期一致。

## 判断依据
- 驱动识别成立判据：静态分析确认 `DriverEntry` 与设备对象/IRP 处理函数，动态确认驱动已加载（`driverquery` / 调试器 `lm`）。
- 内核调试有效判据：能在目标驱动加载时断下并读到正确的模块与调用栈。
- 行为归因判据：观测事件能关联到具体驱动/模块，而不是笼统的系统行为。

## 常见坑
- 内核调试环境搭建复杂（串口/网络/虚拟机配置），参数需按官方文档与实际环境核对。
- 符号缺失会让调用栈不可读，务必配置符号路径。
- 调试内核会显著影响系统行为与时间类检测。
- 部分反分析/保护驱动会检测调试环境或阻止驱动加载。
- 驱动加载需要管理员权限与签名策略（测试签名模式），改动系统设置会影响环境可复现性。
- 内核态修改可能导致系统崩溃，所有实验在隔离虚拟机中进行。
- 用户态工具看不到内核态细节，反之亦然，注意观测层次。

## 术语对照
- 内核 = kernel；内核态 = kernel mode；用户态 = user mode
- 驱动 = driver / kernel module
- 入口 = DriverEntry
- 设备对象 = device object；IRP = I/O Request Packet
- 事件跟踪 = ETW (Event Tracing for Windows)
- 符号路径 = symbol path
- 调用栈 = call stack
