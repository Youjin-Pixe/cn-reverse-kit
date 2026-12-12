---
name: 反编译产物重建
description: 把反编译伪代码整理成可读、可编译的近似源码：函数边界修正、类型与结构体恢复、重命名、常量还原与导出验证。触发词：反编译产物、重建源码、结构体恢复、重命名、伪代码整理。
tags: [跨平台, Ghidra, IDA, 重建, 类型恢复]
source: 
  - https://github.com/NationalSecurityAgency/ghidra/blob/master/Ghidra/Features/Base/src/main/help/help/topics/HeadlessAnalyzer/HeadlessAnalyzer.htm
  - https://docs.hex-rays.com/licenses/apache-license-for-ghidra
verified: 部分需人工复核：各工具的导出菜单与脚本 API 随版本变化，具体操作以目标版本界面/文档为准
---

# 反编译产物重建

## 适用场景
- 已有可读的伪代码，但变量全是 `v12`/`a1`、结构体是裸偏移、函数被错误拆分。
- 需要把关键算法抽出来单独验证（例如算法还原、协议编解码复现）。
- 不适用：期望还原出与原始源码等价的可编译工程——反编译产物只是近似。

## 工具与命令
- Ghidra：Data Type Manager 建结构体；Decompiler 中重命名变量；`File > Export Program` 选 `C/C++` 导出反编译结果
- IDA：反编译视图重命名与改类型；`File > Produce file` 系列导出
- 辅助：`readelf` / `objdump` / `nm`（binutils）读取符号与节信息；`strings` 提取常量字符串

## 操作步骤
1. 修正函数边界：对照 Listing 与真实字节，手工修正被错误拆分/合并的函数（尾调用、无 frame pointer、手写汇编是常见原因）。
2. 恢复类型与结构体：把重复出现的「基址 + 固定偏移」访问整理成结构体字段，定义后类型传播会改善所有引用点。
3. 重命名：先重命名高价值符号（入口、校验、加密、协议编解码），再批量处理其余；命名规则保持一致便于复查。
4. 还原常量与字符串：对异或/加解密循环，用脚本计算真实值后写成常量或注释。
5. 导出：整程序导出 C/C++，或只导出关键函数；导出后核对函数地址注释与原始 Listing 是否对应。
6. 独立验证：把关键算法抽成独立小程序与原程序对拍（相同输入比输出），这是判断还原是否正确的最可靠方式。

## 判断依据
- 重建可信判据：关键算法在独立实现中与原程序对拍结果一致。
- 可读性判据：关键函数无需再看反汇编即可理解数据流；结构体字段访问不再出现裸偏移。
- 边界修正判据：修正后的函数调用关系与交叉引用统计自洽。

## 常见坑
- 反编译产物不等于原始源码：变量名与类型是推断结果，编译器优化会改变结构，关键逻辑必须对照反汇编验证。
- 修边界前不核对原始字节，容易把正确的函数改错。
- 批量重命名脚本直接在原数据库跑，改错难回滚：先只读验证，再在副本上批量操作。
- 导出 C/C++ 得到的代码通常不能直接编译，别把它当交付源码。
- 混淆样本的伪代码可能整体失真，先做反混淆（见 `knowledge/anti-debug/` 与混淆相关条目）再重建。

## 术语对照
- 结构体恢复 = structure recovery
- 重命名 = renaming
- 类型推断 = type inference
- 对拍 = differential testing / cross-checking
- 反混淆 = deobfuscation
