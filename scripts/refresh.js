#!/usr/bin/env node
/**
 * scripts/refresh.js — 刷新工具索引与知识条目索引。
 *
 * 用法：
 *   node scripts/refresh.js              # 重建 data/index.json，并按 --check-links 决定是否探测链接
 *   node scripts/refresh.js --no-probe   # 只重建索引，不联网探测
 *   node scripts/refresh.js --probe      # 重建索引并探测 tools.json / ENTRY.md 里的 URL 可达性
 *
 * 行为：
 *   1. 扫描 knowledge/<category>/<slug>/ENTRY.md，解析 frontmatter，写 data/index.json。
 *   2. 校验 data/tools.json 结构（必需字段），打印缺字段项。
 *   3. --probe 时对来源 URL 发 HEAD/GET 请求，输出不可达链接清单（结果只打印，不改文件）。
 *
 * 退出码：0 = 成功；1 = 存在结构错误（缺字段 / frontmatter 缺失）。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const KNOWLEDGE = path.join(ROOT, 'knowledge');
const DATA = path.join(ROOT, 'data');

const argv = process.argv.slice(2);
const PROBE = argv.includes('--probe');
const NO_PROBE = argv.includes('--no-probe');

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
      const v = m[2].trim();
      out[key] = v === '' ? [] : v;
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

function scanEntries() {
  const entries = [];
  const errors = [];
  if (!fs.existsSync(KNOWLEDGE)) {
    errors.push('knowledge/ 目录不存在');
    return { entries, errors };
  }
  for (const cat of fs.readdirSync(KNOWLEDGE).sort()) {
    if (cat.startsWith('_')) continue;
    const cdir = path.join(KNOWLEDGE, cat);
    if (!fs.statSync(cdir).isDirectory()) continue;
    for (const slug of fs.readdirSync(cdir).sort()) {
      const f = path.join(cdir, slug, 'ENTRY.md');
      if (!fs.existsSync(f)) continue;
      const text = fs.readFileSync(f, 'utf8');
      const fm = parseFront(text);
      const missing = ['name', 'description', 'tags', 'source', 'verified'].filter((k) => {
        const v = fm[k];
        return v === undefined || (Array.isArray(v) && v.length === 0) || v === '';
      });
      if (missing.length) errors.push('knowledge/' + cat + '/' + slug + '/ENTRY.md 缺少 frontmatter 字段: ' + missing.join(', '));
      entries.push({
        id: cat + '/' + slug,
        category: cat,
        slug: slug,
        name: fm.name || '',
        description: fm.description || '',
        tags: Array.isArray(fm.tags) ? fm.tags : [],
        source: Array.isArray(fm.source) ? fm.source : [],
        verified: fm.verified || '',
        path: 'knowledge/' + cat + '/' + slug + '/ENTRY.md',
      });
    }
  }
  return { entries, errors };
}

function checkTools() {
  const file = path.join(DATA, 'tools.json');
  const errors = [];
  if (!fs.existsSync(file)) {
    errors.push('data/tools.json 不存在');
    return { tools: [], errors };
  }
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const tools = Array.isArray(raw) ? raw : raw.tools || [];
  const required = ['name', 'platform', 'purpose', 'license', 'source'];
  tools.forEach((t, i) => {
    const missing = required.filter((k) => t[k] === undefined || t[k] === '' ||
      (Array.isArray(t[k]) && t[k].length === 0));
    if (missing.length) errors.push('data/tools.json[' + i + '] (' + (t.name || '?') + ') 缺少字段: ' + missing.join(', '));
  });
  return { tools, errors };
}

function probe(url, timeoutMs) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok, detail) => { if (!done) { done = true; resolve({ url, ok, detail }); } };
    let mod, u;
    try {
      u = new URL(url);
      mod = u.protocol === 'http:' ? http : https;
    } catch (e) {
      return finish(false, 'URL 非法: ' + e.message);
    }
    const req = mod.request(u, { method: 'GET', timeout: timeoutMs, headers: { 'User-Agent': 'cn-reverse-kit-refresh/1.0' } }, (res) => {
      res.resume();
      finish(res.statusCode >= 200 && res.statusCode < 400, 'HTTP ' + res.statusCode);
    });
    req.on('timeout', () => { req.destroy(); finish(false, '超时'); });
    req.on('error', (e) => finish(false, e.code || e.message));
    req.end();
  });
}

async function main() {
  const { entries, errors: entryErrors } = scanEntries();
  const { tools, errors: toolErrors } = checkTools();

  const out = {
    generatedAt: new Date().toISOString().slice(0, 10),
    note: '由 scripts/refresh.js 生成的知识条目索引；字段取自各 ENTRY.md 的 frontmatter。',
    entries: entries,
  };
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(path.join(DATA, 'index.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');

  console.log('知识条目: ' + entries.length);
  console.log('工具条目: ' + tools.length);
  const byCat = {};
  for (const e of entries) byCat[e.category] = (byCat[e.category] || 0) + 1;
  console.log('分类分布: ' + Object.keys(byCat).sort().map((k) => k + '=' + byCat[k]).join(', '));

  if (PROBE && !NO_PROBE) {
    const urls = new Set();
    for (const t of tools) if (t.source && /^https?:\/\//.test(t.source)) urls.add(t.source);
    for (const e of entries) for (const s of e.source) if (/^https?:\/\//.test(s)) urls.add(s);
    console.log('探测链接: ' + urls.size + ' 个');
    const results = [];
    for (const u of urls) results.push(await probe(u, 8000));
    const bad = results.filter((r) => !r.ok);
    console.log('可达: ' + (results.length - bad.length) + '，不可达: ' + bad.length);
    for (const r of bad) console.log('  [不可达] ' + r.url + '  (' + r.detail + ')');
  } else {
    console.log('链接探测: 跳过（加 --probe 启用）');
  }

  const all = entryErrors.concat(toolErrors);
  if (all.length) {
    console.error('\n结构错误 ' + all.length + ' 项:');
    for (const e of all) console.error('  - ' + e);
    process.exit(1);
  }
  console.log('\nOK: 索引已刷新，无结构错误。');
}

main().catch((e) => { console.error('refresh 失败: ' + e.message); process.exit(1); });
