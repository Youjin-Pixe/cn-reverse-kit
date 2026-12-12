---
name: 注入方法分类
description: 按实现原理梳理进程内代码注入的常见类别（远程线程、APC、线程劫持、手动映射、DLL 劫持等）与各自的观测点，用于分析样本行为与理解加载器结构。触发词：注入、DLL 注入、CreateRemoteThread、APC、手动映射、loader、投放器。
tags: [Windows, 注入, 进程, 分析]
source: 
  - https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-createremotethread
  - https://learn.microsoft.com/en-us/windows/win32/sync/asynchronous-procedure-calls
  - https://github.com/erocarrera/pefile
verified: 已核实（CreateRemoteThread 与 APC 的微软官方 API 文档）；手动映射/DLL 劫持的细节来自公开技术资料，标注需人工复核
---

# 注入方法分类

## 适用场景
- 分析带注入行为的样本：需要先判断它用的是哪一类注入，再决定观察点（API 断点、内存区域、线程行为）。
- 理解 loader/dropper 结构时作为分类框架。
- 本条目是方法论分类与观测点说明，不提供针对具体目标的注入成品。

## 工具与命令
- 观察用工具：
  - x64dbg（attach 目标进程，下 API 断点）
  - API Monitor / Process Monitor（Sysinternals）— 观测文件/注册表/进程/线程行为（需人工复核具体版本的过滤语法）
  - Frida（hook 关键 API 记录参数）
- 关键 API（微软官方文档）：
  - `CreateRemoteThread` / `NtCreateThreadEx`
  - `VirtualAllocEx`、`WriteProcessMemory`
  - `QueueUserAPC` / `NtQueueApcThread`
  - `OpenProcess`（权限位决定后续能否写内存）

## 操作步骤
1. 采集行为证据：进程/线程创建记录、跨进程内存写入、异常内存区域（可执行且非映像映射）。
2. 按特征归类：

   | 类别 | 典型 API / 特征 | 观测点 |
   |---|---|---|
   | 远程线程注入 | `OpenProcess` + `VirtualAllocEx` + `WriteProcessMemory` + `CreateRemoteThread` | 目标进程新增线程，起点在非映像可执行区 |
   | APC 注入 | `QueueUserAPC` / `NtQueueApcThread`，常配合可警告等待状态线程 | 目标线程在 alertable 等待时执行注入代码 |
   | 线程劫持 | `SuspendThread` + `GetThreadContext`/`SetThreadContext` | 线程上下文 RIP 被改写 |
   | 手动映射（Manual Mapping） | 不走 `LoadLibrary`，自行解析 PE 头、节、重定位、导入表 | 内存中出现无模块记录的可执行映像 |
   | DLL 劫持 / 侧加载 | 利用搜索顺序加载同目录 DLL | 模块列表出现非预期路径的 DLL |
   | 反射式加载 | 内存中直接解析 PE 并执行，无磁盘落地 | 无对应文件，但存在完整 PE 结构 |

3. 对照类别下断点验证（见 `knowledge/debugging/breakpoint-techniques`）。
4. 记录：注入类别、关键 API 调用序列、目标内存区域地址与属性、线程起点地址。

## 判断依据
- 归类成立判据：至少命中「关键 API 序列 + 内存/线程侧证据」两项，而不是只凭单个 API 调用（很多正常程序也调用 `VirtualAllocEx`）。
- 手动映射/反射式加载的判据：目标进程内存中存在完整 PE 结构（`MZ`/`PE\0\0`）但模块列表中没有对应项。

## 常见坑
- 单个 API 不构成证据：`VirtualAllocEx`、`WriteProcessMemory` 在正常软件（调试器、杀软、浏览器沙箱）中广泛使用。
- 权限位差异：`OpenProcess` 请求的访问权限决定后续能做什么，只看是否成功会漏掉关键信息。
- APC 注入依赖目标线程进入 alertable 等待，若线程不休眠则注入代码长期不执行，静态观察不到行为。
- 手动映射的样本常常抹掉 PE 头，需要按节对齐与内存属性推断，不能只看 `MZ` 魔数。
- 现代系统防护（CFG、ACG、签名校验、EDR）会改变可用的注入路径，样本实际行为可能与文档化的经典流程不同。

## 术语对照
- 注入 = injection
- 远程线程 = remote thread
- 异步过程调用 = APC (Asynchronous Procedure Call)
- 线程劫持 = thread hijacking
- 手动映射 = manual mapping
- 反射式加载 = reflective loading
- DLL 劫持 = DLL hijacking；侧加载 = side-loading
- 加载器 = loader；投放器 = dropper
