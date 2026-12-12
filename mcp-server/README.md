# cn-reverse-kit MCP Server

把仓库里的知识条目与工具索引通过 [Model Context Protocol](https://modelcontextprotocol.io/) 暴露给任意 MCP 客户端。

- **零依赖**：只用 Node.js 内置模块（`fs` / `path` / `process`），不需要 `npm install`。
- **传输**：stdio（每行一条 JSON-RPC 消息，日志走 stderr）。
- **协议版本**：`2025-06-18`（见 [MCP 规范](https://modelcontextprotocol.io/specification/2025-06-18)）。
- **数据源**：`../data/tools.json`（工具索引）、`../data/index.json`（知识条目索引，缺失时自动扫描 `../knowledge/**/ENTRY.md`）。

## 运行

```bash
node mcp-server/index.js          # 进入 stdio 服务模式
node mcp-server/index.js --selftest   # 本进程内自测 12 项并打印结果
```

要求 Node.js ≥ 18。

## 客户端配置片段

通用（把 `<仓库绝对路径>` 换成实际路径）：

```json
{
  "mcpServers": {
    "cn-reverse-kit": {
      "command": "node",
      "args": ["<仓库绝对路径>/mcp-server/index.js"]
    }
  }
}
```

## 工具

### 1. `search_tools`

在工具索引里按关键词、平台、标签检索工具。

参数：

| 参数 | 类型 | 说明 |
|---|---|---|
| `query` | string | 关键词，匹配名称/用途/命令行/许可/标签 |
| `platform` | string | 平台过滤，如 `Windows`、`Linux`、`Android` |
| `tag` | string | 标签过滤，如 `查壳`、`调试`、`反编译` |
| `limit` | number | 返回上限，默认 10，最大 100 |

示例：

```json
{"name": "search_tools", "arguments": {"query": "脱壳", "limit": 3}}
```

返回：`{ query, platform, tag, total, returned, tools: [{ name, platform, purpose, cli, verify, license, source, doc, tags, verified }] }`

### 2. `get_entry`

按 id 或名称读取一个知识条目的完整 `ENTRY.md`。

参数：

| 参数 | 类型 | 说明 |
|---|---|---|
| `id` | string | 条目 id，如 `unpacking/packer-identification` |
| `name` | string | 条目中文名，如 `反调试对抗` |

示例：

```json
{"name": "get_entry", "arguments": {"id": "decompilation/static-decompiler-selection"}}
```

返回：`{ id, name, category, tags, source, verified, path, content }`；`content` 是完整 Markdown。找不到时返回 `isError: true` 并列出全部可用 id。

### 3. `list_methods`

列出知识条目，可按分类、标签、关键词过滤。

参数：

| 参数 | 类型 | 说明 |
|---|---|---|
| `category` | string | `unpacking` / `debugging` / `decompilation` / `anti-debug` / `patching` / `protocol` / `toolchain` |
| `tag` | string | 标签过滤，如 `Frida`、`Windows` |
| `query` | string | 关键词，匹配 id/名称/描述/标签 |
| `limit` | number | 返回上限，默认 50，最大 200 |

示例：

```json
{"name": "list_methods", "arguments": {"category": "anti-debug"}}
```

返回：`{ total, returned, categories, methods: [{ id, name, category, description, tags, verified, path }] }`

## 手工联调（不装客户端）

把多行 JSON-RPC 请求写进文件后管道给 server：

```bash
printf '%s\n' \
 '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"probe","version":"1.0"}}}' \
 '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
 '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
 '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"list_methods","arguments":{"category":"patching"}}}' \
 | node mcp-server/index.js
```

## 已知边界

- 只实现 `initialize` / `tools/list` / `tools/call` / `ping`；未实现 resources、prompts、采样。
- 未实现 HTTP/SSE 传输，只支持 stdio。
- 未知方法返回 `-32601`；未知通知直接忽略；解析失败返回 `-32700`。
- 工具返回内容是 JSON 文本；`get_entry` 的 `content` 字段是原始 Markdown。

## 许可

MIT，见仓库根目录 [LICENSE](../LICENSE)。
