---
name: 反调试对抗
description: 梳理 Windows 常见反调试手段的原理与识别方法（API 标志、PEB/NtGlobalFlag、进程堆标志、时间差、断点检测、调试寄存器、硬件/环境特征），以及分析时的观测与处理思路。触发词：反调试、anti-debug、IsDebuggerPresent、PEB、NtGlobalFlag、ScyllaHide、调试器检测。
tags: [Windows, 反调试, PEB, x64dbg, 分析]
source: 
  - https://evasions.checkpoint.com/src/Anti-Debug/techniques/debug-flags.html
  - https://learn.microsoft.com/en-us/windows/win32/api/debugapi/nf-debugapi-isdebuggerpresent
  - https://learn.microsoft.com/en-us/windows/win32/ProcThread/zwqueryinformationprocess
  - https://arxiv.org/abs/1811.01190
verified: 已核实（Check Point evasion 知识库的反调试标志章节、微软 IsDebuggerPresent 与 ZwQueryInformationProcess 官方文档、反调试综述论文）；具体绕过手法与部分常量数值需按样本实测，标注需人工复核
---

# 反调试对抗

## 适用场景
- 样本在调试器下行为异常（提前退出、崩溃、走入假分支）。
- 动态调试前的必做功课：先静态识别反调试点，再决定调试策略。
- 本条目是检测手段分类与观测方法索引，属于分析方法论。

## 工具与命令
- 静态定位：反编译器里搜索 `IsDebuggerPresent`、`CheckRemoteDebuggerPresent`、`NtQueryInformationProcess`、`OutputDebugString` 等导入；对 PEB 访问（`fs:[30h]` / `gs:[60h]`）与时间 API（`GetTickCount`、`QueryPerformanceCounter`、`rdtsc`）建立交叉引用清单
- 观测：x64dbg 对每个候选 API 下断点并记录命中顺序与返回值
- 缓解：ScyllaHide（x64dbg 插件）批量隐藏常见调试痕迹；能力边界需人工复核，对自定义检测无效
- 替代路径：Frida spawn 模式（早于主逻辑介入）、硬件断点替代软件断点（避免 `int3` 字节被检测）

## 操作步骤
1. 静态盘点：把以下类别的候选点全部列出来（地址 + 类别）：
   - **API 标志类**：`IsDebuggerPresent`（读 PEB.BeingDebugged）、`CheckRemoteDebuggerPresent`、`NtQueryInformationProcess`（`ProcessDebugPort`=7，见微软文档；`ProcessDebugObjectHandle`=30、`ProcessDebugFlags`=31 的数值来自 Windows 内部定义，**需人工复核**目标 SDK 头文件）
   - **结构标志类**：直接读 PEB.BeingDebugged（x86 `fs:[30h]`，x64 `gs:[60h]`）、PEB.NtGlobalFlag（调试时含 `FLG_HEAP_ENABLE_TAIL_CHECK` 等）、进程堆 `HeapFlags`/`ForceFlags`
   - **时间类**：`rdtsc`、`GetTickCount`、`QueryPerformanceCounter`、`GetSystemTimeAsFileTime` 的成对调用求差
   - **断点类**：扫描自身代码段的 `0xCC`、检查调试寄存器 DR0–DR3、调用 `NtGetContextThread`
   - **环境特征类**：进程名/窗口名（OllyDbg、x64dbg）、父进程、驱动/服务名、注册表项、虚拟机/沙箱特征
   - **异常类**：故意触发异常观察调试器是否接管（SEH/VEH 行为差异）
2. 按类别逐个下断点，记录命中顺序与返回值，得到「检测链」全貌。
3. 判断每个检测点的判定方式：是「检测即退出」还是「走入假分支」，后者更需要谨慎处理。
4. 选择处理层次（由轻到重）：① 只读观察（不改行为，记录返回值）；② 调试器插件批量缓解（ScyllaHide）；③ 对单个检测点做定点处理（改返回值 / 跳过判定分支）。
5. 每处理一处就重新运行验证，确认行为变化符合预期且未引入新异常。
6. 记录：每个检测点的地址、类别、判定方式、处理方式与验证结果。

## 判断依据
- 盘点完整判据：运行到主逻辑前，候选检测点全部命中或被明确排除（有断点命中记录或静态排除依据）。
- 处理有效判据：样本在调试器下能走到预期的主逻辑，且未出现新的崩溃或异常分支。
- 若处理某个检测点后行为无变化，说明它不是当前路径上的判定点，回到盘点阶段。

## 常见坑
- ScyllaHide 不是万能：只覆盖已知常见检测点，对时间差、硬件指纹、进程/窗口名、自定义校验无效。
- 只改一个检测点就以为搞定了：反调试通常成链（多个检测点串联），漏一个仍会失败。
- 软件断点本身会成为检测信号（`0xCC` 字节、DR 寄存器非零），必要时改用硬件断点。
- 时间差检测对调试器单步极其敏感，长时间停在断点会直接触发。
- PEB 偏移与 NtGlobalFlag 的具体值随 Windows 版本与位数变化，硬编码偏移容易出错（需人工复核目标环境）。
- 有些「反调试」其实是崩溃保护或环境检测（缺 DLL、缺驱动），误判会走弯路。
- 修改后的样本行为可能与原样本不一致，结论要标注「在处理过反调试的条件下得到」。

## 术语对照
- 反调试 = anti-debugging
- 进程环境块 = PEB (Process Environment Block)
- 调试标志 = debug flag（BeingDebugged / NtGlobalFlag）
- 调试端口 = debug port（ProcessDebugPort）
- 时间差检测 = timing-based detection
- 断点检测 = breakpoint detection
- 调试寄存器 = debug registers (DR0–DR7)
- 结构化异常处理 = SEH；向量化异常处理 = VEH
