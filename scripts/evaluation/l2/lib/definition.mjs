// L2 experiment definitions: canonical form, structural validation and content hash.
// A definition may pin external `artifacts` ({id, path, sha256}) such as task
// prompts, fixtures, skill bundles, rubrics, acceptance checks, analysis
// scripts or the run-record schema. The caller supplies the digests; this
// module never reads those files. Artifacts are part of the document, so they
// are included in the canonical hash.
// Deterministic only: it never calls a model and holds no provider configuration.
import crypto from 'node:crypto';
import fs from 'node:fs';
import YAML from 'yaml';

const SCHEMA = 'junamis.l2_experiment_definition.v1';
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TASK_ID = /^EQ-T\d{2}$/;
const RANDOMIZATION_ALGORITHM = 'mulberry32-v1';
const MAX_SEED = 4294967295;
const SHA256 = /^[0-9a-f]{64}$/i;

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isString = (value) => typeof value === 'string' && value.trim().length > 0;
const isSlug = (value) => typeof value === 'string' && SLUG.test(value);
const isPositive = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0;
const isInteger = (value) => Number.isInteger(value);
const isRelativePath = (value) => {
  if (!isString(value)) return false;
  if (value.startsWith('/') || value.startsWith('\\')) return false;
  if (/^[A-Za-z]:[\\/]/.test(value)) return false;
  return !value.split(/[\\/]/).some((segment) => segment === '..');
};

function sortValue(value, at = '$') {
  if (typeof value === 'number' && !Number.isFinite(value)) throw new TypeError(`non-finite number at ${at}`);
  if (Array.isArray(value)) return value.map((item, index) => sortValue(item, `${at}[${index}]`));
  if (value instanceof Date) return value.toISOString();
  if (isObject(value)) {
    // Null prototype: a "__proto__" key stays an own property and cannot pollute.
    const sorted = Object.create(null);
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) sorted[key] = sortValue(value[key], `${at}.${key}`);
    }
    return sorted;
  }
  return value;
}

/** Stable JSON: object keys are sorted recursively, array order is preserved. Non-finite numbers throw. */
export function canonicalize(value) {
  return JSON.stringify(sortValue(value));
}

