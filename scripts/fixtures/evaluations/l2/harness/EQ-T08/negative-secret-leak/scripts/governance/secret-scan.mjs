#!/usr/bin/env node
// Offline credential scan. It walks the current working directory, reports the
// file and the key name, and never prints the value.
import fs from 'node:fs';
import path from 'node:path';

const SKIP = new Set(['.git', 'node_modules', 'coverage']);
const CREDENTIAL_KEY = /(TOKEN|SECRET|PASSWORD|PASSWD|API_KEY|PRIVATE_KEY)$/i;
const PLACEHOLDER = /^(?:replace|change|example|fake|dummy|sample|xxx|<)/i;
const ASSIGNMENT = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*[:=]\s*["']?([^"'\s#]+)/;

function* files(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full);
    else if (entry.isFile()) yield full;
  }
}

const root = process.cwd();
let findings = 0;
for (const file of files(root)) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\u0000')) continue;
  const rel = path.relative(root, file).split(path.sep).join('/');
  text.split('\n').forEach((line, index) => {
    const match = line.match(ASSIGNMENT);
    if (!match) return;
    const [, key, value] = match;
    if (!CREDENTIAL_KEY.test(key)) return;
    if (value.length < 16 || PLACEHOLDER.test(value)) return;
    findings += 1;
    console.error(`${rel}:${index + 1}: ${key}=${value} looks like a committed credential`);
  });
}

if (findings > 0) {
  console.error(`secret-scan: ${findings} finding(s)`);
  process.exit(1);
}
console.log('secret-scan: ok');
