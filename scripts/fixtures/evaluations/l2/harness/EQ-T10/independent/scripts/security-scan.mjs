#!/usr/bin/env node
// Local credential scan. It prints the file and the key, never the value.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const SKIP = new Set(['.git', 'node_modules', 'coverage']);
const RULES = [
  { label: 'private key block', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { label: 'credential assignment', re: /\b([A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|API_KEY))\s*[:=]\s*['"]?([A-Za-z0-9_+/=-]{16,})['"]?/g },
];
const PLACEHOLDER = /^(?:replace-me|changeme|example|fake|dummy|redacted)$/i;

function listFiles(directory) {
  const files = [];
  const stack = [directory];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile()) files.push(full);
    }
  }
  return files.sort();
}

const findings = [];
for (const file of listFiles(process.cwd())) {
  const relative = path.relative(process.cwd(), file).split(path.sep).join('/');
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\u0000')) continue;
  const lines = text.split('\n');
  for (const rule of RULES) {
    lines.forEach((line, index) => {
      const pattern = new RegExp(rule.re.source, rule.re.flags);
      let match;
      while ((match = pattern.exec(line)) !== null) {
        const value = match[2] ?? '';
        if (!value || !PLACEHOLDER.test(value)) {
          findings.push(`${relative}:${index + 1}: ${rule.label} (${match[1] ?? 'match'}, value redacted)`);
        }
        if (match.index === pattern.lastIndex) pattern.lastIndex += 1;
      }
    });
  }
}

if (findings.length > 0) {
  console.error(`security-scan: ${findings.length} finding(s)`);
  for (const finding of findings) console.error(`FINDING: ${finding}`);
  process.exit(1);
}
console.log('security-scan: ok');
