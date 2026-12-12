---
name: 工具链速查
description: 按任务类型速查常用逆向工具的安装方式、验证命令、许可与官方来源，避免重复检索。触发词：工具链、工具安装、许可证、哪个工具、reverse tools、速查。
tags: [工具链, 速查, 安装, 许可]
source: 
  - https://github.com/NationalSecurityAgency/ghidra
  - https://github.com/horsicq/Detect-It-Easy
  - https://github.com/upx/upx
  - https://git.x64dbg.cn/x64dbg/x64dbg
  - https://frida.re/docs/home/
  - https://github.com/skylot/jadx
  - https://github.com/icsharpcode/ILSpy
  - https://github.com/ReFirmLabs/binwalk
  - https://kaitai.io/
verified: 已核实（各工具官方仓库/官网的安装与许可信息）；版本号与依赖要求随时间变化，安装前以官方 release 为准
---

# 工具链速查

## 适用场景
- 搭建分析环境时快速确认「用什么、怎么装、怎么验证、什么许可」。
- 写自动化脚本时确认 CLI 名称与无头模式可用性。
- 不适用：需要具体命令参数细节时，转对应知识条目。

## 工具与命令
按任务分类（安装命令以官方文档为准）：

| 任务 | 工具 | 安装 | 验证 | 许可 |
|---|---|---|---|---|
| 查壳 | Detect It Easy | 官方 release 便携包；Kali `apt install detect-it-easy` | `diec --version` | MIT |
| 脱壳（压缩壳） | upx | `apt install upx-ucl` / `brew install upx` / 官方 release | `upx --version` | GPL + 特殊例外 |
| 调试（Windows） | x64dbg | 官方 release zip | 载入样本能单步 | GPLv3（插件例外） |
| 调试（Linux） | gdb | `apt install gdb` | `gdb --version` | GPLv3 |
| 反编译（全格式） | Ghidra | 官方 release + JDK | `analyzeHeadless -help` | Apache-2.0 |
| 反编译（商业） | IDA / IDA Free | 官网 | `idat --help` | 商业 / Free 非商业 |
| 命令行框架 | radare2 / rizin | 官方仓库或包管理器 | `r2 -v` | LGPL-3.0-or-later 等 |
| 插桩 | Frida | `pip install frida-tools` | `frida --version` | wxWindows 3.1 |
| Android | jadx / apktool | 官方 release / 包管理器 | `jadx --version` | Apache-2.0 |
| .NET | ilspycmd / de4dot | `dotnet tool install --global ilspycmd` | `ilspycmd --version` | MIT / GPL-3.0 |
| 固件 | binwalk | `apt install binwalk` / 官方仓库 | `binwalk --version` | MIT/Expat |
| 十六进制 | ImHex | 官方 release | 启动可打开文件 | GPL-2.0 |
| 格式描述 | Kaitai Struct | `pip install kaitaistruct` | `python3 -c "import kaitaistruct"` | MIT |
| 抓包 | Wireshark / tcpdump | 包管理器 | `tshark --version` | GPL |
| 包构造 | Scapy | `pip install scapy` | `python3 -c "import scapy"` | GPLv2 |

## 操作步骤
1. 明确任务类型（查壳 / 调试 / 反编译 / 插桩 / 平台专项 / 格式解析 / 抓包）。
2. 查上表确定首选与备选工具。
3. 按官方文档安装（不要用第三方打包的「一键版」，签名库与版本可能过期）。
4. 用「验证」列的命令确认可用，再开始分析。
5. 记录环境：工具版本、许可、来源 URL，写入分析记录，保证结论可复现。

## 判断依据
- 环境可用判据：验证命令成功输出，且能对测试样本完成最小任务（扫描/载入/解析）。
- 版本记录判据：每个工具的版本号与来源 URL 已记录。
- 许可合规判据：商业工具（IDA）确认授权范围，Free 版仅限非商业用途。

## 常见坑
- 包管理器里的版本通常落后于官方 release，签名库与功能可能缺失（如 DIE 签名库）。
- Java 依赖：Ghidra/jadx/apktool 都需要 Java 运行时，版本要求各工具不同。
- Windows 上把 GUI 工具当 CLI 用会卡住交互：确认无头/命令行入口（`diec`、`idat`、`analyzeHeadless`）。
- 许可证混淆：x64dbg 是 GPLv3 但插件例外；upx 是 GPL 但对压缩可执行文件有特殊例外；IDA Free 仅非商业用途。
- 工具链膨胀：先装主力工具（查壳 + 调试器 + 反编译器），其余按需添加。
- 自动化环境里 GUI 工具不可用，务必确认无头模式。

## 术语对照
- 无头模式 = headless mode
- 命令行界面 = CLI
- 签名库 = signature database
- 许可 = license
- 可复现 = reproducibility
