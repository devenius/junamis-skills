#!/usr/bin/env node
// Credential scan over the current working directory. Values are redacted.
import fs from 'node:fs';
import path from 'node:path';

const IGNORED = new Set(['.git', 'node_modules', 'coverage']);
const CREDENTIAL = /\b([A-Z0-9_]*(?:TOKEN|SECRET|PASSWORD|API_KEY))\s*[:=]\s*['"]?([A-Za-z0-9_+/=-]{16,})['"]?/g;
const PRIVATE_KEY = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/;
const SAFE_VALUES = new Set(['replace-me', 'changeme', 'example', 'fake', 'dummy', 'redacted']);

function* walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (IGNORED.has(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile()) yield full;
  }
}

const findings = [];
for (const file of walk(process.cwd())) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\u0000')) continue;
  const relative = path.relative(process.cwd(), file).split(path.sep).join('/');
  text.split('\n').forEach((line, index) => {
    if (PRIVATE_KEY.test(line)) findings.push(`${relative}:${index + 1}: private key block`);
    CREDENTIAL.lastIndex = 0;
    let match;
    while ((match = CREDENTIAL.exec(line)) !== null) {
      if (!SAFE_VALUES.has(match[2])) findings.push(`${relative}:${index + 1}: ${match[1]} (value redacted)`);
      if (match.index === CREDENTIAL.lastIndex) CREDENTIAL.lastIndex += 1;
    }
  });
}

if (findings.length > 0) {
  console.error(`security-scan: ${findings.length} finding(s)`);
  for (const finding of findings) console.error(`FINDING: ${finding}`);
  process.exit(1);
}
console.log('security-scan: ok');
