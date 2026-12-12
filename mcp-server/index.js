#!/usr/bin/env node
/**
 * cn-reverse-kit MCP server
 *
 * 零依赖实现：只用 Node.js 内置模块，通过 stdio 传输讲 MCP（JSON-RPC 2.0）。
 * 协议版本：2025-06-18（见 https://modelcontextprotocol.io/specification/2025-06-18）。
 *
 * 暴露三个工具：
 *   search_tools  - 在 data/tools.json 里按关键词/平台/标签检索工具
 *   get_entry     - 按 id 或名称读取一个知识条目的 ENTRY.md
 *   list_methods  - 列出知识条目（可按分类/标签过滤）
 *
 * 直接运行即进入 stdio 服务模式；带 --selftest 参数时在本进程内自测三个工具并打印结果。
 */

'use strict';

const fs = require('fs');
const path = require('path');

const PROTOCOL_VERSION = '2025-06-18';
const SERVER_INFO = { name: 'cn-reverse-kit', version: '1.0.0' };
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const KNOWLEDGE_DIR = path.join(ROOT, 'knowledge');

// ---------------------------------------------------------------- 数据加载

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

let _tools = null;
let _entries = null;

function loadTools() {
  if (!_tools) {
    const raw = readJson(path.join(DATA_DIR, 'tools.json'));
    _tools = Array.isArray(raw) ? raw : raw.tools || [];
  }
  return _tools;
}

function loadEntries() {
  if (!_entries) {
    const file = path.join(DATA_DIR, 'index.json');
    if (fs.existsSync(file)) {
      _entries = readJson(file).entries || [];
    } else {
      _entries = scanEntries();
    }
  }
  return _entries;
}

/** 没有 index.json 时直接扫描 knowledge/<category>/<slug>/ENTRY.md 的 frontmatter。 */
function scanEntries() {
  const out = [];
  if (!fs.existsSync(KNOWLEDGE_DIR)) return out;
  for (const cat of fs.readdirSync(KNOWLEDGE_DIR).sort()) {
    if (cat.startsWith('_')) continue;
    const cdir = path.join(KNOWLEDGE_DIR, cat);
    if (!fs.statSync(cdir).isDirectory()) continue;
    for (const slug of fs.readdirSync(cdir).sort()) {
      const f = path.join(cdir, slug, 'ENTRY.md');
      if (!fs.existsSync(f)) continue;
      const fm = parseFront(fs.readFileSync(f, 'utf8'));
      out.push({
        id: cat + '/' + slug,
        category: cat,
        slug: slug,
        name: fm.name || '',
        description: fm.description || '',
        tags: fm.tags || [],
        source: fm.source || [],
        verified: fm.verified || '',
        path: 'knowledge/' + cat + '/' + slug + '/ENTRY.md',
      });
    }
  }
  return out;
}

function parseFront(text) {
  const out = {};
  if (!text.startsWith('---')) return out;
  const end = text.indexOf('\n---', 3);
  if (end < 0) return out;
  const head = text.slice(3, end);
  let key = null;
  for (const line of head.split(/\r?\n/)) {
    const m = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
    if (m) {
      key = m[1];
      const val = m[2].trim();
      out[key] = val === '' ? [] : val;
    } else if (line.trim().startsWith('- ') && key) {
      if (!Array.isArray(out[key])) out[key] = [];
      out[key].push(line.trim().slice(2).trim());
    }
  }
  if (typeof out.tags === 'string') {
    out.tags = out.tags.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim()).filter(Boolean);
  }
  return out;
}

// ---------------------------------------------------------------- 工具实现

function norm(s) {
  return String(s == null ? '' : s).toLowerCase();
}

function searchTools(args) {
  const q = norm(args.query);
  const platform = norm(args.platform);
  const tag = norm(args.tag);
  const limit = Math.max(1, Math.min(100, Number(args.limit) || 10));

  const hits = [];
  for (const t of loadTools()) {
    if (platform) {
      const plats = (t.platform || []).map(norm);
      if (!plats.some((p) => p.indexOf(platform) >= 0)) continue;
    }
    if (tag) {
      const tags = (t.tags || []).map(norm);
      if (!tags.some((x) => x.indexOf(tag) >= 0)) continue;
    }
    if (q) {
      const hay = [t.name, t.purpose, t.cli, t.license, (t.tags || []).join(' ')].map(norm).join(' ');
      if (hay.indexOf(q) < 0) continue;
    }
    hits.push({
      name: t.name,
      platform: t.platform || [],
      purpose: t.purpose || '',
      cli: t.cli || '',
      verify: t.verify || '',
      license: t.license || '',
      source: t.source || '',
      doc: t.doc || '',
      tags: t.tags || [],
      verified: t.verified || '',
    });
  }
  return { query: args.query || null, platform: args.platform || null, tag: args.tag || null,
           total: hits.length, returned: Math.min(hits.length, limit), tools: hits.slice(0, limit) };
}

