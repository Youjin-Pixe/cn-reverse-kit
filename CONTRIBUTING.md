# Contributing

## 新增一个知识条目

1. 选分类目录（`unpacking` / `debugging` / `decompilation` / `anti-debug` / `patching` / `protocol` / `toolchain`）。
2. 复制模板：
   ```bash
   cp -r knowledge/_TEMPLATE knowledge/<分类>/<slug>
   ```
3. 填写 `knowledge/<分类>/<slug>/ENTRY.md`，六个章节全部写满，frontmatter 五字段齐全：
   - `name`：中文条目名
   - `description`：一句话说明 + 触发词（AI 靠它路由）
   - `tags`：平台/工具/场景标签
   - `source`：来源 URL，可多个（YAML 列表）
   - `verified`：`已核实（依据）` 或 `部分需人工复核（原因）`
4. 在 `README.md` 的 Collection 对应分组里加一行，格式：
   ```markdown
   - **条目名** — 一句话用途（`knowledge/<分类>/<slug>/ENTRY.md`）
   ```
5. 运行校验：
   ```bash
   node scripts/refresh.js
   node scripts/check.js
   ```

## 新增一个技能

1. 新建 `skills/<技能名>/SKILL.md`，frontmatter 只写 `name` 与 `description`（含触发词）。
2. 正文只写：何时使用、权威内容位置（相对链接到 `knowledge/` 条目）、执行顺序、结论纪律、边界。
3. 不要在 `SKILL.md` 里重复技术内容，避免与条目不一致。
4. 运行 `node scripts/check.js`，它会校验所有 `../../knowledge/...` 引用是否存在。

## PR 检查项

- [ ] 无待办注释标记与「占位」字样残留（`node scripts/check.js` 会扫描）
- [ ] 每条命令标注了平台；版本相关行为注明了适用范围
- [ ] 拿不准的内容写「需人工复核」并附来源 URL，没有编造命令或输出
- [ ] frontmatter 五字段齐全，`source` 为可访问的 URL
- [ ] README Collection 行与目录一一对应（`node scripts/check.js` 通过）
- [ ] 不包含针对具体目标的攻击载荷、密钥生成、授权绕过成品
- [ ] `node mcp-server/index.js --selftest` 全部 PASS（涉及工具索引变更时）
- [ ] CI 通过（[.github/workflows/ci.yml](.github/workflows/ci.yml)）

## CI

每次 push 到 `main` 与每个 PR 都会跑 CI（Node.js 20）：

| 步骤 | 命令 | 失败是否阻断 |
|---|---|---|
| MCP server 自测 | `node mcp-server/index.js --selftest` | 是 |
| 仓库一致性校验 | `node scripts/check.js` | 是 |
| 索引可重建性 | `node scripts/refresh.js` | 是 |
| 来源链接探测 | `node scripts/refresh.js --probe` | 否（`continue-on-error`） |

链接探测不阻断是因为外部站点可能限流或短暂不可达；输出里的 `[不可达]` 行需要维护者人工复核。

## 版本与发布

- 变更记录写在 [CHANGELOG.md](CHANGELOG.md)，格式参考 Keep a Changelog，版本号遵循语义化版本。
- 发布新版本时：更新 CHANGELOG 的版本段 → 提交 → 打 tag（`git tag vX.Y.Z`）→ 推送 tag。

## 内容标准

- 只收可核实的技术事实：工具名、命令、参数、平台、版本、来源 URL。
- 查不到的写「需人工复核」+ 来源，宁可少一个，不要凑数。
- 不做英文资料全文翻译，只补中文语境与中文社区沉淀。
- 不做闭源格式、不做需要付费 API 的功能。

## 目录结构约定

三层结构固定，不要改动目录层级与文件命名：

```
knowledge/<分类>/<slug>/ENTRY.md
skills/<技能名>/SKILL.md
mcp-server/{package.json,index.js,README.md}
data/{tools.json,index.json}
scripts/{refresh.js,check.js}
.github/{workflows,ISSUE_TEMPLATE,pull_request_template.md}
```
