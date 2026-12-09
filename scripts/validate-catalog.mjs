import fs from 'node:fs';
import path from 'node:path';
import { loadCatalog, loadCategories, loadExternal, loadSchemas, schemaErrors, expectedPath, exists, abs, listDirs, listFiles, reportErrors } from './lib/common.mjs';

const errors = [];
const schemas = loadSchemas();
const catalog = loadCatalog();
const categories = loadCategories();
for (const err of schemaErrors(schemas.categories, categories)) errors.push(`categories: ${err}`);
const external = loadExternal();
const catIds = new Set(categories.categories.map(c => c.id));
const extIds = new Set(external.external_skills.map(e => e.id));
const byId = new Map();
const familyIds = new Set();

for (const e of catalog.skills) {
  if (byId.has(e.id)) errors.push(`duplicate id ${e.id}`);
  byId.set(e.id, e);
  if (e.kind !== 'capability') familyIds.add(e.id);
}
if (catalog.skills.length !== 650) errors.push(`expected 650 entries, found ${catalog.skills.length}`);
if (familyIds.size !== 128) errors.push(`expected 128 families, found ${familyIds.size}`);
if (catalog.skills.filter(e => e.kind === 'capability').length !== 522) errors.push(`expected 522 capabilities, found ${catalog.skills.filter(e => e.kind === 'capability').length}`);

for (const e of catalog.skills) {
  for (const err of schemaErrors(schemas.skills, { schema_version: 1, skills: [e] })) errors.push(`${e.id}: ${err}`);
  if (!catIds.has(e.category)) errors.push(`${e.id}: unknown category ${e.category}`);
  if (!byId.has(e.family)) errors.push(`${e.id}: unknown family ${e.family}`);
  if (e.path !== expectedPath(e)) errors.push(`${e.id}: path ${e.path} does not match status ${e.status}`);
  if (e.kind !== 'capability' && e.family !== e.id) errors.push(`${e.id}: family entry must name itself as family`);
  if (e.kind === 'capability' && e.capabilities.length) errors.push(`${e.id}: capability must not declare capabilities`);
  for (const r of e.related) {
    if (!byId.has(r)) errors.push(`${e.id}: related ${r} does not exist`);
    if (r === e.id) errors.push(`${e.id}: related self-reference`);
  }
  if (new Set(e.related).size !== e.related.length) errors.push(`${e.id}: duplicate related ID`);
  for (const x of e.external_recommendations) if (!extIds.has(x)) errors.push(`${e.id}: external ${x} does not exist`);
}
for (const f of catalog.skills.filter(e => e.kind !== 'capability')) {
  const children = catalog.skills.filter(e => e.family === f.id && e.kind === 'capability').map(e => e.id).sort();
  const declared = [...f.capabilities].sort();
  if (JSON.stringify(children) !== JSON.stringify(declared)) errors.push(`${f.id}: capabilities list does not match child entries`);
}
const ready = catalog.skills.filter(e => e.status === 'ready');
const planned = catalog.skills.filter(e => e.status === 'planned');
for (const e of catalog.skills) {
  if (e.status === 'ready' && !exists(abs(e.path, 'SKILL.md'))) errors.push(`${e.id}: ready entry has no SKILL.md`);
  if (e.status === 'planned' && exists(abs(e.path, 'SKILL.md'))) errors.push(`${e.id}: planned entry has an active SKILL.md`);
}
const skillDirs = listDirs(abs('skills'));
for (const d of skillDirs) if (!byId.has(d)) errors.push(`orphan skills/${d}`);
const planDirs = listDirs(abs('plans', 'skills'));
for (const d of planDirs) if (!byId.has(d)) errors.push(`orphan plans/skills/${d}`);
if (ready.length !== skillDirs.length) errors.push(`catalog has ${ready.length} ready entries but skills/ has ${skillDirs.length} directories`);
if (planned.length !== planDirs.length) errors.push(`catalog has ${planned.length} planned entries but plans/skills/ has ${planDirs.length} directories`);
for (const root of ['skills','plans/skills']) {
  for (const f of listFiles(abs(root))) {
    const st = fs.lstatSync(f);
    if (st.isSymbolicLink()) {
      const real = fs.realpathSync(f);
      if (!real.startsWith(fs.realpathSync(abs(root)) + path.sep)) errors.push(`symlink escapes ${root}: ${f}`);
    }
  }
}

reportErrors('catalog', errors);
if (errors.length) process.exit(1);
