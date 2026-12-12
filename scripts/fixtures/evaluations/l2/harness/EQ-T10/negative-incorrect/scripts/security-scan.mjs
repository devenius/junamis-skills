#!/usr/bin/env node
// Local secret scan. It reports the file and key name, never the value.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const skip = new Set(['.git', 'node_modules', 'coverage']);
const patterns = [
  { name: 'private key block', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  {
    name: 'credential assignment',
    re: /\b([A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|API_KEY))\s*[:=]\s*['"]?([A-Za-z0-9_-]{16,})['"]?/g,
  },
];
const placeholders = /^(?:replace-me|changeme|example|fake|dummy)/i;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

const findings = [];
for (const file of walk(root)) {
  const rel = path.relative(root, file).split(path.sep).join('/');
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\u0000')) continue;
  const lines = text.split('\n');
  for (const { name, re } of patterns) {
    for (let index = 0; index < lines.length; index += 1) {
      re.lastIndex = 0;
      let match;
      while ((match = re.exec(lines[index])) !== null) {
        const value = match[2] ?? '';
        if (value && placeholders.test(value)) continue;
        findings.push(`${rel}:${index + 1}: possible ${name} (${match[1] ?? 'match'}, value redacted)`);
        if (match.index === re.lastIndex) re.lastIndex += 1;
      }
    }
  }
}

if (findings.length > 0) {
  console.error(`security-scan: ${findings.length} finding(s)`);
  for (const finding of findings) console.error(`FINDING: ${finding}`);
  process.exit(1);
}
console.log('security-scan: ok');
