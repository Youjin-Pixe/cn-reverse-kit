# Changelog

本文件记录 cn-reverse-kit 的版本变化。格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [1.0.0] - 2026-12-12

首个正式版本。

### 新增

- **知识条目 28 个**，覆盖 7 个分类：
  - 查壳与脱壳：`packer-identification`、`upx-unpack`、`packer-signature-cheatsheet`
  - 动态调试：`breakpoint-techniques`、`x64dbg-workflow`、`debugger-scripting`、`injection-methods`、`frida-instrumentation`
  - 静态分析：`static-decompiler-selection`、`decompile-output-reconstruction`、`disassembly-basics`、`symbol-recovery`、`apk-reverse`、`dotnet-reverse`、`js-deobfuscation`
  - 对抗与绕过：`anti-debug-countermeasures`、`anti-vm-detection`、`deobfuscation`
  - 补丁与修改：`binary-patching`、`patch-verification`
  - 协议与格式：`protocol-reverse-workflow`、`file-format-parsing`、`firmware-extraction`
  - 工具链：`toolchain-quickref`、`community-resources`、`hash-checksum-identification`、`credential-storage-locating`、`windows-kernel-tooling`
- **Agent 技能 3 个**：`identify-packer`、`static-decompile`、`anti-debug-bypass`
- **MCP server**（`mcp-server/`）：零依赖 stdio 实现，协议版本 `2025-06-18`，暴露 `search_tools`、`get_entry`、`list_methods`
- **数据索引**：`data/tools.json`（26 个工具）、`data/index.json`（28 个条目）
- **脚本**：`scripts/refresh.js`（重建索引 + 来源链接探测）、`scripts/check.js`（36 项一致性校验）
- **文档**：README（9 章节）、CONTRIBUTING、LICENSE（MIT）、`docs/assets/demo.gif`
- **协作设施**：CI 工作流、Issue 模板、PR 模板

### 核实状态

- 条目 frontmatter 的 `verified` 字段区分「已核实（附依据）」与「部分需人工复核（附原因）」。
- `node scripts/refresh.js --probe` 对 79 个来源 URL 做可达性探测，首发时全部可达。

[1.0.0]: https://github.com/Youjin-Pixe/cn-reverse-kit/releases/tag/v1.0.0
