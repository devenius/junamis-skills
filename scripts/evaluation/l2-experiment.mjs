#!/usr/bin/env node
// Optional L2 comparative-experiment planner. It never calls a model.
// Execution belongs to the consuming orchestration project, with an explicit budget.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { ROOT, loadCatalog, idsOf } from '../lib/common.mjs';
import { validateL2Manifest } from '../lib/rules.mjs';

const args = process.argv.slice(2);
const manifestDir = path.join(ROOT, 'scripts', 'fixtures', 'evaluations', 'l2');
const manifests = fs.existsSync(manifestDir) ? fs.readdirSync(manifestDir).filter((f) => f.endsWith('.yaml')).sort() : [];
if (!manifests.length) {
  console.error('l2: no manifests under scripts/fixtures/evaluations/l2/');
  process.exit(1);
}

if (args.includes('--execute')) {
  console.error('l2: model execution is not owned by this repository. Plan here, then run the experiment in the consuming orchestration project with an authorized budget.');
  process.exit(2);
}

const catalogIds = idsOf(loadCatalog());
const errors = [];
for (const name of manifests) {
  let doc;
  try { doc = YAML.parse(fs.readFileSync(path.join(manifestDir, name), 'utf8')); } catch (e) { errors.push(`${name}: ${e.message}`); continue; }
  for (const err of validateL2Manifest(doc, catalogIds)) errors.push(`${name}: ${err}`);
  if (errors.length) continue;
  console.log(`\n[${name}] ${doc.experiment}\ntask: ${doc.task}\nseeds: ${doc.seeds}\nconditions:`);
  for (const c of doc.conditions) console.log(`  - ${c.name}: skills=${c.skills.length ? c.skills.join(',') : '(none)'}`);
  console.log('run matrix (condition order rotated per seed to reduce ordering bias):');
  for (let seed = 1; seed <= doc.seeds; seed++) {
    const order = doc.conditions.map((c, i) => doc.conditions[(i + seed - 1) % doc.conditions.length].name);
    console.log(`  seed ${seed}: ${order.join(' -> ')}`);
  }
  console.log('results template:');
  console.log(YAML.stringify({
    experiment: doc.experiment,
    model: 'record-the-exact-model-and-version-at-execution',
    runs: Array.from({ length: doc.seeds * doc.conditions.length }, (_, i) => ({
      run: i + 1,
      seed: Math.floor(i / doc.conditions.length) + 1,
      condition: doc.conditions[(i + (Math.floor(i / doc.conditions.length) % doc.conditions.length)) % doc.conditions.length].name,
      task_completed: null,
      technical_correctness: null,
      security_findings: null,
      activated_skills: [],
      tokens_in: null,
      tokens_out: null,
      corrective_iterations: null,
      cost: null,
      evidence_status: 'proposed',
    })),
  }).trimEnd());
}
if (errors.length) {
  console.error(`\nl2: ${errors.length} problem(s)`);
  for (const e of errors) console.error(`- ${e}`);
  process.exit(1);
}
console.log('\nl2: plan only; no model was called.');
