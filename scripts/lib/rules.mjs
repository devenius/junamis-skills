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

export const QUALITY_CLAIM_SCOPES = ['per_skill', 'per_manifest', 'per_batch', 'per_experiment', 'per_review'];
export const QUALITY_CLAIM_METHODS = ['static_validation', 'schema_validation', 'lint', 'unit_test', 'integration_test', 'end_to_end_test', 'link_check', 'manual_review', 'source_recheck', 'security_review', 'model_comparison', 'reproduction'];
export const QUALITY_INVALIDATION_REASONS = ['skill_content_change', 'evaluation_manifest_change', 'dependency_version_change', 'environment_change', 'upstream_source_change', 'review_expired', 'manual'];
const ACTIVE_CLAIM_STATUSES = new Set(['observed', 'executed', 'verified', 'failed']);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function isDateTime(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function effectiveQualityStatus(claim, context = {}) {
  if (!isPlainObject(claim)) return { status: 'invalid', reason: 'claim is not an object' };
  if (claim.superseded_by) return { status: 'outdated', reason: 'superseded' };
  if (claim.invalidated_by) return { status: 'outdated', reason: claim.invalidated_by };
  const revision = claim.skill_revision;
  if (revision && context.skillHashes) {
    const actual = context.skillHashes[revision.path] ?? context.skillHashes[claim.skill];
    if (actual && actual !== revision.content_hash) return { status: 'outdated', reason: 'skill_content_change' };
  }
  if (claim.evaluation_revision && claim.evaluation_id && context.evaluationHashes) {
    const actual = context.evaluationHashes[claim.evaluation_id];
    if (actual && actual !== claim.evaluation_revision) return { status: 'outdated', reason: 'evaluation_manifest_change' };
  }
  if (claim.technology_version && context.technologyMajors) {
    const actual = context.technologyMajors[claim.technology_version.name];
    const claimedMajor = String(claim.technology_version.version).match(/(\d+)/)?.[1];
    if (actual !== undefined && claimedMajor !== undefined && String(actual) !== claimedMajor) {
      return { status: 'outdated', reason: 'dependency_version_change' };
    }
  }
  if (claim.skill_set_hash && context.skillSetHash && claim.skill_set_hash !== context.skillSetHash) {
    return { status: 'outdated', reason: 'skill_content_change' };
  }
  if (claim.execution_environment && context.environment) {
    const claimed = claim.execution_environment;
    const actual = context.environment;
    const major = (value) => String(value ?? '').match(/(\d+)/)?.[1];
    const runtimeChanged = actual.runtimeMajor !== undefined
      && major(claimed.runtime) !== undefined
      && major(claimed.runtime) !== String(actual.runtimeMajor);
    if ((actual.os && claimed.os !== actual.os) || (actual.arch && claimed.arch !== actual.arch) || runtimeChanged) {
      return { status: claim.status, review_required: true, reason: 'environment_change' };
    }
  }
  if (context.asOf && claim.review_after && context.asOf > claim.review_after) {
    return { status: 'outdated', reason: 'review_expired' };
  }
  if (claim.status === 'verified' && claim.observed_result?.outcome !== 'pass') {
    return { status: 'failed', reason: 'verified claim has a non-passing result' };
  }
  return { status: claim.status, reason: null };
}

export function validateQualityClaims(doc, catalogIds, options = {}) {
  const errors = [];
  if (!isPlainObject(doc)) return errors;
  const dims = Array.isArray(doc.dimensions) ? doc.dimensions : [];
  const statuses = new Set(Array.isArray(doc.status_values) ? doc.status_values : []);
  const policy = doc.claim_policy;
  let asOf = options.asOf;
  if (policy !== undefined) {
    if (!isPlainObject(policy)) errors.push('claim_policy must be an object');
    else {
      if (typeof policy.enforce !== 'boolean') errors.push('claim_policy.enforce must be a boolean');
      if (!isIsoDate(policy.as_of)) errors.push('claim_policy.as_of must be a real YYYY-MM-DD date');
      if (!asOf) asOf = policy.as_of;
    }
  }
  if (asOf !== undefined && asOf !== null && !isIsoDate(asOf)) errors.push('as_of must be a real YYYY-MM-DD date');
  if (doc.claims !== undefined && !Array.isArray(doc.claims)) {
    errors.push('claims must be an array');
    return errors;
  }
  if (Array.isArray(doc.claims) && doc.claims.length > 0 && policy === undefined) errors.push('claims require claim_policy with an as_of date');
  const byId = new Map();
  const activeKeys = new Map();
  (doc.claims || []).forEach((claim, index) => {
    const label = `claim ${claim?.claim_id || index}`;
    if (!isPlainObject(claim)) { errors.push(`${label}: must be an object`); return; }
    if (typeof claim.claim_id !== 'string' || !SLUG.test(claim.claim_id)) errors.push(`${label}: claim_id must be a slug`);
    else if (byId.has(claim.claim_id)) errors.push(`${label}: duplicate claim_id`);
    else byId.set(claim.claim_id, claim);
    if (!dims.includes(claim.dimension)) errors.push(`${label}: unknown dimension ${claim.dimension}`);
    if (!statuses.has(claim.status)) errors.push(`${label}: status ${claim.status} not declared`);
    if (!QUALITY_CLAIM_SCOPES.includes(claim.scope)) errors.push(`${label}: invalid scope ${claim.scope}`);

    const subjectSkills = [];
    if (['per_skill', 'per_manifest', 'per_review'].includes(claim.scope)) {
      if (typeof claim.skill !== 'string') errors.push(`${label}: ${claim.scope} requires skill`);
      else {
        subjectSkills.push(claim.skill);
        if (!catalogIds.has(claim.skill)) errors.push(`${label}: unknown skill ${claim.skill}`);
      }
      if (claim.skills !== undefined) errors.push(`${label}: ${claim.scope} must not have skills`);
    } else if (claim.scope === 'per_batch' || claim.scope === 'per_experiment') {
      if (!Array.isArray(claim.skills) || claim.skills.length === 0) errors.push(`${label}: ${claim.scope} requires skills`);
      else for (const skill of claim.skills) {
        subjectSkills.push(skill);
        if (!catalogIds.has(skill)) errors.push(`${label}: unknown skill ${skill}`);
      }
      if (claim.scope === 'per_batch' && !claim.batch_id) errors.push(`${label}: per_batch requires batch_id`);
      if (claim.skill !== undefined) errors.push(`${label}: ${claim.scope} must not have skill`);
    }

    const active = ACTIVE_CLAIM_STATUSES.has(claim.status);
    if (active) {
      for (const field of ['evaluation_id', 'evaluation_revision', 'execution_environment', 'technology_version', 'verification_method', 'observed_result', 'provenance']) {
        if (claim[field] === undefined) errors.push(`${label}: ${claim.status} requires ${field}`);
      }
      if (isPlainObject(claim.provenance) && !isDateTime(claim.provenance.recorded_at)) errors.push(`${label}: provenance.recorded_at must be an ISO date-time`);
      if (['per_skill', 'per_manifest', 'per_review'].includes(claim.scope) && !claim.skill_revision) errors.push(`${label}: active ${claim.scope} claim requires skill_revision`);
      if (['per_batch', 'per_experiment'].includes(claim.scope) && !claim.skill_set_hash) errors.push(`${label}: active ${claim.scope} claim requires skill_set_hash`);
      if (claim.skill_set_hash !== undefined && !/^sha256:[0-9a-f]{64}$/.test(claim.skill_set_hash)) errors.push(`${label}: skill_set_hash must be sha256:...`);
      if (claim.evaluation_revision !== undefined && !/^sha256:[0-9a-f]{64}$/.test(claim.evaluation_revision)) errors.push(`${label}: evaluation_revision must be sha256:...`);
      if (claim.skill_revision) {
        if (!/^[0-9a-f]{40}$/.test(claim.skill_revision.commit || '')) errors.push(`${label}: skill_revision.commit must be 40 hex`);
        if (!/^sha256:[0-9a-f]{64}$/.test(claim.skill_revision.content_hash || '')) errors.push(`${label}: skill_revision.content_hash must be sha256:...`);
        if (typeof claim.skill_revision.path !== 'string' || !/^(skills|plans\/skills)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(claim.skill_revision.path)) errors.push(`${label}: skill_revision.path must be a skill path`);
        else if (['per_skill', 'per_manifest', 'per_review'].includes(claim.scope) && claim.skill) {
          const expected = [`skills/${claim.skill}`, `plans/skills/${claim.skill}`];
          if (!expected.includes(claim.skill_revision.path)) errors.push(`${label}: skill_revision.path must be ${expected[0]} or ${expected[1]}`);
        }
      }
      if (claim.skill_revision && ['per_batch', 'per_experiment'].includes(claim.scope)) errors.push(`${label}: ${claim.scope} claims must use skill_set_hash, not skill_revision`);
      if (!Array.isArray(claim.known_limitations)) errors.push(`${label}: known_limitations must be an array`);
      if (!QUALITY_CLAIM_METHODS.includes(claim.verification_method)) errors.push(`${label}: invalid verification_method`);
      if (!isPlainObject(claim.observed_result)) errors.push(`${label}: observed_result must be an object`);
      else {
        if (!['pass', 'fail', 'mixed', 'inconclusive'].includes(claim.observed_result.outcome)) errors.push(`${label}: invalid observed outcome`);
        if (claim.status === 'verified' && claim.observed_result.outcome !== 'pass') errors.push(`${label}: verified requires a passing observed_result`);
        if (claim.status === 'failed' && claim.observed_result.outcome !== 'fail') errors.push(`${label}: failed requires outcome fail`);
      }
      if (claim.status === 'executed' && !(claim.provenance && claim.provenance.log_artifact)) errors.push(`${label}: executed requires provenance.log_artifact`);
      if (claim.evaluation_id && !claim.superseded_by && !claim.invalidated_by) {
        for (const skill of subjectSkills) {
          const key = `${skill}|${claim.dimension}|${claim.evaluation_id}`;
          if (activeKeys.has(key)) errors.push(`${label}: duplicate active claim for ${key} (also ${activeKeys.get(key)})`);
          else activeKeys.set(key, claim.claim_id);
        }
      }
    }

    if (['reviewed', 'executed', 'verified'].includes(claim.status)) {
      for (const field of ['reviewed_at', 'cadence_category', 'review_after']) if (claim[field] === undefined) errors.push(`${label}: ${claim.status} requires ${field}`);
    }
    if (claim.status === 'reviewed' && !claim.reviewer) errors.push(`${label}: reviewed requires reviewer`);
    if (claim.scope === 'per_review' && !claim.review_record) errors.push(`${label}: per_review requires review_record`);
    if (claim.verification_method === 'model_comparison' && !claim.model) errors.push(`${label}: model_comparison requires model`);
    if (claim.status === 'verified') {
      if (!Array.isArray(claim.claims_verified) || claim.claims_verified.length === 0) errors.push(`${label}: verified requires non-empty claims_verified`);
      if (claim.dimension === 'executable_examples') errors.push(`${label}: executable_examples cannot be verified; cap is executed`);
    }
    if (claim.dimension === 'model_evaluation' && ['reviewed', 'executed', 'verified'].includes(claim.status)) errors.push(`${label}: model_evaluation cannot exceed observed`);
    if (claim.status === 'unavailable' && !claim.reason) errors.push(`${label}: unavailable requires reason`);
    if (claim.status === 'outdated') {
      if (!claim.invalidated_by) errors.push(`${label}: outdated requires invalidated_by`);
      if (!isIsoDate(claim.invalidated_at)) errors.push(`${label}: outdated requires invalidated_at`);
      if (!claim.superseded_by && !claim.reason) errors.push(`${label}: outdated requires superseded_by or reason`);
    }

    for (const field of ['reviewed_at', 'review_after', 'invalidated_at']) {
      if (claim[field] !== undefined && !isIsoDate(claim[field])) errors.push(`${label}: ${field} must be a real date`);
    }
    if (isIsoDate(claim.reviewed_at) && asOf && claim.reviewed_at > asOf) errors.push(`${label}: reviewed_at must not be after as_of`);
    if (isIsoDate(claim.reviewed_at) && isIsoDate(claim.review_after) && claim.review_after <= claim.reviewed_at) errors.push(`${label}: review_after must be after reviewed_at`);
    if (claim.cadence_category) {
      if (!doc.review_cadence_days) errors.push(`${label}: cadence_category requires review_cadence_days`);
      else {
        const days = doc.review_cadence_days[claim.cadence_category];
        if (!Number.isInteger(days)) errors.push(`${label}: unknown cadence_category ${claim.cadence_category}`);
        else if (isIsoDate(claim.reviewed_at) && isIsoDate(claim.review_after)) {
          const expected = addDays(claim.reviewed_at, days);
          if (claim.review_after !== expected) errors.push(`${label}: review_after must be ${expected} (${days} days)`);
        }
      }
    }
  });

  for (const [id, claim] of byId) {
    for (const superseded of claim.supersedes || []) {
      if (!byId.has(superseded)) errors.push(`claim ${id}: supersedes unknown claim ${superseded}`);
      else if (byId.get(superseded).superseded_by !== id) errors.push(`claim ${id}: supersedes ${superseded} but ${superseded}.superseded_by is not ${id}`);
    }
    if (claim.superseded_by) {
      if (!byId.has(claim.superseded_by)) errors.push(`claim ${id}: superseded_by unknown claim ${claim.superseded_by}`);
      else if (!(byId.get(claim.superseded_by).supersedes || []).includes(id)) errors.push(`claim ${id}: superseded_by ${claim.superseded_by} but that claim does not list ${id} in supersedes`);
    }
  }
  const state = new Map();
  const visit = (id, stack) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) { errors.push(`claim ${id}: supersede cycle ${stack.concat(id).join(' -> ')}`); return; }
    state.set(id, 1);
    const claim = byId.get(id);
    if (claim?.superseded_by && byId.has(claim.superseded_by)) visit(claim.superseded_by, stack.concat(id));
    state.set(id, 2);
  };
  for (const id of byId.keys()) visit(id, []);

  if (policy?.enforce) {
    for (const override of Array.isArray(doc.overrides) ? doc.overrides : []) {
      for (const [dimension, entry] of Object.entries(override)) {
        if (dimension === 'id') continue;
        if (['executed', 'verified'].includes(entry?.status)) errors.push(`override ${override.id}.${dimension}: legacy ${entry.status} evidence cannot satisfy an enforced claim; migrate it to claims[]`);
      }
    }
    for (const dimension of ['executable_examples', 'model_evaluation']) {
      const entry = doc.defaults?.[dimension];
      if (entry && ['observed', 'executed', 'verified'].includes(entry.status) && !(doc.claims || []).some(c => c.dimension === dimension)) {
        errors.push(`default ${dimension}: ${entry.status} requires a supporting claim when claim enforcement is enabled`);
      }
    }
  }
  return errors;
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

export function validateQualityDocument(doc, catalogIds, options = {}) {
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
  errors.push(...validateQualityClaims(doc, catalogIds, options));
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
  if (doc.requires_version !== undefined && (!Array.isArray(doc.requires_version) || doc.requires_version.some((x) => typeof x !== 'string' || !/^[A-Za-z0-9._-]+>=\d+\.\d+(\.\d+)?$/.test(x)))) errors.push('L1 requires_version must be a list like "go>=1.22"');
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
