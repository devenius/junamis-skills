import { loadCatalog, loadAliases, loadSchemas, schemaErrors, idsOf, reportErrors } from './lib/common.mjs';

const errors = [];
const schemas = loadSchemas();
const catalog = loadCatalog();
const aliases = loadAliases();
const active = idsOf(catalog);
const legacy = new Set(aliases.aliases.map(a => a.id));
const aliasIds = aliases.aliases.map(a => a.id);
for (const id of aliasIds) if (aliasIds.filter(x => x === id).length > 1) errors.push(`duplicate alias ID ${id}`);

if (aliases.aliases.length !== 28) errors.push(`expected 28 aliases, found ${aliases.aliases.length}`);
for (const a of aliases.aliases) {
  for (const err of schemaErrors(schemas.aliases, { schema_version: 1, aliases: [a] })) errors.push(`${a.id}: ${err}`);
  if (active.has(a.id)) errors.push(`${a.id}: alias duplicates an active skill ID`);
  if (a.disposition === 'retired' && a.successors.length) errors.push(`${a.id}: retired alias must not have successors`);
  if (a.disposition !== 'retired' && !a.successors.length) errors.push(`${a.id}: ${a.disposition} alias needs a successor`);
  for (const s of a.successors) if (!active.has(s)) errors.push(`${a.id}: successor ${s} is not an active catalog ID`);
}
const required = ['db-migrate','decision-record','dependency-upgrade','document','deploy-verify','env-doctor','handoff','incident-response','perf-budget','refactor-safely','release-prep','research','rollback','security-audit','skill-author','review','a11y','ci','stack-detect','infra','load-test','i18n','db-perf','docs-maintenance','auth','route','route-external','agent-permissions'];
for (const id of required) if (!legacy.has(id)) errors.push(`missing legacy alias ${id}`);
reportErrors('aliases', errors);
if (errors.length) process.exit(1);
