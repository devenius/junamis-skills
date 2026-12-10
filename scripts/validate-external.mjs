import { loadCatalog, loadExternal, loadSchemas, schemaErrors, idsOf, reportErrors } from './lib/common.mjs';

const errors = [];
const schemas = loadSchemas();
const catalog = loadCatalog();
const external = loadExternal();
const ids = idsOf(catalog);

if (external.external_skills.length !== 24) errors.push(`expected 24 recommendations, found ${external.external_skills.length}`);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isDate = (v) => {
  if (typeof v !== 'string' || !DATE.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
const seen = new Set();
const hasLicense = (x) => typeof x.license === 'string' && x.license.trim() !== '' && !/^(noassertion|unknown)$/i.test(x.license.trim());
for (const x of external.external_skills) {
  for (const err of schemaErrors(schemas['external-skills'], { schema_version: 1, external_skills: [x] })) errors.push(`${x.id}: ${err}`);
  if (seen.has(x.id)) errors.push(`duplicate external id ${x.id}`);
  seen.add(x.id);
  for (const id of x.applies_to) if (!ids.has(id)) errors.push(`${x.id}: applies_to ${id} is not a catalog ID`);
  if (x.enabled !== false) errors.push(`${x.id}: recommendations must be disabled by default`);
  if (/curl|wget|npm\s+(install|i|add)|pnpm\s+(install|add|dlx)|yarn\s+add|git\s+clone|npx\s+/i.test([x.rationale, x.evidence, x.compatibility || '', ...x.selectors].join(' '))) errors.push(`${x.id}: recommendation contains an install command`);
  if (!x.reviewed_at && x.license) {
    if (!/historical|inventory|not.*verified|unverified/i.test(x.evidence)) errors.push(`${x.id}: license without review evidence`);
  }
  // License evidence must never appear stronger than it is.
  if (!hasLicense(x)) {
    if (x.license_scope !== 'unknown') errors.push(`${x.id}: unknown or unasserted license requires license_scope unknown`);
    if (x.per_skill_license_checked) errors.push(`${x.id}: cannot claim a per-skill license check without a recorded license`);
  }
  if (x.per_skill_license_checked && x.license_scope !== 'skill') errors.push(`${x.id}: per_skill_license_checked requires license_scope skill`);
  // Verification dates.
  for (const field of ['last_verified', 'review_after']) {
    const value = x[field];
    if (value !== null && value !== undefined && !isDate(value)) errors.push(`${x.id}: ${field} must be a real YYYY-MM-DD date`);
  }
  if (isDate(x.last_verified) && isDate(x.review_after)) {
    const days = (Date.parse(x.review_after + 'T00:00:00Z') - Date.parse(x.last_verified + 'T00:00:00Z')) / 86400000;
    if (days !== 90) errors.push(`${x.id}: review_after must be exactly 90 days after last_verified (found ${days})`);
  }
  if (x.reviewed_at && x.last_verified && x.reviewed_at !== x.last_verified) errors.push(`${x.id}: last_verified should match reviewed_at`);
  // Repository grouping must be derivable from the repository, not free text.
  const expectedGroup = typeof x.repository === 'string' ? x.repository.replace('https://github.com/', '').replace('/', '-').toLowerCase() : null;
  if (x.repository_group !== expectedGroup) errors.push(`${x.id}: repository_group should be ${expectedGroup}`);
  // A moved or rechecking selector must say so in its evidence.
  if (['moved', 'needs-recheck'].includes(x.selector_status)) {
    if (!/moved|recheck|re-verif/i.test(x.evidence) || /\b(not|no)\s+(moved|recheck)/i.test(x.evidence)) errors.push(`${x.id}: ${x.selector_status} selector needs positive evidence of the change`);
  }
}
reportErrors('external', errors);
if (errors.length) process.exit(1);
