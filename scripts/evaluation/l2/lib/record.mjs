// Deterministic validation of one L2 run record
// (10-token-execution-measurement-schema.md §3).
//
// Measured or null: a missing measurement is null, never an estimate. This
// module performs no model calls and no I/O; it only returns an array of
// human-readable errors (empty when the record is valid).

const SHA256 = /^[0-9a-f]{64}$/;
const TASK_ID = /^EQ-T\d{2}$/;
const RUN_ID = /^[A-Za-z0-9._:-]+$/;
const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

const EXIT_STATUSES = ['ok', 'harness_error', 'timeout', 'empty_answer'];
const USAGE_SOURCES = ['provider_usage', 'harness_counter', null];
const TOKEN_FIELDS = ['input_tokens', 'output_tokens', 'cached_read_tokens', 'cached_write_tokens', 'reasoning_tokens', 'total_tokens'];
const COST_METHODS = ['provider_bill', 'price_table_estimate', 'free_model', 'not_available'];
const TASK_COMPLETIONS = ['complete', 'partial', 'failed', 'invalid'];
const CHECK_STATUSES = ['pass', 'fail', 'unavailable', 'timeout', 'infrastructure-error'];
const EXCLUSION_REASONS = ['harness_crash', 'timeout_before_output', 'empty_answer', 'fixture_corruption', 'check_script_bug'];
const SEED_SUPPORT = ['deterministic', 'best-effort', 'unsupported', 'unknown'];

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isNonNegativeInteger = (value) => Number.isInteger(value) && value >= 0;
const isNonNegativeNumber = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isSha256 = (value) => typeof value === 'string' && SHA256.test(value);

function checkString(errors, value, label, { pattern, minLength = 1 } = {}) {
  if (typeof value !== 'string' || value.length < minLength) {
    errors.push(`${label} must be a string of at least ${minLength} character${minLength === 1 ? '' : 's'}`);
    return false;
  }
  if (pattern && !pattern.test(value)) {
    errors.push(`${label} has an invalid format`);
    return false;
  }
  return true;
}

function checkSha256(errors, value, label) {
  if (!isSha256(value)) {
    errors.push(`${label} must be 64 lowercase hex characters`);
    return false;
  }
  return true;
}

function checkInteger(errors, value, label, { nullable = false } = {}) {
  if (nullable && value === null) return true;
  if (!isNonNegativeInteger(value)) {
    errors.push(`${label} must be an integer >= 0${nullable ? ' or null' : ''}`);
    return false;
  }
  return true;
}

function checkIsoTimestamp(errors, value, label) {
  if (typeof value !== 'string' || !ISO_TIMESTAMP.test(value) || Number.isNaN(Date.parse(value))) {
    errors.push(`${label} must be an ISO-8601 UTC timestamp`);
    return false;
  }
  return true;
}

