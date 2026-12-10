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

export const EVIDENCE_STATUSES = ['proposed', 'observed', 'verified'];
export const EVIDENCE_LAYERS = ['L0', 'L1', 'L2'];

export function validateEvaluationEvidence(data) {
  const errors = [];
  if (data?.cases !== undefined && !Array.isArray(data.cases)) { errors.push('cases must be an array'); return errors; }
  (data?.cases || []).forEach((c, i) => {
    const ev = c.evidence;
    if (!ev) return;
    const label = `case ${c.id || i}`;
    if (!EVIDENCE_STATUSES.includes(ev.status)) errors.push(`${label}: evidence status ${ev.status} is invalid`);
    if (ev.layer !== undefined && !EVIDENCE_LAYERS.includes(ev.layer)) errors.push(`${label}: evidence layer ${ev.layer} is invalid`);
    if (['observed', 'verified'].includes(ev.status)) {
      if (!ev.layer) errors.push(`${label}: ${ev.status} evidence requires a layer`);
      if (!isIsoDate(ev.recorded_at)) errors.push(`${label}: ${ev.status} evidence requires recorded_at (YYYY-MM-DD)`);
      if (typeof ev.environment !== 'string' || ev.environment.trim().length < 3) errors.push(`${label}: ${ev.status} evidence requires environment`);
      if (typeof ev.artifact !== 'string' || ev.artifact.trim().length < 3) errors.push(`${label}: ${ev.status} evidence requires artifact`);
    }
    if (ev.status === 'verified' && ev.layer === 'L2') errors.push(`${label}: L2 model evidence is observational and cannot be verified`);
  });
  return errors;
}

export const L1_NETWORK_MODES = ['none', 'install-only', 'allowed'];
const L1_FORBIDDEN = [/\bsudo\b/, /--privileged/, /docker\.sock/, /rm\s+-[a-z]*r[a-z]*f[a-z]*\s+\/(\s|$)/i, /rm\s+-[a-z]*f[a-z]*r[a-z]*\s+\/(\s|$)/i, /(curl|wget)[^\n]*\|\s*(ba|z)?sh\b/, /\bPROD(UCTION)?_/, /:\s*\(\s*\)\s*\{/];

export function validateL1Manifest(doc, catalogIds, forbiddenPaths = []) {
  const errors = [];
  if (!doc || typeof doc !== 'object') return ['L1 manifest must be an object'];
  if (!doc.skill || !catalogIds.has(doc.skill)) errors.push(`L1 skill ${doc.skill} is not a catalog ID`);
  if (typeof doc.fixture !== 'string' || !doc.fixture.startsWith('scripts/fixtures/evaluations/l1/')) errors.push('L1 fixture must live under scripts/fixtures/evaluations/l1/');
  if (!Array.isArray(doc.commands) || doc.commands.length === 0) errors.push('L1 commands must be a non-empty list');
  if (doc.commands !== undefined && !Array.isArray(doc.commands)) { errors.push('L1 commands must be a list'); return errors; }
  for (const cmd of doc.commands || []) {
    if (typeof cmd !== 'string' || !cmd.trim()) errors.push('L1 command must be a non-empty string');
    for (const re of L1_FORBIDDEN) if (re.test(cmd)) errors.push(`L1 command uses a forbidden pattern ${re}: ${cmd}`);
    for (const p of forbiddenPaths) if (p && cmd.includes(p)) errors.push(`L1 command references a protected path: ${p}`);
  }
  if (!L1_NETWORK_MODES.includes(doc.network)) errors.push(`L1 network must be one of ${L1_NETWORK_MODES.join(', ')}`);
  if (doc.requires !== undefined && (!Array.isArray(doc.requires) || doc.requires.some((x) => typeof x !== 'string' || !/^[A-Za-z0-9._-]+$/.test(x)))) errors.push('L1 requires must be a list of command names');
  if (!Number.isInteger(doc.timeout_seconds) || doc.timeout_seconds <= 0 || doc.timeout_seconds > 900) errors.push('L1 timeout_seconds must be an integer 1..900');
  if (doc.expected_exit !== undefined && (!Number.isInteger(doc.expected_exit) || doc.expected_exit < 0 || doc.expected_exit > 255)) errors.push('L1 expected_exit must be 0..255');
  return errors;
}

export function validateL2Manifest(doc, catalogIds) {
  const errors = [];
  if (!doc || typeof doc !== 'object') return ['L2 manifest must be an object'];
  if (typeof doc.experiment !== 'string' || doc.experiment.length < 3) errors.push('L2 experiment needs a name');
  if (typeof doc.task !== 'string' || doc.task.length < 10) errors.push('L2 task must describe the task');
  if (!Array.isArray(doc.conditions) || doc.conditions.length < 2) errors.push('L2 needs at least two conditions (with and without skill)');
  if (doc.conditions !== undefined && !Array.isArray(doc.conditions)) { errors.push('L2 conditions must be a list'); return errors; }
  for (const c of doc.conditions || []) {
    if (!c || typeof c.name !== 'string' || !Array.isArray(c.skills)) errors.push('L2 condition needs a name and a skills list');
    else if (catalogIds) for (const s of c.skills) if (!catalogIds.has(s)) errors.push(`L2 condition ${c.name}: unknown skill ${s}`);
  }
  if (!Number.isInteger(doc.seeds) || doc.seeds < 3) errors.push('L2 seeds must be at least 3');
  if (doc.blinding !== true) errors.push('L2 blinding must be true');
  if (doc.budget_authorized === true) errors.push('L2 planning manifests must not claim an authorized budget; execution is separately authorized');
  return errors;
}