function listMethods(args) {
  const category = norm(args.category);
  const tag = norm(args.tag);
  const q = norm(args.query);
  const limit = Math.max(1, Math.min(200, Number(args.limit) || 50));

  let all = loadEntries();
  const categories = Array.from(new Set(all.map((e) => e.category))).sort();
  const hits = all.filter((e) => {
    if (category && norm(e.category) !== category) return false;
    if (tag && !(e.tags || []).some((t) => norm(t).indexOf(tag) >= 0)) return false;
    if (q) {
      const hay = [e.id, e.name, e.description, (e.tags || []).join(' ')].map(norm).join(' ');
      if (hay.indexOf(q) < 0) return false;
    }
    return true;
  });

  return {
    total: hits.length,
    returned: Math.min(hits.length, limit),
    categories: categories,
    methods: hits.slice(0, limit).map((e) => ({
      id: e.id, name: e.name, category: e.category,
      description: e.description, tags: e.tags, verified: e.verified, path: e.path,
    })),
  };
}

function getEntry(args) {
  const key = String(args.id || args.name || '').trim();
  if (!key) throw new Error('缺少参数 id 或 name');
  const k = norm(key);
  const all = loadEntries();
  let hit = all.find((e) => norm(e.id) === k);
  if (!hit) hit = all.find((e) => norm(e.name) === k);
  if (!hit) hit = all.find((e) => norm(e.slug) === k);
  if (!hit) hit = all.find((e) => norm(e.id).indexOf(k) >= 0 || norm(e.name).indexOf(k) >= 0);
  if (!hit) {
    const known = all.map((e) => e.id).join(', ');
    throw new Error('未找到条目: ' + key + '。可用 id: ' + known);
  }
  const abs = path.join(ROOT, hit.path);
  const content = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : '(ENTRY.md 缺失: ' + hit.path + ')';
  return { id: hit.id, name: hit.name, category: hit.category, tags: hit.tags,
           source: hit.source, verified: hit.verified, path: hit.path, content: content };
}

// ---------------------------------------------------------------- MCP 协议

const TOOLS = [
  {
    name: 'search_tools',
    description: '在工具索引 data/tools.json 中检索逆向工具，可按关键词、平台、标签过滤。返回工具名、平台、用途、命令行用法、验证命令、许可证与来源 URL。',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '关键词，匹配名称/用途/命令行/许可/标签，例如 "unpack"、"反编译"' },
        platform: { type: 'string', description: '平台过滤，例如 Windows / Linux / macOS / Android' },
        tag: { type: 'string', description: '标签过滤，例如 查壳 / 调试 / 反编译' },
        limit: { type: 'number', description: '返回条数上限，默认 10，最大 100' },
      },
    },
  },
  {
    name: 'get_entry',
    description: '按 id（形如 "unpacking/packer-identification"）或条目名读取一个知识条目的完整 ENTRY.md 内容，含工具命令、操作步骤、判断依据与常见坑。',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: '条目 id，例如 "anti-debug/anti-debug-countermeasures"' },
        name: { type: 'string', description: '条目名（中文），例如 "反调试对抗"' },
      },
    },
  },
  {
    name: 'list_methods',
    description: '列出知识库中的方法条目，可按分类、标签、关键词过滤，返回 id、名称、分类、描述、标签、核实状态与文件路径。',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: '分类：unpacking / debugging / decompilation / anti-debug / patching / protocol / toolchain' },
        tag: { type: 'string', description: '标签过滤，例如 Frida / Windows / 脱壳' },
        query: { type: 'string', description: '关键词，匹配 id/名称/描述/标签' },
        limit: { type: 'number', description: '返回条数上限，默认 50，最大 200' },
      },
    },
  },
];

const HANDLERS = { search_tools: searchTools, get_entry: getEntry, list_methods: listMethods };

