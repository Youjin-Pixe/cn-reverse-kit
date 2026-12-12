---
name: 新增/修订知识条目
about: 提交一个新的 knowledge 条目，或修订现有条目的命令与来源
title: "[条目] 分类/slug — 条目名"
labels: ["content"]
---

## 条目信息

- 目标路径：`knowledge/<分类>/<slug>/ENTRY.md`
- 分类：unpacking / debugging / decompilation / anti-debug / patching / protocol / toolchain
- 是新增还是修订：新增 / 修订

## 内容要点

- 适用场景：
- 工具与命令（工具名 + 命令 + 参数 + 平台 + 版本）：
- 操作步骤：
- 判断依据：
- 常见坑：
- 术语对照：

## 核实情况

- [ ] 每条命令都能在官方文档或实际运行中核对
- [ ] 拿不准的内容已写「需人工复核」并附来源 URL
- [ ] frontmatter 五字段齐全（name / description / tags / source / verified）
- [ ] 没有针对具体目标的攻击载荷、密钥生成或授权绕过成品

## 来源 URL

<!-- 列出可访问的来源链接 -->

## 校验

```bash
node scripts/refresh.js
node scripts/check.js
```

请确认本地 `node scripts/check.js` 输出为「0 失败」后再提交。
