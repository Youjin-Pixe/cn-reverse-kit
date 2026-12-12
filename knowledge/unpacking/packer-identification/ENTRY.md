---
name: 查壳与脱壳识别
description: 拿到未知 PE/ELF 样本先判断是否加壳、壳名与版本、位数，再决定脱壳路径。触发词：查壳、加壳识别、壳名、UPX、packer、疑似加壳、熵高、导入表极小。
tags: [Windows, PE, Linux, ELF, DIE, PEiD, 查壳]
source: 
  - https://github.com/horsicq/Detect-It-Easy/blob/master/docs/RUN.md
  - https://www.kali.org/tools/detect-it-easy/
  - https://github.com/erocarrera/pefile
verified: 已核实（diec 命令行用法见 DIE 官方 RUN.md；pefile 为公开 PyPI 包）
---

# 查壳与脱壳识别

## 适用场景
- 拿到未知二进制，静态初勘出现「可读字符串极少 / 节名异常 / 导入表只有几个 API / 整体熵 > 7.0」时，先做壳识别再决定后续流程。
- 动态调试前需要区分「观察到的行为属于壳 stub 还是程序本体」。
- 前置条件：能读取样本文件本身（静态识别不需要执行样本，不需要沙箱）。

## 工具与命令
- Detect It Easy（跨平台，MIT）— 官方 release 便携包，CLI 名 `diec`，GUI 名 `die`
  - Windows: `diec.exe sample.exe`（GUI `die.exe`）
  - Linux: `diec sample.exe`（Kali/Debian 可 `apt install detect-it-easy`；仓库版签名库可能落后于官方 release）
  - macOS: 官方 release zip / `brew install --cask detect-it-easy`（需人工复核：cask 名称随版本可能变化）
  - 验证安装：`diec --version`
- PEiD 0.95（Windows 老牌，仅作 DIE 识别不出时的交叉验证；签名库需自行更新，来源需人工复核）
- binutils `objdump`（Linux/macOS 自带或 `apt install binutils`；Windows 可用 MinGW/WSL）
  - `objdump -h sample.exe` 列节表
  - `objdump -f sample.exe` 看入口地址
  - `objdump -p sample.exe` 看导入表
- `strings`（binutils）：`strings -n 6 sample.exe | head -30`
- Python `pefile`（PyPI，MIT）：`pip install pefile`，用于脚本化读节表 / EP / 导入表
- 熵计算：纯 Python 即可（见操作步骤 4），可选 `ent`、`binwalk -E`

## 操作步骤
1. 记录基线：文件大小、sha256、`file sample.exe`，保证后续每一步结论可回溯。
2. 签名库扫描：`diec sample.exe`，记录壳名 / 版本 / 编译器 / 入口点特征栏位。
3. 节名与节表检查：`objdump -h sample.exe | head -30`。关注 `UPX0`/`UPX1`、`.aspack`、`.adata`、`.petite`、`.vmp0`、`.themida`、以及全大写或随机名节。
4. 入口点位置与熵（Python 一次性脚本，Windows/Linux/macOS 通用）：
   ```python
   import math, collections, pefile
   pe = pefile.PE('sample.exe')
   ep = pe.OPTIONAL_HEADER.AddressOfEntryPoint
   for s in pe.sections:
       n = s.Name.rstrip(b'\x00').decode(errors='replace')
       va, vs = s.VirtualAddress, s.Misc_VirtualSize
       mark = ' <== EP' if va <= ep < va + vs else ''
       data = s.get_data()
       c = collections.Counter(data); ln = len(data) or 1
       h = -sum((v/ln) * math.log2(v/ln) for v in c.values())
       print(f'{n:10s} va={va:#x} vs={vs:#x} entropy={h:.3f}{mark}')
   ```
5. 导入表规模：`objdump -p sample.exe | grep -A6 'DLL Name' | head -20`，统计导入的 DLL 与 API 数量。
6. 入口指令形态：`objdump -d sample.exe | sed -n '1,20p'`，记录 EP 前 10~20 条指令（`pushad` / `push imm32; jmp` 等），供脱壳阶段定位 OEP。
7. 汇总结论：壳名 + 版本 + 位数 + EP 所在节 + 逐节熵 + 导入表规模 + 入口指令形态，写入分析记录。

## 判断依据
- **明确加壳**：DIE 给出壳名且版本可读；或四特征中命中 ≥3 项（节名异常、EP 指向非首节/可写节、节熵 > 7.0、导入表仅剩 `LoadLibrary`/`GetProcAddress` 级别）。
- **可疑/未知壳**：签名库报 Not found 但熵高、导入表极小 → 判定「未知壳」，走手动流程（ESP 定律 / 内存断点 / VirtualAlloc 追踪），不要当作无壳。
- **判为无壳**：签名库无命中 + EP 在首节代码段 + 导入表完整 + 可读字符串丰富，四项同时成立才下结论。
- 判定标准参考：整文件或单节熵 > 7.0 bits/byte 视为压缩/加密可疑（8 为理论上限），此阈值为社区通行经验值，非硬性标准。

## 常见坑
- 签名库不全导致漏报新壳/私有壳：DIE 报 Not found 不等于无壳，必须用四特征交叉判断。
- 壳伪装节名：把 `UPX0` 改成 `.text`，只看节名会误判；节名只能当线索。
- 壳套壳：识别为 UPX 且 `upx -d` 成功，解完仍需重跑本流程复核四特征，逐层循环。
- 壳名 ≠ 壳配置全开：DIE 报 VMProtect/Themida 时，是否启用虚拟化/反调试由构建选项决定，需结合 `.vmp0`/`.themida` 节与入口形态判断走简单壳还是强壳流程。
- 自动化脱壳工具对版本与位数敏感：识别阶段必须记录壳名 + 版本 + 位数，否则选错工具。
- 入口指令要在识别阶段就记下来，脱壳到一半再回头找 EP 会浪费大量时间。

## 术语对照
- 壳 / 保护壳 = packer / protector
- 查壳 = packer identification / packer detection
- 脱壳 = unpacking
- 入口点 / 原始入口点 = Entry Point (EP) / Original Entry Point (OEP)
- 节 / 节表 = section / section table
- 导入表 = import table (IAT = Import Address Table)
- 熵 = entropy
- 签名库 = signature database
- 压缩壳 = compression packer；虚拟化壳 = virtualization-based protector
