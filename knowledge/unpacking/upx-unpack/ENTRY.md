---
name: UPX 压缩壳脱壳
description: 识别为 UPX/ASPack/FSG 等压缩壳后的脱壳流程：官方解包优先，失败走 ESP 定律与内存断点，最后 Scylla 修 IAT。触发词：脱壳、unpack、UPX、ESP 定律、OEP、Scylla、IAT 修复。
tags: [Windows, PE, UPX, x64dbg, Scylla, 脱壳]
source: 
  - https://github.com/upx/upx
  - https://github.com/NtQuery/Scylla
  - https://help.x64dbg.com/en/latest/introduction/Commandline.html
  - https://www.52pojie.cn/thread-2004344-1-1.html
verified: 已核实（upx/Scylla 仓库与 x64dbg 官方命令行文档）；Scylla 的 OEP 字段填 VA 还是 RVA 在不同版本/教程中不一致，标注需人工复核
---

# UPX 压缩壳脱壳

## 适用场景
- 前置：已按 `knowledge/unpacking/packer-identification` 判定为压缩壳（UPX/ASPack/FSG 等），并记录了壳名、版本、位数与 EP 入口指令形态。
- 目标：得到导入表完整、可被反编译器正常解析的脱壳样本。
- 不适用：虚拟化强壳（VMProtect / Themida）——入口直接进 VM dispatcher，无 pushad/popad 周期。

## 工具与命令
- UPX 官方工具（GPL + 特殊例外，见 LICENSE 说明）
  - Linux: `apt install upx-ucl`；macOS: `brew install upx`；Windows: 官方 release zip
  - 验证：`upx --version`
  - 解包：`upx -d sample.exe -o unpacked.exe`
- x64dbg（Windows，GPLv3）— 命令行：`x64dbg sample.exe`、`x64dbg -p <PID>`（attach）
- Scylla（x64dbg 官方 release 已内置插件，独立版见 `NtQuery/Scylla`）— IAT 搜索与 dump 修复
- ImpREC（Windows 老工具，来源与可用性需人工复核）— Scylla 的替代
- Linux/Wine 路径：`gdb`（`apt install gdb`）+ `gcore`（gdb 自带），`wine sample.exe` 后 `gdb -p <pid>` 直接操作 Wine 进程

## 操作步骤
1. 记录脱壳基线五件套：sha256、PE timestamp、EP RVA、节哈希、导入表规模。
2. 先试官方解包：
   ```sh
   upx -d sample.exe -o unpacked.exe
   file unpacked.exe
   sha256sum unpacked.exe
   ```
   失败（版本不兼容 / 被二次加壳 / 自校验）则进入第 3 步。
3. ESP 定律定位 OEP（仅当 EP 确为 `pushad` 起始时使用）：
   - x64dbg：停在 EP → 单步执行 `pushad` → 记录执行后的 ESP → 对 ESP 所指地址下硬件访问断点 → 运行 → 断在 `popad` 之后，其后 `jmp` 的目标即 OEP。
   - gdb（Wine 进程）：
     ```
     (gdb) starti
     (gdb) si
     (gdb) awatch *(int*)$esp
     (gdb) continue
     ```
4. ESP 定律不适用（无 pushad、多阶段解密）时改用内存断点法：`bp VirtualAlloc`，对解压目标区域下访问/执行断点，控制流落到解密完成的真实代码时停住。
5. 解密完成后转储：x64dbg `Plugins > Scylla` → Attach → 填 OEP → `Dump`；Linux/Wine 用 `gcore -o out <pid>`。
6. IAT 修复：Scylla `IAT Autosearch` → `Get Imports`（逐条核对 API 解析是否正确）→ `Fix Dump` → 得到 `unpacked_fixed.exe`。
7. 验证：重新跑一遍壳识别四特征（PE 头/节名/熵/导入表），再用反编译器打开确认导入表可解析；行为验证在沙箱内进行。

## 判断依据
- 脱壳成功判据不是「不崩溃」，而是四要素同时正常：PE 头（EP 位置与节表结构）、节名（无壳节特征）、逐节熵（无 7.0+ 高熵节）、导入表（规模正常、非仅剩 `GetProcAddress` 动态调用）。
- OEP 处应出现真实代码特征：函数序言（`push ebp; mov ebp,esp`）+ 后续密集的正常 API 引用。
- 转储产物能通过反编译器完整解析导入表，是比「能运行」更可靠的判据。

## 常见坑
- 转储过早：壳未解密完成就 dump，拿到的是壳初始状态，反编译只见压缩数据。
- IAT 不修：反编译里全是 `GetProcAddress` 动态调用，导入表解析失败。
- Scylla 报 `IAT not found at OEP`：OEP 填错，回调试器重新确认（社区教程对 OEP 填 VA 还是 RVA 说法不一，以当前 Scylla 版本 UI 提示为准，**需人工复核**）。
- 双重压缩壳：ESP 定律要跟到最后一层 `popad`/`jmp`，别在过渡跳转处早停。
- 按 `FF 25` 二进制搜 IAT 不可靠：很多程序直接 `CALL [addr]`；用调试器的「查找所有模块间调用」定位真实调用点再反推 IAT 起址。
- dump 后 PE 头字段未修（`SizeOfImage` / `NumberOfSections` / `SizeOfHeaders` / 节对齐）导致加载失败，用 pefile 逐项核对修正。
- 转储后崩溃 ≠ 脱壳失败：还可能缺 TLS 回调、重定位表、异常目录、Load Config，需逐项补齐。
- Wine 下失败常常是环境问题（缺 API、壳的反虚拟化检测），确认后直接转 Windows VM，不在 Wine 里反复折腾。

## 术语对照
- 压缩壳 = compression packer
- ESP 定律 = ESP law（利用入口 pushad 保存现场、popad 恢复现场定位 OEP 的技巧）
- 原始入口点 = OEP (Original Entry Point)
- 硬件断点 = hardware breakpoint；内存断点 = memory breakpoint
- 转储 = dump / memory dump
- 导入表修复 = IAT reconstruction / import table fixing
- 自校验 = self-integrity check (CRC/checksum)
