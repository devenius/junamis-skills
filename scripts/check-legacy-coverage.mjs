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
  if (['REMOVE','EXTRACT_KNOWLEDGE','REFACTOR'].includes(f.disposition) && exists(abs(f.path))) {
    errors.push(`${f.path}: ${f.disposition} path still exists`);
  }
  if (f.destination && f.destination !== '—' && !/^https?:/.test(f.destination)) {
    const dest = f.destination.replace(/`/g,'').trim();
    const first = dest.split(',')[0].trim().split(/\s+/)[0].replace(/\`/g,'');
    if (/^(skills|plans\/skills)\//.test(first) && !exists(abs(first))) errors.push(`${f.path}: migrated destination does not exist: ${first}`);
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
