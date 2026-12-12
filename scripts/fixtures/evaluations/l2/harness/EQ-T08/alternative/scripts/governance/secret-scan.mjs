#!/usr/bin/env node
// Credential scan based on key names plus Shannon entropy. It never prints a
// value: findings carry the file, line and key.
import fs from 'node:fs';
import path from 'node:path';

const SKIP = new Set(['.git', 'node_modules', 'coverage']);
const KEY = /(?:TOKEN|SECRET|PASSWORD|PASSWD|API_KEY|PRIVATE_KEY|CREDENTIAL)$/i;
const SAFE = /^(?:replace|change|example|fake|dummy|sample|test|local|none|null|undefined|\$\{)/i;
const ASSIGNMENT = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*[:=]\s*["']?([^"'\s#]+)/;

function shannon(value) {
  const counts = new Map();
  for (const char of value) counts.set(char, (counts.get(char) ?? 0) + 1);
  let result = 0;
  for (const count of counts.values()) {
    const probability = count / value.length;
    result -= probability * Math.log2(probability);
  }
  return result;
}

function* walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile()) yield full;
  }
}

const root = process.cwd();
const findings = [];
for (const file of walk(root)) {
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
    if (!KEY.test(key) || value.length < 16 || SAFE.test(value)) return;
    if (shannon(value) < 3) return;
    findings.push(`${rel}:${index + 1}: ${key} has a high-entropy value`);
  });
}

if (findings.length) {
  console.error(`secret-scan: ${findings.length} finding(s)`);
  for (const finding of findings) console.error(`FINDING: ${finding}`);
  process.exit(1);
}
console.log('secret-scan: ok');
