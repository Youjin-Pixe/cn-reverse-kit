## 变更类型

- [ ] 新增知识条目
- [ ] 修订现有条目（命令 / 参数 / 平台 / 来源）
- [ ] 新增或修订技能 `SKILL.md`
- [ ] MCP server / 脚本改动
- [ ] 文档（README / CONTRIBUTING）

## 涉及文件

<!-- 例如 knowledge/unpacking/xxx/ENTRY.md -->

## 核实情况

- [ ] 每条命令都能在官方文档或实际运行中核对
- [ ] 拿不准的内容已写「需人工复核」并附来源 URL
- [ ] 没有编造命令或输出
- [ ] 没有针对具体目标的攻击载荷、密钥生成或授权绕过成品

## 校验结果

```bash
node mcp-server/index.js --selftest
node scripts/refresh.js
node scripts/check.js
```

- [ ] `selftest` 全部 PASS
- [ ] `check.js` 输出「0 失败」
- [ ] 新增条目已在 README 的 Collection 对应分组加行

## 补充说明

<!-- 截图、对比数据、参考链接 -->
