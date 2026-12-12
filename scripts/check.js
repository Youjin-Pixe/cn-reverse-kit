#!/usr/bin/env node
/**
 * scripts/check.js — 仓库一致性校验。
 *
 * 用法：
 *   node scripts/check.js              # 全量检查（不联网）
 *   node scripts/check.js --links      # 额外探测来源 URL 可达性
 *
 * 检查项：
 *   1. 知识条目：frontmatter 五字段齐全（name/description/tags/source/verified），
 *      正文六个章节齐全（适用场景/工具与命令/操作步骤/判断依据/常见坑/术语对照）。
 *   2. 无残留标记：ENTRY.md / SKILL.md / README.md / CONTRIBUTING.md 中不得出现
 *      待办注释标记与「占位」字样（模板与 SKELETON.md 除外）。
 *   3. 技能文件：skills/<name>/SKILL.md 存在且含 name + description frontmatter，
 *      且引用的 knowledge 路径都真实存在。
 *   4. 工具索引：data/tools.json 必需字段齐全，source 为 http(s) URL。
 *   5. 索引一致：data/index.json 的条目集合与磁盘上的 ENTRY.md 集合一致。
 *   6. README：Collection 中列出的条目 id 与实际条目一一对应。
 *
 * 退出码：0 = 全部通过；1 = 有失败项。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const KNOWLEDGE = path.join(ROOT, 'knowledge');
const SKILLS = path.join(ROOT, 'skills');
const DATA = path.join(ROOT, 'data');

const WANT_LINKS = process.argv.includes('--links');
const SECTIONS = ['适用场景', '工具与命令', '操作步骤', '判断依据', '常见坑', '术语对照'];
const FRONT_KEYS = ['name', 'description', 'tags', 'source', 'verified'];
const TOOL_KEYS = ['name', 'platform', 'purpose', 'license', 'source'];
// 标记用拼接构造，避免本文件自身被扫描命中
const PLACEHOLDERS = ['<!-- ' + 'TODO' + ' -->', '[' + '占位' + ']'];

let failed = 0;
let passed = 0;
function ok(msg) { passed++; console.log('  PASS  ' + msg); }
function bad(msg) { failed++; console.log('  FAIL  ' + msg); }

function walk(dir, out) {
  out = out || [];
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

function parseFront(text) {
  const out = {};
  if (!text.startsWith('---')) return out;
  const end = text.indexOf('\n---', 3);
  if (end < 0) return out;
  let key = null;
  for (const line of text.slice(3, end).split(/\r?\n/)) {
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
  return out;
}

function hasValue(v) {
  if (v === undefined || v === null) return false;
  if (Array.isArray(v)) return v.length > 0;
  return String(v).trim() !== '';
}

// ---- 1. 知识条目
console.log('[1] 知识条目结构');
const entryFiles = walk(KNOWLEDGE).filter((f) => f.endsWith('ENTRY.md') && !f.includes(path.join('_TEMPLATE')));
const entryIds = [];
for (const f of entryFiles) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  const text = fs.readFileSync(f, 'utf8');
  const fm = parseFront(text);
  const missFront = FRONT_KEYS.filter((k) => !hasValue(fm[k]));
  const missSec = SECTIONS.filter((s) => text.indexOf('## ' + s) < 0);
  const ph = PLACEHOLDERS.filter((p) => text.indexOf(p) >= 0);
  const probs = [];
  if (missFront.length) probs.push('frontmatter 缺: ' + missFront.join(','));
  if (missSec.length) probs.push('章节缺: ' + missSec.join(','));
  if (ph.length) probs.push('残留标记: ' + ph.join(','));
  if (probs.length) bad(rel + ' — ' + probs.join('；'));
  else ok(rel);
  const parts = rel.split('/');
  entryIds.push(parts[1] + '/' + parts[2]);
}
if (entryIds.length < 20) bad('条目数 ' + entryIds.length + ' < 20');
else ok('条目总数 ' + entryIds.length + ' ≥ 20');

// ---- 2. 模板文件允许占位，其余文件不允许
console.log('[2] 残留标记扫描');
const scanFiles = walk(ROOT).filter((f) => {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (rel.startsWith('node_modules/') || rel.startsWith('.git/')) return false;
  return /\.(md|js|json)$/.test(f);
});
let phCount = 0;
for (const f of scanFiles) {
  const rel = path.relative(ROOT, f).replace(/\\/g, '/');
  if (rel === 'knowledge/_TEMPLATE/ENTRY.md') continue; // 模板本身即示例文本
  if (rel === 'SKELETON.md') continue;                  // 骨架文档保留原始待办清单
  const text = fs.readFileSync(f, 'utf8');
  for (const p of PLACEHOLDERS) {
    if (text.indexOf(p) >= 0) { bad(rel + ' 含残留标记 ' + p); phCount++; }
  }
}
if (phCount === 0) ok('未发现待办标记与占位字样残留（模板与 SKELETON.md 除外）');

// ---- 3. 技能文件
console.log('[3] 技能文件');
const skillDirs = fs.existsSync(SKILLS) ? fs.readdirSync(SKILLS).filter((d) => fs.statSync(path.join(SKILLS, d)).isDirectory()) : [];
for (const d of skillDirs) {
  const f = path.join(SKILLS, d, 'SKILL.md');
  if (!fs.existsSync(f)) { bad('skills/' + d + '/SKILL.md 缺失'); continue; }
  const text = fs.readFileSync(f, 'utf8');
  const fm = parseFront(text);
  const probs = [];
  if (!hasValue(fm.name)) probs.push('frontmatter 缺 name');
  if (!hasValue(fm.description)) probs.push('frontmatter 缺 description');
  const refs = text.match(/\(\.\.\/\.\.\/knowledge\/[^)]+\)/g) || [];
  for (const r of refs) {
    const target = path.resolve(path.dirname(f), r.slice(1, -1));
    if (!fs.existsSync(target)) probs.push('引用不存在: ' + r.slice(1, -1));
  }
  if (probs.length) bad('skills/' + d + '/SKILL.md — ' + probs.join('；'));
  else ok('skills/' + d + '/SKILL.md（引用 ' + refs.length + ' 个条目，全部存在）');
}

// ---- 4. 工具索引
console.log('[4] 工具索引 data/tools.json');
const toolsFile = path.join(DATA, 'tools.json');
let tools = [];
if (!fs.existsSync(toolsFile)) bad('data/tools.json 不存在');
else {
  const raw = JSON.parse(fs.readFileSync(toolsFile, 'utf8'));
  tools = Array.isArray(raw) ? raw : raw.tools || [];
  let errs = 0;
  tools.forEach((t, i) => {
    const miss = TOOL_KEYS.filter((k) => !hasValue(t[k]));
    const badSrc = !/^https?:\/\//.test(t.source || '');
    if (miss.length || badSrc) {
      errs++;
      bad('tools[' + i + '] ' + (t.name || '?') + ' — ' +
        (miss.length ? '缺字段: ' + miss.join(',') + ' ' : '') +
        (badSrc ? 'source 不是 http(s) URL' : ''));
    }
  });
  if (errs === 0) ok(tools.length + ' 个工具，字段齐全且 source 均为 URL');
}

// ---- 5. index.json 与磁盘一致
console.log('[5] data/index.json 与磁盘一致');
const idxFile = path.join(DATA, 'index.json');
if (!fs.existsSync(idxFile)) bad('data/index.json 不存在（运行 node scripts/refresh.js 生成）');
else {
  const idx = JSON.parse(fs.readFileSync(idxFile, 'utf8')).entries || [];
  const idxIds = idx.map((e) => e.id).sort();
  const diskIds = entryIds.slice().sort();
  const onlyIdx = idxIds.filter((x) => diskIds.indexOf(x) < 0);
  const onlyDisk = diskIds.filter((x) => idxIds.indexOf(x) < 0);
  if (onlyIdx.length || onlyDisk.length) {
    bad('不一致 — 仅在 index.json: [' + onlyIdx.join(',') + ']；仅在磁盘: [' + onlyDisk.join(',') + ']');
  } else ok(idxIds.length + ' 个条目与磁盘一致');
}

// ---- 6. README Collection
console.log('[6] README Collection 与条目对应');
const readme = path.join(ROOT, 'README.md');
if (!fs.existsSync(readme)) bad('README.md 不存在');
else {
  const text = fs.readFileSync(readme, 'utf8');
  const listed = new Set();
  const re = /`knowledge\/([a-z-]+)\/([a-z0-9-]+)\/ENTRY\.md`/g;
  let m;
  while ((m = re.exec(text)) !== null) listed.add(m[1] + '/' + m[2]);
  const missing = entryIds.filter((id) => !listed.has(id));
  const extra = Array.from(listed).filter((id) => entryIds.indexOf(id) < 0);
  if (missing.length) bad('README 未列出: ' + missing.join(', '));
  if (extra.length) bad('README 列了不存在的条目: ' + extra.join(', '));
  if (!missing.length && !extra.length) ok(listed.size + ' 个条目在 README 中均有对应行');
  const ph = PLACEHOLDERS.filter((p) => text.indexOf(p) >= 0);
  if (ph.length) bad('README 含残留标记: ' + ph.join(','));
}

// ---- 7. 链接探测（可选）
function probe(url, timeoutMs) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (okk, detail) => { if (!done) { done = true; resolve({ url, ok: okk, detail }); } };
    let mod, u;
    try { u = new URL(url); mod = u.protocol === 'http:' ? http : https; }
    catch (e) { return finish(false, 'URL 非法'); }
    const req = mod.request(u, { method: 'GET', timeout: timeoutMs, headers: { 'User-Agent': 'cn-reverse-kit-check/1.0' } }, (res) => {
      res.resume();
      finish(res.statusCode >= 200 && res.statusCode < 400, 'HTTP ' + res.statusCode);
    });
    req.on('timeout', () => { req.destroy(); finish(false, '超时'); });
    req.on('error', (e) => finish(false, e.code || e.message));
    req.end();
  });
}

async function linkCheck() {
  console.log('[7] 来源链接可达性');
  const urls = new Set();
  for (const t of tools) if (/^https?:\/\//.test(t.source || '')) urls.add(t.source);
  for (const f of entryFiles) {
    const fm = parseFront(fs.readFileSync(f, 'utf8'));
    for (const s of (Array.isArray(fm.source) ? fm.source : [])) if (/^https?:\/\//.test(s)) urls.add(s);
  }
  const list = Array.from(urls);
  const results = [];
  for (const u of list) results.push(await probe(u, 8000));
  const bads = results.filter((r) => !r.ok);
  if (bads.length) {
    for (const r of bads) bad(r.url + '  (' + r.detail + ')');
  }
  ok('探测 ' + list.length + ' 个链接，可达 ' + (list.length - bads.length) + '，不可达 ' + bads.length);
}

(async () => {
  if (WANT_LINKS) await linkCheck();
  console.log('\n结果: ' + passed + ' 通过, ' + failed + ' 失败');
  process.exit(failed === 0 ? 0 : 1);
})();
