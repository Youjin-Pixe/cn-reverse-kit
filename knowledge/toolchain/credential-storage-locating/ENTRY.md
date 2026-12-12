---
name: 配置与凭证存储定位
description: 定位程序中配置与凭证的存储位置与保护方式：硬编码常量、配置文件、注册表、数据库、密钥派生链。用于分析样本的数据流，属方法论索引。触发词：配置、凭证、硬编码、密钥、注册表、配置文件、存储定位。
tags: [配置, 凭证, 数据流, Windows, 分析]
source: 
  - https://learn.microsoft.com/en-us/windows/win32/SysInfo/predefined-keys
  - https://learn.microsoft.com/en-us/windows/win32/api/winreg/nf-winreg-regopenkeyexa
  - https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.protecteddata
verified: 已核实（微软官方文档：注册表根键、RegOpenKeyEx、DPAPI）；具体样本的存储位置必须实测，标注需人工复核
---

# 配置与凭证存储定位

## 适用场景
- 分析样本时需要找到「配置/凭证从哪来、怎么保护」。
- 判断数据流：硬编码 → 派生 → 存储 → 使用。
- 本条目是定位方法索引，不提供针对具体产品的凭证提取成品。

## 工具与命令
- 静态：`strings -n 6`、反编译器中的字符串与常量搜索、资源段查看（PE `.rsrc`）、`objdump -s -j .rdata`
- 动态观测：Process Monitor（注册表/文件访问）、x64dbg 对 `RegOpenKeyEx`/`RegQueryValueEx`/`CreateFile`/`ReadFile` 下断
- Windows 存储：注册表（`HKEY_CURRENT_USER` / `HKEY_LOCAL_MACHINE`，官方文档）、凭据管理器、DPAPI 保护的数据（`CryptProtectData`/`CryptUnprotectData`，官方文档）
- 跨平台：`%APPDATA%`、`%LOCALAPPDATA%`、`.config/`、SQLite 数据库、plist（macOS）、SharedPreferences（Android）

## 操作步骤
1. 从使用点倒推：找到「使用凭证的函数」（网络请求、加密调用、登录校验），看它的参数从哪来。
2. 追踪数据流：沿着赋值与调用向上回溯到源头，区分三类来源：
   - **硬编码**：字符串/字节数组常量在 `.rdata`/`.data` 或资源段
   - **配置文件**：INI/JSON/XML/二进制配置，路径常在代码里以字符串出现
   - **系统存储**：注册表、凭据管理器、DPAPI 保护块
3. 确认保护方式：明文 / 编码（base64/hex）/ 加密（找密钥来源）/ 系统保护（DPAPI、Keychain）
4. 动态确认：对读取 API 下断点，记录实际路径、键名与返回内容，验证静态推断。
5. 记录：来源类型、路径/键名、保护方式、证据（断点命中与返回值）。

## 判断依据
- 定位成立判据：动态断点命中读取 API，且返回内容与静态推断的存储位置一致。
- 保护方式判断判据：能说明密钥从哪来（硬编码 / 派生 / 系统保护），而不是只看到密文。
- 无法确认来源时标「未知」，不要用猜测填充。

## 常见坑
- 字符串可能是日志或错误提示，不是实际使用的凭证；必须验证引用点。
- 凭证可能分散在多处（配置 + 派生 + 运行时），只找到一处不代表完整。
- 系统保护（DPAPI/Keychain）与用户态加密的边界要分清，前者依赖登录会话。
- 运行时才解密的凭证在静态里看不到，需要动态观察。
- 分析记录避免不必要地复制原始凭证内容，按需脱敏。
- 注册表路径与文件路径随版本变化，硬编码的路径清单容易过时。

## 术语对照
- 硬编码 = hardcoded
- 配置文件 = configuration file
- 注册表 = Windows Registry
- 数据保护 API = DPAPI (Data Protection API)
- 凭据管理器 = Credential Manager
- 密钥派生 = key derivation (KDF)
- 数据流 = data flow