export function validateRunRecord(record) {
  const errors = [];
  if (!isPlainObject(record)) return ['record must be an object'];

  checkString(errors, record.run_id, 'run_id', { pattern: RUN_ID });
  checkString(errors, record.experiment_id, 'experiment_id', { minLength: 3 });
  checkSha256(errors, record.definition_sha256, 'definition_sha256');
  if (typeof record.task_id !== 'string' || !TASK_ID.test(record.task_id)) {
    errors.push('task_id must match EQ-T<two digits>');
  }
  checkString(errors, record.condition_code, 'condition_code');

  if (!isPlainObject(record.answerer)) {
    errors.push('answerer must be an object');
  } else {
    const answerer = record.answerer;
    checkString(errors, answerer.provider, 'answerer.provider');
    checkString(errors, answerer.model_id, 'answerer.model_id');
    for (const field of ['variant', 'reasoning_effort']) {
      if (answerer[field] !== undefined && answerer[field] !== null && typeof answerer[field] !== 'string') {
        errors.push(`answerer.${field} must be a string or null`);
      }
    }
    for (const field of ['temperature', 'top_p']) {
      if (answerer[field] !== undefined && answerer[field] !== null && !isNonNegativeNumber(answerer[field])) {
        errors.push(`answerer.${field} must be a non-negative number or null`);
      }
    }
    for (const field of ['max_output_tokens', 'context_window']) {
      if (answerer[field] !== undefined && answerer[field] !== null && !(Number.isInteger(answerer[field]) && answerer[field] >= 1)) {
        errors.push(`answerer.${field} must be a positive integer or null`);
      }
    }
    if (answerer.seed_sent !== undefined && typeof answerer.seed_sent !== 'boolean') errors.push('answerer.seed_sent must be a boolean');
    if (answerer.seed_value !== undefined && answerer.seed_value !== null && !Number.isInteger(answerer.seed_value)) {
      errors.push('answerer.seed_value must be an integer or null');
    }
    if (answerer.seed_support !== undefined && !SEED_SUPPORT.includes(answerer.seed_support)) {
      errors.push(`answerer.seed_support must be one of ${SEED_SUPPORT.join(', ')}`);
    }
  }

  const startedValid = checkIsoTimestamp(errors, record.started_at, 'started_at');
  const finishedValid = checkIsoTimestamp(errors, record.finished_at, 'finished_at');
  if (startedValid && finishedValid && Date.parse(record.finished_at) < Date.parse(record.started_at)) {
    errors.push('finished_at must not be before started_at');
  }

  if (!EXIT_STATUSES.includes(record.exit_status)) errors.push(`exit_status must be one of ${EXIT_STATUSES.join(', ')}`);
  checkInteger(errors, record.tool_calls, 'tool_calls');
  checkInteger(errors, record.tool_failures, 'tool_failures');

  if (!isPlainObject(record.usage)) {
    errors.push('usage must be an object');
  } else {
    const usage = record.usage;
    if (!USAGE_SOURCES.includes(usage.source)) errors.push('usage.source must be provider_usage, harness_counter or null');
    for (const field of TOKEN_FIELDS) {
      const value = usage[field];
      if (value === undefined || value === null) continue;
      if (!isNonNegativeInteger(value)) errors.push(`usage.${field} must be a non-negative integer or null`);
    }
    if (usage.source === null) {
      for (const field of TOKEN_FIELDS) {
        if (usage[field] !== undefined && usage[field] !== null) errors.push(`usage.${field} must be null when usage.source is null`);
      }
    }
    if (usage.raw_usage_sha256 !== undefined && usage.raw_usage_sha256 !== null && !isSha256(usage.raw_usage_sha256)) {
      errors.push('usage.raw_usage_sha256 must be 64 lowercase hex characters or null');
    }
    if (usage.cached_tokens_are_subset_of_input !== undefined && usage.cached_tokens_are_subset_of_input !== null && typeof usage.cached_tokens_are_subset_of_input !== 'boolean') {
      errors.push('usage.cached_tokens_are_subset_of_input must be a boolean or null');
    }
  }

  if (!isPlainObject(record.cost)) {
    errors.push('cost must be an object');
  } else {
    const cost = record.cost;
    if (!Object.hasOwn(cost, 'amount_usd')) errors.push('cost.amount_usd is required');
    else if (cost.amount_usd !== null && !isNonNegativeNumber(cost.amount_usd)) errors.push('cost.amount_usd must be a non-negative number or null');
    if (!COST_METHODS.includes(cost.method)) {
      errors.push(`cost.method must be one of ${COST_METHODS.join(', ')}`);
    } else if (cost.method === 'provider_bill' || cost.method === 'price_table_estimate') {
      // A bill or an estimate is a number; it is never absent.
      if (!isNonNegativeNumber(cost.amount_usd)) errors.push(`cost.amount_usd must be a non-negative number when cost.method is ${cost.method}`);
      if (cost.method === 'price_table_estimate' && (typeof cost.price_table_version !== 'string' || cost.price_table_version.length === 0)) {
        errors.push('cost.price_table_version is required when cost.method is price_table_estimate');
      }
    } else if (cost.method === 'not_available') {
      if (cost.amount_usd !== null) errors.push('cost.amount_usd must be null when cost.method is not_available');
    } else if (cost.method === 'free_model') {
      if (cost.amount_usd !== 0) errors.push('cost.amount_usd must be 0 when cost.method is free_model');
    }
    if (cost.price_table_version !== undefined && cost.price_table_version !== null && typeof cost.price_table_version !== 'string') {
      errors.push('cost.price_table_version must be a string or null');
    }
    // No cost is asserted without a measured usage source: with source null the
    // only honest method is not_available, even for a free-model zero.
    if (record.usage?.source === null && cost.method !== 'not_available') {
      errors.push('cost.method must be not_available when usage.source is null');
    }
  }

  checkInteger(errors, record.corrective_iterations, 'corrective_iterations', { nullable: true });
  checkInteger(errors, record.test_failures, 'test_failures');
  if (!TASK_COMPLETIONS.includes(record.task_completion)) {
    errors.push(`task_completion must be one of ${TASK_COMPLETIONS.join(', ')}`);
  }

  if (!isPlainObject(record.answer)) {
    errors.push('answer must be an object');
  } else {
    checkString(errors, record.answer.path, 'answer.path');
    checkSha256(errors, record.answer.sha256, 'answer.sha256');
    checkInteger(errors, record.answer.word_count, 'answer.word_count');
  }

  if (!Array.isArray(record.checks)) {
    errors.push('checks must be an array');
  } else {
    record.checks.forEach((check, index) => {
      const at = `checks[${index}]`;
      if (!isPlainObject(check)) {
        errors.push(`${at} must be an object`);
        return;
      }
      checkString(errors, check.id, `${at}.id`);
      if (!CHECK_STATUSES.includes(check.status)) errors.push(`${at}.status must be one of ${CHECK_STATUSES.join(', ')}`);
      if (check.exit_code !== undefined && check.exit_code !== null && !Number.isInteger(check.exit_code)) {
        errors.push(`${at}.exit_code must be an integer or null`);
      }
      if (check.duration_seconds !== undefined && check.duration_seconds !== null && !isNonNegativeNumber(check.duration_seconds)) {
        errors.push(`${at}.duration_seconds must be a non-negative number or null`);
      }
      if (check.log_sha256 !== undefined && check.log_sha256 !== null && !isSha256(check.log_sha256)) {
        errors.push(`${at}.log_sha256 must be 64 lowercase hex characters or null`);
      }
    });
  }

  if (record.judges !== undefined) {
    if (!Array.isArray(record.judges)) {
      errors.push('judges must be an array when present');
    } else {
      record.judges.forEach((judge, index) => {
        const at = `judges[${index}]`;
        if (!isPlainObject(judge)) {
          errors.push(`${at} must be an object`);
          return;
        }
        checkString(errors, judge.judge_id, `${at}.judge_id`);
        if (typeof judge.rubric_version !== 'string') errors.push(`${at}.rubric_version must be a string`);
        if (!isPlainObject(judge.scores)) {
          errors.push(`${at}.scores must be an object`);
        } else {
          for (const [criterion, score] of Object.entries(judge.scores)) {
            if (!Number.isInteger(score) || score < 0 || score > 4) errors.push(`${at}.scores.${criterion} must be an integer from 0 to 4`);
          }
        }
        if (!Object.hasOwn(judge, 'total')) errors.push(`${at}.total is required`);
        else if (judge.total !== null && !isNonNegativeNumber(judge.total)) errors.push(`${at}.total must be a non-negative number or null`);
        if (judge.notes_sha256 !== undefined && judge.notes_sha256 !== null && !isSha256(judge.notes_sha256)) {
          errors.push(`${at}.notes_sha256 must be 64 lowercase hex characters or null`);
        }
      });
    }
  }

  if (record.adjudication !== undefined) {
    if (!isPlainObject(record.adjudication)) {
      errors.push('adjudication must be an object when present');
    } else {
      const adjudication = record.adjudication;
      checkString(errors, adjudication.judge_id, 'adjudication.judge_id');
      if (!Object.hasOwn(adjudication, 'total')) errors.push('adjudication.total is required');
      else if (adjudication.total !== null && !isNonNegativeNumber(adjudication.total)) errors.push('adjudication.total must be a non-negative number or null');
      if (adjudication.criteria !== undefined) {
        if (!isPlainObject(adjudication.criteria)) errors.push('adjudication.criteria must be an object');
        else for (const [criterion, score] of Object.entries(adjudication.criteria)) {
          if (!Number.isInteger(score) || score < 0 || score > 4) errors.push(`adjudication.criteria.${criterion} must be an integer from 0 to 4`);
        }
      }
      if (Array.isArray(record.judges) && record.judges.some((judge) => judge?.judge_id === adjudication.judge_id)) {
        errors.push('adjudication.judge_id must not duplicate a judge_id');
      }
    }
  }

  if (record.exclusion === null) {
    // Included run.
  } else if (record.exclusion === undefined) {
    errors.push('exclusion is required (null when the run is included)');
  } else if (!isPlainObject(record.exclusion)) {
    errors.push('exclusion must be null or an object');
  } else {
    const exclusion = record.exclusion;
    if (!EXCLUSION_REASONS.includes(exclusion.reason)) errors.push(`exclusion.reason must be one of ${EXCLUSION_REASONS.join(', ')}`);
    if (exclusion.decided_before_results !== true) errors.push('exclusion.decided_before_results must be true');
    if (exclusion.replaced_by !== undefined && typeof exclusion.replaced_by !== 'string') errors.push('exclusion.replaced_by must be a string');
  }

  // Optional fields from the full schema are checked when present.
  for (const field of ['system_prompt_sha256', 'task_prompt_sha256']) {
    if (record[field] !== undefined) checkSha256(errors, record[field], field);
  }
  if (record.duration_seconds !== undefined && !isNonNegativeNumber(record.duration_seconds)) {
    errors.push('duration_seconds must be a non-negative number');
  }
  if (record.fixture !== undefined) {
    if (!isPlainObject(record.fixture)) {
      errors.push('fixture must be an object');
    } else {
      if (typeof record.fixture.repository !== 'string' || !/^https?:\/\//.test(record.fixture.repository)) errors.push('fixture.repository must be an http(s) URL');
      if (typeof record.fixture.commit !== 'string' || !/^[0-9a-f]{40}$/.test(record.fixture.commit)) errors.push('fixture.commit must be 40 lowercase hex characters');
      if (record.fixture.lockfile_sha256 !== undefined) checkSha256(errors, record.fixture.lockfile_sha256, 'fixture.lockfile_sha256');
    }
  }
  if (record.skill_bundle !== undefined) {
    const bundle = record.skill_bundle;
    if (!isPlainObject(bundle)) {
      errors.push('skill_bundle must be an object');
    } else {
      if (!Array.isArray(bundle.ids) || !bundle.ids.every((id) => typeof id === 'string')) errors.push('skill_bundle.ids must be an array of strings');
      else if (new Set(bundle.ids).size !== bundle.ids.length) errors.push('skill_bundle.ids must be unique');
      if (!Array.isArray(bundle.files)) {
        errors.push('skill_bundle.files must be an array');
      } else {
        bundle.files.forEach((file, index) => {
          const at = `skill_bundle.files[${index}]`;
          if (!isPlainObject(file)) {
            errors.push(`${at} must be an object`);
            return;
          }
          checkString(errors, file.id, `${at}.id`);
          checkString(errors, file.path, `${at}.path`);
          checkSha256(errors, file.sha256, `${at}.sha256`);
          if (file.tokens !== undefined && file.tokens !== null && !isNonNegativeInteger(file.tokens)) errors.push(`${at}.tokens must be a non-negative integer or null`);
        });
      }
      if (bundle.total_tokens !== undefined && bundle.total_tokens !== null && !isNonNegativeInteger(bundle.total_tokens)) {
        errors.push('skill_bundle.total_tokens must be a non-negative integer or null');
      }
      if (typeof bundle.preloaded !== 'boolean') errors.push('skill_bundle.preloaded must be a boolean');
    }
  }

  return errors;
}
