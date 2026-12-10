import { loadCatalog, abs, exists, readYaml, loadSchemas, schemaErrors, reportErrors } from './lib/common.mjs';
import { validateEvaluationEvidence } from './lib/rules.mjs';

const errors = [];
const schemas = loadSchemas();
const catalog = loadCatalog();
const ready = catalog.skills.filter(e => e.status === 'ready');
const kinds = new Set();
for (const e of ready) {
  const file = abs('evaluations', e.id, 'cases.yaml');
  if (!exists(file)) { errors.push(`${e.id}: missing evaluation`); continue; }
  const data = readYaml(file);
  for (const err of schemaErrors(schemas.evaluation, data)) errors.push(`${e.id}: ${err}`);
  if (data.skill !== e.id) errors.push(`${e.id}: evaluation skill mismatch`);
  for (const err of validateEvaluationEvidence(data)) errors.push(`${e.id}: ${err}`);
  for (const c of data.cases || []) kinds.add(c.kind);
  for (const k of ['activation-positive','activation-negative','compatibility','failure-security']) {
    if (!(data.cases || []).some(c => c.kind === k)) errors.push(`${e.id}: missing ${k} case`);
  }
}
const cross = abs('evaluations', 'cross-skill.yaml');
if (!exists(cross)) errors.push('missing evaluations/cross-skill.yaml');
else {
  const c = readYaml(cross);
  if (!Array.isArray(c.scenarios) || c.scenarios.length !== 6) errors.push('cross-skill.yaml must contain 6 proposed scenarios');
}
reportErrors('evaluations', errors);
if (errors.length) process.exit(1);
