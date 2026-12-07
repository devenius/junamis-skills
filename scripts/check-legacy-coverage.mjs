import fs from 'node:fs';
import { abs, read, readJson, exists, reportErrors } from './lib/common.mjs';
const errors = [];
const manifest = readJson(abs('scripts','data','legacy-v1.2.0.json'));
if (manifest.files.length !== 344) errors.push(`legacy manifest has ${manifest.files.length} files, expected 344`);
const dispositions = new Set(['KEEP','REPLACE','REFACTOR','EXTRACT_KNOWLEDGE','REMOVE','DEFER']);
for (const f of manifest.files) {
  if (!dispositions.has(f.disposition)) errors.push(`${f.path}: invalid disposition ${f.disposition}`);
  if (f.disposition === 'DEFER') errors.push(`${f.path}: deferred disposition remains`);
  if (!f.owner) errors.push(`${f.path}: missing owner`);
  if (f.destination && f.destination !== '—' && !/^https?:/.test(f.destination)) {
    const dest = f.destination.replace(/`/g,'').trim();
    const match = dest.match(/(?:^|[^a-z])(skills\/[a-z0-9-]+|plans\/skills\/[a-z0-9-]+)/);
    if (match && !exists(abs(match[1]))) errors.push(`${f.path}: migrated destination does not exist: ${match[1]}`);
  }
}
const inventory = abs('docs','refactor-inventory.md');
if (!exists(inventory)) errors.push('missing docs/refactor-inventory.md');
else {
  const text = read(inventory);
  for (const f of manifest.files) if (!text.includes(f.path)) errors.push(`inventory missing ${f.path}`);
}
reportErrors('legacy-coverage', errors);
if (errors.length) process.exit(1);
