---
name: x64dbg 调试工作流
description: Windows 下用 x64dbg 载入、attach、单步、看栈与寄存器、下断点、dump 与 Scylla 修复的标准流程。触发词：x64dbg、x32dbg、Windows 调试、attach、单步、Scylla、dump。
tags: [Windows, x64dbg, 调试, Scylla]
source: 
  - https://help.x64dbg.com/en/latest/introduction/Commandline.html
  - https://git.x64dbg.cn/x64dbg/x64dbg/src/branch/master/README.md
  - https://github.com/NtQuery/Scylla
verified: 已核实（x64dbg 官方文档命令行页、官方仓库 README 的 GPLv3 许可声明）；图形界面菜单路径与快捷键随版本变化，需人工复核
---

# x64dbg 调试工作流

## 适用场景
- Windows 平台的 PE 调试：脱壳、定位校验逻辑、观察运行时数据。
- 需要 attach 到已在运行的进程时。
- 不适用：Linux/macOS 目标（用 gdb/lldb）；需要跨平台脚本化插桩时优先 Frida。

## 工具与命令
- x64dbg / x32dbg（GPLv3，插件不必遵守 GPLv3，除复制了 x64dbg 代码的情况）
  - 官方命令行（文档已核实）：
    - `x64dbg filename.exe` — 调试指定文件
    - `x64dbg -p PID` — attach 到进程
    - `x64dbg filename.exe cmdline` — 带命令行参数
    - `x64dbg filename.exe cmdline currentdir` — 带命令行与工作目录
- Scylla 插件（新版官方 release 已内置于 `plugins/`，独立版见 `NtQuery/Scylla`）
- ScyllaHide 插件（反调试隐藏，能力边界需人工复核）

## 操作步骤
1. 载入：`x64dbg sample.exe`，或启动后 attach：`x64dbg -p <PID>`。
2. 确认入口：停在 EP，记录模块基址（内存映射页）与 EP 绝对地址，后续 OEP/RVA 换算都以此为基准。
3. 建立导航：反汇编窗口看代码、寄存器窗口看现场、栈窗口看参数与返回地址、内存映射看区段属性。
4. 下断点（详见 `knowledge/debugging/breakpoint-techniques`），运行到目标位置。
5. 单步分析：单步进入/单步跳过（快捷键随版本与 keymap 变化，以 Help > Key Bindings 为准）。
6. 观察数据：对关键缓冲区下硬件访问断点，或在内存窗口跟随指针。
7. 转储与修复：`Plugins > Scylla` → Attach to process → 填 OEP → `IAT Autosearch` → `Get Imports` → `Dump` → `Fix Dump`。
8. 归档：导出断点列表、关键寄存器快照、模块基址与 OEP 偏移，写入分析记录。

## 判断依据
- 调试会话有效：能稳定停在 EP、模块列表完整、断点可命中。
- Scylla 修复成功判据：修复后的文件导入表可被反编译器完整解析（比「能运行」更可靠）。
- 若 `IAT Autosearch` 报找不到 IAT，优先怀疑 OEP 填错或样本仍处于壳/解密中间态。

## 常见坑
- OEP 填 VA 还是 RVA：不同 Scylla 版本与教程说法不一致（社区存在「填 VA」与「填 RVA」两派），以当前版本 UI 的提示与实测为准，**需人工复核**。
- attach 目标若已过初始化阶段，早期逻辑（TLS 回调、壳解密）无法观察到，需重启进程并用 spawn 方式载入。
- 大二进制 auto-analysis 与符号加载会明显拖慢启动，必要时关闭自动分析。
- ScyllaHide 只能覆盖常见反调试点，对自定义检测（时间差、硬件指纹）无效，不要当作万能开关。
- Windows 11 的 ASLR 与受保护进程（Protected Process Light）会限制 attach，需相应权限或设置。

## 术语对照
- 载入 = load；附加 = attach
- 单步进入 = step into；单步跳过 = step over；运行到返回 = step out
- 模块基址 = module base / image base
- 相对虚拟地址 = RVA (Relative Virtual Address)
- 内存映射 = memory map
- 转储 = dump