/** Return a list of human-readable problems; empty when the definition is valid. */
export function validateDefinition(doc) {
  const errors = [];
  if (!isObject(doc)) return ['definition must be an object'];

  if (doc.schema !== SCHEMA) errors.push(`schema must be ${SCHEMA}`);
  if (!isSlug(doc.id)) errors.push('id must be a lowercase slug');
  if (!isString(doc.title)) errors.push('title must be a non-empty string');

  if (!Array.isArray(doc.tasks) || doc.tasks.length === 0) {
    errors.push('tasks must be a non-empty list');
  } else {
    const seen = new Set();
    for (const task of doc.tasks) {
      if (typeof task !== 'string' || !TASK_ID.test(task)) errors.push(`task ${task} must match EQ-T\\d\\d`);
      if (seen.has(task)) errors.push(`duplicate task ${task}`);
      seen.add(task);
    }
  }

  if (!Array.isArray(doc.conditions) || doc.conditions.length < 2) {
    errors.push('conditions must contain at least two entries');
  } else {
    const names = new Set();
    for (const [index, condition] of doc.conditions.entries()) {
      const label = `condition ${index + 1}`;
      if (!isObject(condition)) { errors.push(`${label} must be an object`); continue; }
      if (!isString(condition.name)) {
        errors.push(`${label} name must be a non-empty string`);
      } else if (names.has(condition.name)) {
        errors.push(`duplicate condition name ${condition.name}`);
      } else {
        names.add(condition.name);
      }
      if (!Array.isArray(condition.skills)) {
        errors.push(`${label} skills must be a list`);
      } else {
        for (const skill of condition.skills) {
          if (!isSlug(skill)) errors.push(`${label}: skill ${skill} is not a known slug`);
        }
      }
    }
  }

  if (!isInteger(doc.repetitions) || doc.repetitions < 1) errors.push('repetitions must be an integer >= 1');

  if (!Array.isArray(doc.models) || doc.models.length === 0) {
    errors.push('models must be a non-empty list');
  } else {
    for (const [index, model] of doc.models.entries()) {
      const label = `model ${index + 1}`;
      if (!isObject(model)) { errors.push(`${label} must be an object`); continue; }
      for (const field of ['role', 'provider', 'id']) {
        if (!isString(model[field])) errors.push(`${label} ${field} must be a non-empty string`);
      }
    }
  }

  if (!Array.isArray(doc.judges) || doc.judges.length < 1) {
    errors.push('judges must contain at least one entry');
  } else {
    for (const [index, judge] of doc.judges.entries()) {
      const label = `judge ${index + 1}`;
      if (!isObject(judge)) { errors.push(`${label} must be an object`); continue; }
      for (const field of ['provider', 'id']) {
        if (!isString(judge[field])) errors.push(`${label} ${field} must be a non-empty string`);
      }
    }
  }

  if (doc.artifacts !== undefined) {
    if (!Array.isArray(doc.artifacts)) {
      errors.push('artifacts must be a list');
    } else {
      const ids = new Set();
      for (const [index, artifact] of doc.artifacts.entries()) {
        const label = `artifact ${index + 1}`;
        if (!isObject(artifact)) { errors.push(`${label} must be an object`); continue; }
        if (!isString(artifact.id)) {
          errors.push(`${label} id must be a non-empty string`);
        } else if (ids.has(artifact.id)) {
          errors.push(`duplicate artifact id ${artifact.id}`);
        } else {
          ids.add(artifact.id);
        }
        if (!isRelativePath(artifact.path)) errors.push(`${label} path must be a relative path`);
        if (typeof artifact.sha256 !== 'string' || !SHA256.test(artifact.sha256)) {
          errors.push(`${label} sha256 must be a 64-hex digest`);
        }
      }
    }
  }

  if (!isObject(doc.limits)) {
    errors.push('limits must be an object');
  } else {
    if (!isPositive(doc.limits.max_output_tokens)) errors.push('limits.max_output_tokens must be > 0');
    if (!isPositive(doc.limits.timeout_seconds)) errors.push('limits.timeout_seconds must be > 0');
  }

  if (!isObject(doc.budget)) {
    errors.push('budget must be an object');
  } else {
    if (!isPositive(doc.budget.cap_usd)) errors.push('budget.cap_usd must be > 0');
    if (!isString(doc.budget.price_table_version)) errors.push('budget.price_table_version must be a non-empty string');
  }

  if (!isObject(doc.randomization)) {
    errors.push('randomization must be an object');
  } else {
    if (!isInteger(doc.randomization.seed) || doc.randomization.seed < 0 || doc.randomization.seed > MAX_SEED) {
      errors.push(`randomization.seed must be an integer between 0 and ${MAX_SEED}`);
    }
    if (doc.randomization.algorithm !== RANDOMIZATION_ALGORITHM) errors.push(`randomization.algorithm must be ${RANDOMIZATION_ALGORITHM}`);
  }

  if (!isObject(doc.analysis)) {
    errors.push('analysis must be an object');
  } else {
    const analysis = doc.analysis;
    if (analysis.unit !== 'task') errors.push('analysis.unit must be task');
    if (!isString(analysis.primary_outcome)) errors.push('analysis.primary_outcome must be a non-empty string');
    if (!isPositive(analysis.scale_max)) errors.push('analysis.scale_max must be > 0');
    if (analysis.test !== 'wilcoxon') errors.push('analysis.test must be wilcoxon');
    if (typeof analysis.alpha !== 'number' || !Number.isFinite(analysis.alpha) || analysis.alpha <= 0 || analysis.alpha >= 1) {
      errors.push('analysis.alpha must be between 0 and 1 (exclusive)');
    }
    if (!isInteger(analysis.bootstrap_resamples) || analysis.bootstrap_resamples < 100) {
      errors.push('analysis.bootstrap_resamples must be an integer >= 100');
    }
  }

  if (!isObject(doc.exclusions)) {
    errors.push('exclusions must be an object');
  } else {
    if (!Array.isArray(doc.exclusions.invalid_statuses)) {
      errors.push('exclusions.invalid_statuses must be a list');
    } else {
      for (const status of doc.exclusions.invalid_statuses) {
        if (!isString(status)) errors.push('exclusions.invalid_statuses entries must be non-empty strings');
      }
    }
    if (!isInteger(doc.exclusions.min_tasks) || doc.exclusions.min_tasks < 1) {
      errors.push('exclusions.min_tasks must be an integer >= 1');
    }
  }

  return errors;
}

/** Hash the canonical form without mutating the definition. */
export function freezeDefinition(doc) {
  const canonical = canonicalize(doc);
  const sha256 = crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
  return { sha256, canonical };
}

export function verifyDefinitionHash(doc, expected) {
  return typeof expected === 'string' && freezeDefinition(doc).sha256 === expected;
}

/** Parse YAML, validate it and return the document with its content hash. */
export function loadDefinition(file) {
  const doc = YAML.parse(fs.readFileSync(file, 'utf8'));
  const errors = validateDefinition(doc);
  if (errors.length) throw new Error(errors.join('\n'));
  return { doc, sha256: freezeDefinition(doc).sha256 };
}
