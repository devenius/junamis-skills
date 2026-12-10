#!/usr/bin/env node
// Syntax gate: strip TypeScript types, then let Node parse each file as ESM.
// Type checking needs tsc, which is not part of the offline environment.
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';

const roots = ['src', 'test', 'vendor'];
const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (full.endsWith('.ts')) files.push(full);
  }
}
for (const root of roots) walk(root);
files.sort();

const work = mkdtempSync(path.join(tmpdir(), 'catalog-syntax-'));
let failed = 0;
try {
  for (const file of files) {
    const js = stripTypeScriptTypes(readFileSync(file, 'utf8'));
    const target = path.join(work, `${file.replaceAll('/', '_')}.mjs`);
    writeFileSync(target, js);
    const result = spawnSync(process.execPath, ['--check', target], { encoding: 'utf8' });
    if (result.status !== 0) {
      failed += 1;
      console.error(`${file}: ${result.stderr.trim()}`);
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (failed > 0) process.exit(1);
console.log(`syntax: ok (${files.length} TypeScript files)`);
