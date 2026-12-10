#!/usr/bin/env node
// Dependency-free internal Markdown link checker for the docs/ tree.
// It ignores external URLs ("scheme:" links) and verifies every relative
// target exists. When a target carries a #anchor and is a Markdown file, the
// anchor is validated against that file's headings using a GitHub-style slug.
import fs from 'node:fs';
import path from 'node:path';

const DOCS = path.resolve('docs');

function walk(dir) {
  const out = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(p);
  }
  return out;
}

// Remove fenced code blocks and inline code so links/headings inside code are ignored.
function stripCode(md) {
  return md
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '')
    .replace(/`[^`\n]*`/g, '');
}

function slugify(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

function headings(md) {
  const set = new Set();
  for (const line of stripCode(md).split('\n')) {
    const m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (m) set.add(slugify(m[2]));
  }
  return set;
}

function links(md) {
  const found = [];
  const re = /!?\[[^\]]*\]\(\s*([^)\s]+)(?:\s+"[^"]*")?\s*\)/g;
  let m;
  while ((m = re.exec(stripCode(md)))) found.push(m[1]);
  return found;
}

function decode(value) {
  try { return decodeURIComponent(value); } catch { return value; }
}

if (!fs.existsSync(DOCS) || !fs.statSync(DOCS).isDirectory()) {
  console.error(`check-links: docs directory not found: ${DOCS}`);
  process.exit(2);
}

const files = walk(DOCS);
const headingCache = new Map();
const broken = [];
let checked = 0;
let skipped = 0;

for (const file of files) {
  const relFile = path.relative(process.cwd(), file);
  for (const raw of links(fs.readFileSync(file, 'utf8'))) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) { skipped++; continue; } // http:, https:, mailto:, ...
    const hash = raw.indexOf('#');
    const target = hash === -1 ? raw : raw.slice(0, hash);
    const anchor = hash === -1 ? '' : raw.slice(hash + 1);
    if (!target && !anchor) { skipped++; continue; }
    const base = target ? path.resolve(path.dirname(file), decode(target)) : file;
    checked++;
    if (!fs.existsSync(base)) {
      broken.push(`${relFile}: ${raw} -> missing ${path.relative(process.cwd(), base)}`);
      continue;
    }
    if (anchor && base.endsWith('.md')) {
      if (!headingCache.has(base)) headingCache.set(base, headings(fs.readFileSync(base, 'utf8')));
      const wanted = slugify(decode(anchor));
      if (!headingCache.get(base).has(wanted)) {
        broken.push(`${relFile}: ${raw} -> missing anchor #${anchor} in ${path.relative(process.cwd(), base)}`);
      }
    }
  }
}

console.log(`check-links: scanned ${files.length} Markdown file(s) under ${path.relative(process.cwd(), DOCS) || '.'}`);
console.log(`check-links: checked ${checked} internal link(s), skipped ${skipped} external link(s)`);

if (broken.length) {
  console.error(`check-links: ${broken.length} broken link(s)`);
  for (const entry of broken) console.error(`  - ${entry}`);
  process.exit(1);
}

console.log('check-links: all internal links resolve');
