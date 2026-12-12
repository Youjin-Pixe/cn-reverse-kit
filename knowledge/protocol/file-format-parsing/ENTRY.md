---
name: 文件格式解析
description: 解析未知二进制文件格式：魔数定位、结构推断（定长头/变长记录/索引表）、Kaitai Struct 描述与解析器实现、以及交叉验证。触发词：文件格式、格式解析、二进制格式、结构推断、Kaitai、010 Editor 模板。
tags: [二进制, 文件格式, 解析, Kaitai, 工具]
source: 
  - https://kaitai.io/
  - https://github.com/kaitai-io/kaitai_struct
  - https://doc.kaitai.io/
  - https://github.com/WerWolv/ImHex
verified: 已核实（Kaitai Struct 官方文档与仓库、ImHex 仓库 GPL-2.0 许可）；具体格式字段必须基于实际样本实测
---

# 文件格式解析

## 适用场景
- 拿到未知二进制文件（配置、存档、日志、私有数据文件），需要还原结构。
- 需要为某个格式写可复用的解析器（分析工具、导入器）。
- 前置：有多个同类样本用于对比差异（单个样本无法区分常量与变量）。

## 工具与命令
- Kaitai Struct（MIT）：用 `.ksy` 描述文件格式，自动生成 Python/C++/Java 等解析器
  - 语法与示例见官方文档 doc.kaitai.io
  - 运行时：`pip install kaitaistruct`（PyPI，MIT）
- ImHex（GPL-2.0）：十六进制编辑器 + 模式语言，支持数据高亮与结构视图
- 010 Editor（商业）：二进制模板
- 辅助：`file`（libmagic）、`binwalk`（固件/嵌入数据扫描，见 `knowledge/protocol/firmware-extraction`）、`xxd`/`hexdump`

## 操作步骤
1. 样本准备：至少 2–3 个同类样本（含差异），并用 `file`/`binwalk` 排除已知格式。
2. 定位魔数与头：找出文件开头固定字节串；在多个样本间对比确定常量字段。
3. 推断结构层次：
   - 定长头（magic / version / count / 偏移表）
   - 变长记录（长度前缀或分隔符）
   - 索引/偏移表（指向后续数据区，注意字节序与对齐）
4. 写描述：先用 Kaitai `.ksy` 描述结构（`seq`、`instances`、条件 `if`、重复 `repeat`），生成解析器验证；描述文件本身就是可交付文档。
5. 交叉验证：解析结果与样本的实际内容一致性检查（长度自洽、偏移不越界、枚举值在已知集合内）。
6. 异常样本：保留无法解析的样本，标注为「未覆盖分支」，不要强行套结构。

## 判断依据
- 解析正确判据：解析器对全部样本无越界、无未解析残留字节，且字段语义与实际内容一致。
- 结构推断可靠判据：字段取值在多个样本上呈现可解释的规律（版本号、计数、长度自洽）。
- 无法确定的字段标注为「未知」，不要编造语义。

## 常见坑
- 单一标本网不住变量字段：必须多样本对比。
- 字节序与对齐判断错误会让整片字段错位，先确认 magic 的字节序。
- 偏移表可能相对文件头或相对某个基址，两种都要试。
- 压缩/加密块会让结构推断停滞，先识别是否有压缩魔数。
- 格式版本差异：同一格式不同版本字段可能增删，解析器要按版本分支。
- 不要用「看起来像」来命名字段，命名依据写进注释。
- 解析器必须做边界检查，畸形样本会触发越界读取。

## 术语对照
- 文件格式 = file format
- 魔数 = magic number / file signature
- 字节序 = endianness
- 对齐 = alignment
- 偏移表 = offset table；索引 = index
- 长度前缀 = length prefix
- 结构描述 = structure description (.ksy)
