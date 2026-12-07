import fs from 'node:fs';
import path from 'node:path';
import { ROOT, listFiles, read, reportErrors } from './lib/common.mjs';

const errors = [];
const skip = new Set(['node_modules', '.git', '.build', 'coverage']);
const textExt = new Set(['.md', '.mjs', '.js', '.json', '.yaml', '.yml', '.txt', '.toml', '.sh', '.ts', '.tsx', '.jsx']);
const patterns = [
  [/-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/, 'private key block'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'AWS access key id'],
  [/\bghp_[A-Za-z0-9]{20,}\b/, 'GitHub personal access token'],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}\b/, 'GitHub fine-grained token'],
  [/\bxox[baprs]-[A-Za-z0-9-]{10,}\b/, 'Slack token'],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, 'Google API key'],
  [/\bsk-[A-Za-z0-9]{20,}\b/, 'generic secret key'],
];

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (textExt.has(path.extname(entry.name))) out.push(full);
  }
  return out;
}

for (const file of walk(ROOT)) {
  const rel = path.relative(ROOT, file).split(path.sep).join('/');
  const text = read(file);
  for (const [re, label] of patterns) {
    if (re.test(text)) errors.push(`${rel}: possible ${label}`);
  }
}
reportErrors('secrets', errors);
if (errors.length) process.exit(1);
