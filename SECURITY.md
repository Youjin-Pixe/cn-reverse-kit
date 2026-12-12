# Security Policy

## 范围

cn-reverse-kit 是公开的方法论索引仓库：Markdown 知识条目、工具索引 JSON、Agent 技能定义、零依赖 MCP server 与两个 Node.js 校验脚本。仓库不包含可执行载荷、密钥或针对具体目标的绕过成品。

## 报告方式

发现以下问题请通过 [私有安全公告](https://github.com/Youjin-Pixe/cn-reverse-kit/security/advisories/new) 提交，不要开公开 Issue：

- MCP server 中的代码执行、路径穿越、任意文件读写
- `scripts/refresh.js` 链接探测中的 SSRF 风险（探测目标来自仓库内的 URL 列表，若外部 PR 能注入任意 URL 需要评估）
- 仓库内容中被误收录的敏感信息（真实凭证、私有地址、可利用的成品）

提交时请包含：受影响文件与行号、复现步骤、影响评估。期望 7 天内给出首次回复。

## 使用者注意

- `data/tools.json` 与各条目中的命令来自公开工具文档。执行前请自行核对目标工具版本，标注「需人工复核」的内容不要直接照抄。
- MCP server 通过 stdio 读取仓库内文件并返回内容，不会执行仓库外的代码，也不会发起网络请求（`scripts/refresh.js --probe` 才会联网，且只请求仓库内记录的 URL）。
- 本仓库提供的分析方法仅用于授权范围内的分析工作。
