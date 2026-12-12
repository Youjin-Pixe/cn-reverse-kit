---
name: Frida 动态插桩用法
description: Frida 的核心命令行用法：枚举进程、attach/spawn、hook 导出函数与 Objective-C/Java 方法、trace，以及版本匹配与常见失败排查。触发词：Frida、hook、插桩、frida-trace、frida-ps、spawn。
tags: [跨平台, Frida, hook, 插桩, Android, iOS]
source: 
  - https://frida.re/docs/home/
  - https://frida.re/docs/frida-core/
  - https://pypi.org/project/frida-tools/
verified: 已核实（Frida 官方文档与 frida-tools PyPI 页面，许可为 wxWindows Library Licence 3.1）；Android/iOS 端 frida-server 的部署细节随系统版本变化，需人工复核
---

# Frida 动态插桩用法

## 适用场景
- 需要在不修改目标文件的前提下 hook 函数、观察参数与返回值。
- 需要 spawn 模式在程序初始化阶段（早于反调试/解密逻辑）介入。
- 不适用：目标强校验自身内存完整性且 hook 会破坏校验的场景（此时优先考虑硬件断点或只读观察）。

## 工具与命令
- 安装：`pip install frida-tools`（含 `frida`、`frida-ps`、`frida-trace` 等 CLI；PyPI 页面标注许可为 wxWindows Library Licence 3.1）
- 验证：`frida --version`（宿主端版本是唯一基准，frida-server 必须与之一致）
- 核心 CLI（官方文档与社区速查表一致）：
  - `frida-ps -U` — 列出 USB 设备上的进程；`frida-ps -Ua` — 列出应用
  - `frida -U -n <AppName> -e "<js>"` — attach 并执行脚本
  - `frida -U -f <bundle-id> -l script.js` — spawn 并注入
  - `frida-trace -U -n <AppName> -m "*[ClassName *]"` — trace Objective-C 方法
- Android 端：`adb shell getprop ro.product.cpu.abi` 确认 ABI 后部署对应 `frida-server-<ver>-android-<abi>`（需 root；部署细节需人工复核）

## 操作步骤
1. 确认宿主与 server 版本一致：`frida --version` 对比设备端 server 版本。
2. 枚举目标：`frida-ps -U`（或 `-Ua` 看应用标识）。
3. 写最小 hook 脚本，验证能挂上：
   ```javascript
   Java.perform(function () {
     var MainActivity = Java.use('com.example.app.MainActivity');
     MainActivity.onCreate.implementation = function (bundle) {
       console.log('[+] onCreate called');
       return this.onCreate(bundle);
     };
   });
   ```
   Native 层：
   ```javascript
   var open = Module.getExportByName('libc.so', 'open');
   Interceptor.attach(open, {
     onEnter: function (args) { console.log('[open]', args[0].readCString()); },
     onLeave: function (retval) { console.log('  -> ', retval.toInt32()); }
   });
   ```
4. 选择 spawn 或 attach：需要覆盖初始化逻辑用 `frida -U -f <pkg> -l script.js`；只需观察运行时用 attach。
5. 用 `frida-trace` 快速生成方法级 trace，再把感兴趣的 hook 固化到正式脚本。
6. 记录：脚本、目标版本、frida 版本、hook 命中日志。

## 判断依据
- 插桩生效判据：脚本加载无异常，hook 命中日志出现且参数与预期一致。
- 宿主与服务端版本不一致时典型表现是 attach 失败或脚本加载即报错，先对齐版本再排查其他问题。

## 常见坑
- 版本不匹配：宿主 frida 与设备 frida-server 版本必须一致，这是最常见的失败原因。
- `frida-ps -U` 能列出进程不代表 server 正常，server 崩溃/权限不足时行为可能具有误导性（需人工复核具体表现）。
- 目标进程的反 Frida 检测（扫描内存中的 frida 特征串、检测 server 端口）会导致 attach 后立即退出。
- hook 改写函数入口会破坏自校验或内联优化，必要时改用只读观察或硬件断点。
- Android 端 ABI 选错（arm64-v8a vs armeabi-v7a）会导致 server 无法启动。
- spawn 模式下脚本注入时机与目标初始化顺序相关，需要在脚本里等待模块加载（`Module.load` / 轮询）。

## 术语对照
- 插桩 = instrumentation
- 附加 = attach；启动并注入 = spawn
- 导出符号 = exported symbol
- 方法追踪 = trace
- 内存读写 = memory read/write
- 钩子 = hook