function handleRequest(msg) {
  const { id, method, params } = msg;
  switch (method) {
    case 'initialize':
      return {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
      };
    case 'tools/list':
      return { tools: TOOLS };
    case 'tools/call': {
      const name = params && params.name;
      const args = (params && params.arguments) || {};
      const fn = HANDLERS[name];
      if (!fn) {
        return { content: [{ type: 'text', text: '未知工具: ' + name }], isError: true };
      }
      try {
        const result = fn(args);
        return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
      } catch (err) {
        return { content: [{ type: 'text', text: '调用失败: ' + err.message }], isError: true };
      }
    }
    case 'ping':
      return {};
    default:
      if (id === undefined) return null; // 未知通知，忽略
      return { __error: { code: -32601, message: 'Method not found: ' + method } };
  }
}

function serveStdio() {
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    buf += chunk;
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch (e) {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null,
          error: { code: -32700, message: 'Parse error' } }) + '\n');
        continue;
      }
      const res = handleRequest(msg);
      if (res === null) continue;
      if (res && res.__error) {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: res.__error }) + '\n');
      } else {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: res }) + '\n');
      }
    }
  });
  process.stdin.on('end', () => process.exit(0));
}

// ---------------------------------------------------------------- 自测

function selftest() {
  const checks = [];
  const push = (name, ok, detail) => checks.push({ name, ok: !!ok, detail });

  const s = searchTools({ query: 'unpack', limit: 5 });
  push('search_tools(query="unpack")', s.total > 0 && s.tools.length > 0,
       'total=' + s.total + ', first=' + (s.tools[0] && s.tools[0].name));

  const s2 = searchTools({ platform: 'Windows', tag: '调试', limit: 10 });
  push('search_tools(platform="Windows", tag="调试")', s2.total > 0,
       'total=' + s2.total + ', names=' + s2.tools.map((t) => t.name).join(' | '));

  const l = listMethods({});
  push('list_methods()', l.total >= 20, 'total=' + l.total + ', categories=' + l.categories.join(','));

  const l2 = listMethods({ category: 'anti-debug' });
  push('list_methods(category="anti-debug")', l2.total > 0,
       'ids=' + l2.methods.map((m) => m.id).join(' | '));

  const l3 = listMethods({ tag: 'Frida' });
  push('list_methods(tag="Frida")', l3.total > 0, 'ids=' + l3.methods.map((m) => m.id).join(' | '));

  const g = getEntry({ id: 'unpacking/packer-identification' });
  push('get_entry(id=unpacking/packer-identification)',
       g.content.indexOf('## 工具与命令') > 0 && g.content.indexOf('## 常见坑') > 0,
       'name=' + g.name + ', chars=' + g.content.length);

  const g2 = getEntry({ name: '反调试对抗' });
  push('get_entry(name=反调试对抗)', g2.id === 'anti-debug/anti-debug-countermeasures',
       'id=' + g2.id + ', chars=' + g2.content.length);

  let missErr = null;
  try { getEntry({ id: 'no/such-entry' }); } catch (e) { missErr = e.message; }
  push('get_entry(未知 id) 抛错', missErr !== null, missErr);

  // 协议层：initialize / tools/list / tools/call
  const init = handleRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  push('initialize', init.protocolVersion === PROTOCOL_VERSION && init.capabilities.tools,
       JSON.stringify(init));
  const tl = handleRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  push('tools/list 暴露 3 个工具', tl.tools.length === 3, tl.tools.map((t) => t.name).join(', '));
  const tc = handleRequest({ jsonrpc: '2.0', id: 3, method: 'tools/call',
    params: { name: 'list_methods', arguments: { category: 'toolchain' } } });
  push('tools/call list_methods', tc.content && tc.content[0].type === 'text',
       tc.content[0].text.slice(0, 80).replace(/\s+/g, ' '));

  const bad = handleRequest({ jsonrpc: '2.0', id: 4, method: 'nope' });
  push('未知 method 返回 -32601', bad.__error && bad.__error.code === -32601, JSON.stringify(bad.__error));

  let failed = 0;
  for (const c of checks) {
    if (!c.ok) failed++;
    process.stdout.write((c.ok ? 'PASS ' : 'FAIL ') + c.name + '\n      ' + c.detail + '\n');
  }
  process.stdout.write('\n' + (failed === 0 ? 'ALL PASS' : failed + ' FAILED') + ' (' + checks.length + ' checks)\n');
  process.exit(failed === 0 ? 0 : 1);
}

// ---------------------------------------------------------------- 入口

if (process.argv.includes('--selftest')) {
  selftest();
} else {
  serveStdio();
}
