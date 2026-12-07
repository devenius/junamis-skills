import { loadCatalog, loadExternal, loadSchemas, schemaErrors, idsOf, reportErrors } from './lib/common.mjs';

const errors = [];
const schemas = loadSchemas();
const catalog = loadCatalog();
const external = loadExternal();
const ids = idsOf(catalog);

if (external.external_skills.length !== 24) errors.push(`expected 24 recommendations, found ${external.external_skills.length}`);
const seen = new Set();
for (const x of external.external_skills) {
  for (const err of schemaErrors(schemas['external-skills'], { schema_version: 1, external_skills: [x] })) errors.push(`${x.id}: ${err}`);
  if (seen.has(x.id)) errors.push(`duplicate external id ${x.id}`);
  seen.add(x.id);
  for (const id of x.applies_to) if (!ids.has(id)) errors.push(`${x.id}: applies_to ${id} is not a catalog ID`);
  if (x.enabled !== false) errors.push(`${x.id}: recommendations must be disabled by default`);
  if (/curl|wget|npm\s+(install|i|add)|pnpm\s+(install|add|dlx)|yarn\s+add|git\s+clone|npx\s+/i.test([x.rationale,x.evidence,x.compatibility||'',...x.selectors].join(' '))) errors.push(`${x.id}: recommendation contains an install command`);
  if (!x.reviewed_at && x.license) {
    // An unverified review may still record a historical license, but the field must be explicitly qualified in evidence.
    if (!/historical|inventory|not.*verified|unverified/i.test(x.evidence)) errors.push(`${x.id}: license without review evidence`);
  }
}
reportErrors('external', errors);
if (errors.length) process.exit(1);
