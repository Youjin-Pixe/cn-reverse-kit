---
name: 调试器脚本与自动化
description: 把重复的调试动作脚本化：x64dbg 命令脚本、gdb Python、WinDbg 脚本与 Frida 脚本的选型与写法。触发词：调试脚本、x64dbg 脚本、gdb python、自动化调试、批处理。
tags: [Windows, Linux, x64dbg, gdb, Frida, 自动化]
source: 
  - https://help.x64dbg.com/en/latest/introduction/Commandline.html
  - https://sourceware.org/gdb/current/onlinedocs/gdb.html/Python-API.html
  - https://frida.re/docs/frida-core/
verified: 已核实（gdb 官方 Python API 章节、Frida 官方文档、x64dbg 命令行文档）；x64dbg 脚本文件的具体语法细节需人工复核
---

# 调试器脚本与自动化

## 适用场景
- 同一动作要重复多次（批量样本、反复验证同一断点逻辑）。
- 需要把调试过程固化成可复现的步骤，避免手工操作不可回放。
- 不适用：一次性探索性分析，直接手工操作更快。

## 工具与命令
- x64dbg：命令脚本与插件 API（脚本文件加载方式与语法细节需人工复核，以官方 wiki 为准）
- gdb Python API（官方文档已核实）：`gdb.execute()`、`gdb.parse_and_eval()`、`gdb.selected_inferior().read_memory()`、`gdb.post_event()`；扩展用 `python <file.py>` 或 `source <file>` 加载
- WinDbg 脚本：`$$<script` 批处理、`~*e` 扩展命令、`dx` 表达式（语法细节需人工复核）
- Frida（wxWindows 许可）：`frida -U -f <pkg> -l script.js`、`frida-trace -U -n <name> -m "*[Class *]"`（CLI 用法见 Frida 官方文档与社区速查表）

## 操作步骤
1. 先手工跑通一遍流程，把每步的动作与判据写下来。
2. 选脚本载体：只做断点/读写内存 → gdb Python 或 x64dbg 命令脚本；需要 hook 函数并改参数 → Frida；需要批量跑多个样本 → 外部驱动脚本（Python `subprocess`）循环调用无头模式。
3. 写最小脚本：只做一件事，打印结果验证，再逐步加功能。
4. 加保护：读写内存前先校验地址范围与权限；写操作先在副本或只读验证后再放开。
5. 固化：脚本与样本 sha256、分析记录一起归档，保证可复现。

## 判断依据
- 脚本可复现判据：同一脚本对同一份样本（相同 sha256）重复执行，得到相同的断点命中序列与寄存器快照。
- 脚本失败时能定位到具体步骤（打印每步的地址与关键寄存器），而不是静默产出空结果。

## 常见坑
- 写内存的脚本直接在原样本/原进程上跑，改坏后无法回滚：先只读验证，再在副本上写。
- gdb Python 与系统 Python 环境不同，第三方包不一定可导入。
- x64dbg 脚本语法与版本绑定，跨版本迁移需重新核对。
- Frida 版本必须与 frida-server 版本匹配，否则 attach 失败或行为异常。
- 批处理脚本吞掉错误：每个样本单独 try/except 并记录失败原因，不要让一个坏样本中断全量。

## 术语对照
- 脚本化 = scripting
- 无头模式 = headless mode
- 插桩 = instrumentation
- 只读验证 = read-only verification
- 复现 = reproducibility
