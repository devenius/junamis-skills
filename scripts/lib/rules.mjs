export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function findDuplicateIds(items) {
  const seen = new Set();
  const dup = new Set();
  for (const item of items) {
    if (seen.has(item.id)) dup.add(item.id);
    seen.add(item.id);
  }
  return [...dup];
}

export function hasRequiredSections(text, sections) {
  return sections.filter(re => !re.test(text));
}

export function containsRuntimeCoupling(text) {
  return [/\.junamis\b/, /\.orchestrator\b/, /~\/\.config\/junamis/, /skills-lock\.json/, /agent-permissions/, /route-external/]
    .filter(re => re.test(text))
    .map(re => re.source);
}

export function isGenericPlan(text, id) {
  const bullets = (text.match(/^[-*] /gm) || []).length;
  const mentionsId = text.includes(id);
  const mentionsFamily = /family|capability|skill/i.test(text);
  return !mentionsId || bullets < 8 || !mentionsFamily;
}

export const QUALITY_DIMENSIONS = ['structural_validation', 'technical_review', 'source_verification', 'executable_examples', 'model_evaluation', 'composition', 'security'];
export const QUALITY_STATUSES = ['proposed', 'authored', 'observed', 'reviewed', 'executed', 'verified', 'unavailable', 'outdated', 'failed'];
export const QUALITY_SCOPES = ['per_skill', 'per_batch'];
export const QUALITY_CADENCE_KEYS = ['security', 'external_recommendations', 'hosted_platforms', 'infrastructure_and_databases', 'language_fundamentals'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value) {
  if (!ISO_DATE.test(value || '')) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function qualityEntryErrors(label, entry, statuses, requireArtifact) {
  const errors = [];
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) { errors.push(`${label}: evidence entry must be an object`); return errors; }
  if (!statuses.has(entry.status)) errors.push(`${label}: status ${entry.status} not declared`);
  if (entry.scope !== undefined && !QUALITY_SCOPES.includes(entry.scope)) errors.push(`${label}: scope must be per_skill or per_batch`);
  if (['reviewed', 'executed', 'verified'].includes(entry.status) && entry.scope === undefined) errors.push(`${label}: ${entry.status} requires scope (per_skill or per_batch)`);
  if (['reviewed', 'executed', 'verified'].includes(entry.status) && !entry.evidence) errors.push(`${label}: ${entry.status} requires evidence`);
  if (['executed', 'verified'].includes(entry.status) && !isIsoDate(entry.verified_at)) errors.push(`${label}: ${entry.status} requires verified_at (YYYY-MM-DD)`);
  if (entry.status === 'unavailable' && !entry.reason) errors.push(`${label}: unavailable requires reason`);
  if (requireArtifact && ['executed', 'verified'].includes(entry.status) && (typeof entry.artifact !== 'string' || !entry.artifact)) errors.push(`${label}: ${entry.status} requires artifact`);
  if (entry.verified_at !== undefined && !isIsoDate(entry.verified_at)) errors.push(`${label}: verified_at must be a real YYYY-MM-DD date`);
  return errors;
}

export function validateQualityDocument(doc, catalogIds) {
  const errors = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return ['quality document must be an object'];
  if (doc.schema_version !== 1) errors.push('schema_version must be 1');
  if (doc.updated !== undefined && !isIsoDate(doc.updated)) errors.push('updated must be a real YYYY-MM-DD date');
  const dims = Array.isArray(doc.dimensions) ? doc.dimensions : [];
  if (!dims.length) errors.push('dimensions must not be empty');
  if (new Set(dims).size !== dims.length) errors.push('dimensions must be unique');
  for (const d of dims) if (!QUALITY_DIMENSIONS.includes(d)) errors.push(`unknown dimension ${d}`);
  const statuses = new Set(Array.isArray(doc.status_values) ? doc.status_values : []);
  for (const s of statuses) if (!QUALITY_STATUSES.includes(s)) errors.push(`unknown status ${s}`);
  const defaults = doc.defaults && typeof doc.defaults === 'object' && !Array.isArray(doc.defaults) ? doc.defaults : {};
  for (const d of dims) {
    if (!defaults[d]) { errors.push(`missing default for ${d}`); continue; }
    errors.push(...qualityEntryErrors(`default ${d}`, defaults[d], statuses, false));
  }
  for (const d of Object.keys(defaults)) if (!dims.includes(d)) errors.push(`default for undeclared dimension ${d}`);
  if (doc.overrides !== undefined && !Array.isArray(doc.overrides)) errors.push('overrides must be an array');
  const seen = new Set();
  (Array.isArray(doc.overrides) ? doc.overrides : []).forEach((o, i) => {
    if (!o || typeof o !== 'object' || typeof o.id !== 'string') { errors.push(`override ${i}: missing id`); return; }
    if (!catalogIds.has(o.id)) errors.push(`override ${o.id}: unknown skill`);
    if (seen.has(o.id)) errors.push(`override ${o.id}: duplicate`);
    seen.add(o.id);
    for (const [d, entry] of Object.entries(o)) {
      if (d === 'id') continue;
      if (!dims.includes(d)) { errors.push(`override ${o.id}: unknown dimension ${d}`); continue; }
      errors.push(...qualityEntryErrors(`override ${o.id}.${d}`, entry, statuses, true));
    }
  });
  const cadence = doc.review_cadence_days && typeof doc.review_cadence_days === 'object' && !Array.isArray(doc.review_cadence_days) ? doc.review_cadence_days : {};
  for (const [k, v] of Object.entries(cadence)) {
    if (!QUALITY_CADENCE_KEYS.includes(k)) errors.push(`review_cadence_days.${k} is not a known cadence category`);
    if (!Number.isInteger(v) || v <= 0) errors.push(`review_cadence_days.${k} must be a positive integer`);
  }
  return errors;
}
