import test from 'node:test';
import assert from 'node:assert/strict';

import { createLedger, reserve, reconcile, ledgerStatus, validateLedger } from '../evaluation/l2/lib/ledger.mjs';
import { validateRunRecord } from '../evaluation/l2/lib/record.mjs';

const PRICE_TABLE = 'snapshot-2026-12-10';

function ledgerWith(cap = 1) {
  return createLedger({ cap_usd: cap, price_table_version: PRICE_TABLE });
}

function reserveAnswer(ledger, overrides = {}) {
  return reserve(ledger, {
    label: 'answer',
    inputTokensUpperBound: 1000,
    maxOutputTokens: 500,
    priceInPerMillion: 1.5,
    priceOutPerMillion: 3,
    ...overrides
  });
}

const sha = (char) => char.repeat(64);

function validRecord() {
  return {
    run_id: 'EQ-T01-C2-r01',
    experiment_id: 'primary-comparative-v1',
    definition_sha256: sha('a'),
    task_id: 'EQ-T01',
    condition_code: 'B',
    answerer: {
      provider: 'example-provider',
      model_id: 'example-model-v1',
      variant: null,
      reasoning_effort: null,
      temperature: null,
      top_p: null,
      max_output_tokens: 4096,
      context_window: 128000,
      seed_sent: false,
      seed_value: null,
      seed_support: 'unknown'
    },
    system_prompt_sha256: sha('e'),
    task_prompt_sha256: sha('f'),
    fixture: { repository: 'https://example.invalid/fixture', commit: '1'.repeat(40), lockfile_sha256: sha('2') },
    skill_bundle: {
      ids: ['example-skill-a', 'example-skill-b'],
      files: [
        { id: 'example-skill-a', path: 'skills/example-skill-a/SKILL.md', sha256: sha('3'), tokens: 2200 },
        { id: 'example-skill-b', path: 'skills/example-skill-b/SKILL.md', sha256: sha('4'), tokens: null }
      ],
      total_tokens: 2200,
      preloaded: true
    },
    started_at: '2026-12-11T10:00:00Z',
    finished_at: '2026-12-11T10:06:00Z',
    duration_seconds: 360,
    exit_status: 'ok',
    tool_calls: 12,
    tool_failures: 1,
    usage: {
      source: 'provider_usage',
      input_tokens: 16000,
      output_tokens: 1500,
      cached_read_tokens: 0,
      cached_write_tokens: 0,
      reasoning_tokens: null,
      total_tokens: 17500,
      cached_tokens_are_subset_of_input: true,
      raw_usage_sha256: sha('b')
    },
    cost: { amount_usd: 0.0123, method: 'price_table_estimate', price_table_version: PRICE_TABLE },
    corrective_iterations: 1,
    test_failures: 0,
    task_completion: 'complete',
    answer: { path: '/tmp/junamis-l2/answers/EQ-T01-C2-r01.md', sha256: sha('c'), word_count: 450 },
    checks: [
      { id: 'T01-BUILD', status: 'pass', exit_code: 0, duration_seconds: 12.1, log_sha256: sha('d') },
      { id: 'T01-TEST', status: 'timeout', exit_code: null, duration_seconds: 120, log_sha256: null }
    ],
    judges: [{ judge_id: 'J1', rubric_version: '1', scores: { R1: 3, R2: 2 }, total: 5, notes_sha256: null }],
    exclusion: null
  };
}

// ---------------------------------------------------------------------------
// Ledger
// ---------------------------------------------------------------------------

test('createLedger returns the v1 ledger shape', () => {
  assert.deepEqual(ledgerWith(5), {
    schema: 'junamis.l2_budget_ledger.v1',
    cap_usd: 5,
    price_table_version: PRICE_TABLE,
    reserved_usd: 0,
    spent_usd: 0,
    entries: []
  });
});

test('createLedger rejects an invalid cap and price table version', () => {
  assert.throws(() => createLedger({ cap_usd: 0, price_table_version: PRICE_TABLE }), /cap_usd/);
  assert.throws(() => createLedger({ cap_usd: 1, price_table_version: '' }), /price_table_version/);
});

test('reserve records the worst-case amount and holds it', () => {
  const ledger = ledgerWith();
  const entry = reserveAnswer(ledger);
  // 1000 * 1.5 / 1e6 + 500 * 3 / 1e6 = 0.0015 + 0.0015
  assert.equal(entry.reserved_usd, 0.003);
  assert.equal(entry.status, 'reserved');
  assert.equal(entry.actual_usd, null);
  assert.equal(entry.label, 'answer');
  assert.match(entry.id, /^L\d{6}$/);
  assert.equal(entry.input_tokens_upper, 1000);
  assert.equal(entry.max_output_tokens, 500);
  assert.equal(entry.price_in_per_million, 1.5);
  assert.equal(entry.price_out_per_million, 3);
  assert.equal(entry.price_table_version, PRICE_TABLE);
  assert.equal(ledger.reserved_usd, 0.003);
  assert.equal(ledger.spent_usd, 0);
  assert.equal(ledger.entries.length, 1);
});

test('reserve refuses a call that would exceed the cap and leaves the ledger unchanged', () => {
  const ledger = ledgerWith(0.002);
  assert.throws(() => reserveAnswer(ledger), /budget cap exceeded/);
  assert.equal(ledger.entries.length, 0);
  assert.equal(ledger.reserved_usd, 0);
  assert.equal(ledger.spent_usd, 0);
});

test('reserve counts reconciled spend against the cap', () => {
  const ledger = ledgerWith(0.004);
  const entry = reserveAnswer(ledger); // reserves 0.003
  reconcile(ledger, entry.id, { actualInputTokens: 1000, actualOutputTokens: 500, priceInPerMillion: 1.5, priceOutPerMillion: 3 });
  const second = reserveAnswer(ledger, { inputTokensUpperBound: 100, maxOutputTokens: 0, priceInPerMillion: 1, priceOutPerMillion: 0 }); // 0.0001
  assert.equal(second.reserved_usd, 0.0001);
  assert.throws(
    () => reserveAnswer(ledger, { inputTokensUpperBound: 1000, maxOutputTokens: 0, priceInPerMillion: 1, priceOutPerMillion: 0 }), // 0.001
    /budget cap exceeded/
  );
});

test('reconcile moves the reservation into spent', () => {
  const ledger = ledgerWith();
  const entry = reserveAnswer(ledger);
  const result = reconcile(ledger, entry.id, {
    actualInputTokens: 400,
    actualOutputTokens: 200,
    priceInPerMillion: 1.5,
    priceOutPerMillion: 3
  });
  assert.equal(result.status, 'reconciled');
  assert.equal(result.actual_usd, 0.0012); // 0.0006 + 0.0006
  assert.equal(ledger.reserved_usd, 0);
  assert.equal(ledger.spent_usd, 0.0012);
});

test('missing usage keeps the reservation and marks the entry unreconciled', () => {
  const ledger = ledgerWith(0.003);
  const entry = reserveAnswer(ledger);
  const result = reconcile(ledger, entry.id, { missing: true, reason: 'provider returned no usage' });
  assert.equal(result.status, 'unreconciled');
  assert.equal(result.reason, 'provider returned no usage');
  assert.equal(result.actual_usd, null);
  assert.equal(ledger.reserved_usd, 0.003);
  assert.equal(ledger.spent_usd, 0);
  // The kept reservation still blocks the cap.
  assert.throws(
    () => reserve(ledger, { label: 'retry', inputTokensUpperBound: 1, maxOutputTokens: 0, priceInPerMillion: 1, priceOutPerMillion: 0 }),
    /budget cap exceeded/
  );
});

test('an unreconciled entry can be reconciled once measured usage arrives', () => {
  const ledger = ledgerWith();
  const entry = reserveAnswer(ledger);
  reconcile(ledger, entry.id, { missing: true, reason: 'no usage' });
  reconcile(ledger, entry.id, { actualInputTokens: 100, actualOutputTokens: 50, priceInPerMillion: 1.5, priceOutPerMillion: 3 });
  assert.equal(entry.status, 'reconciled');
  assert.equal(entry.actual_usd, 0.0003);
  assert.equal(entry.reason, undefined);
  assert.equal(ledger.reserved_usd, 0);
  assert.equal(ledger.spent_usd, 0.0003);
});

test('reconcile rejects unknown and already reconciled entries', () => {
  const ledger = ledgerWith();
  const entry = reserveAnswer(ledger);
  assert.throws(() => reconcile(ledger, 'missing', { missing: true, reason: 'x' }), /unknown ledger entry/);
  reconcile(ledger, entry.id, { actualInputTokens: 0, actualOutputTokens: 0, priceInPerMillion: 1.5, priceOutPerMillion: 3 });
  assert.throws(
    () => reconcile(ledger, entry.id, { actualInputTokens: 0, actualOutputTokens: 0, priceInPerMillion: 1.5, priceOutPerMillion: 3 }),
    /already reconciled/
  );
});

test('reconcile rejects prices that differ from the reserved terms', () => {
  const ledger = ledgerWith();
  const entry = reserveAnswer(ledger);
  assert.throws(
    () => reconcile(ledger, entry.id, { actualInputTokens: 100, actualOutputTokens: 50, priceInPerMillion: 9, priceOutPerMillion: 3 }),
    /price mismatch/
  );
  assert.throws(
    () => reconcile(ledger, entry.id, { actualInputTokens: 100, actualOutputTokens: 50, priceInPerMillion: 1.5, priceOutPerMillion: 0 }),
    /price mismatch/
  );
  assert.equal(entry.status, 'reserved');
  assert.equal(ledger.reserved_usd, 0.003);
  assert.deepEqual(validateLedger(ledger), []);
});

test('reconcile rejects actual tokens above the reserved bounds', () => {
  const ledger = ledgerWith();
  const entry = reserveAnswer(ledger, { inputTokensUpperBound: 100, maxOutputTokens: 50 });
  assert.throws(
    () => reconcile(ledger, entry.id, { actualInputTokens: 101, actualOutputTokens: 0, priceInPerMillion: 1.5, priceOutPerMillion: 3 }),
    /exceeds the reserved upper bound/
  );
  assert.throws(
    () => reconcile(ledger, entry.id, { actualInputTokens: 0, actualOutputTokens: 51, priceInPerMillion: 1.5, priceOutPerMillion: 3 }),
    /exceeds the reserved maximum/
  );
  assert.equal(entry.status, 'reserved');
  assert.deepEqual(validateLedger(ledger), []);
});

test('reconcile rejects an actual that would exceed the cap', () => {
  const ledger = ledgerWith(0.002);
  const entry = reserve(ledger, { label: 'call', inputTokensUpperBound: 1000, maxOutputTokens: 0, priceInPerMillion: 2, priceOutPerMillion: 0 }); // 0.002
  ledger.cap_usd = 0.001; // force a cap-violating projection
  assert.throws(
    () => reconcile(ledger, entry.id, { actualInputTokens: 1000, actualOutputTokens: 0, priceInPerMillion: 2, priceOutPerMillion: 0 }),
    /would exceed cap/
  );
  assert.equal(entry.status, 'reserved');
  assert.equal(ledger.reserved_usd, 0.002);
});

test('mutations leave a valid ledger behind', () => {
  const ledger = ledgerWith(0.01);
  const entry = reserveAnswer(ledger);
  reconcile(ledger, entry.id, { actualInputTokens: 400, actualOutputTokens: 200, priceInPerMillion: 1.5, priceOutPerMillion: 3 });
  assert.deepEqual(validateLedger(ledger), []);
  // A rejected mutation does not change the previous valid state.
  assert.throws(
    () => reconcile(ledger, entry.id, { actualInputTokens: 1, actualOutputTokens: 1, priceInPerMillion: 1.5, priceOutPerMillion: 3 }),
    /already reconciled/
  );
  assert.deepEqual(validateLedger(ledger), []);
  assert.equal(entry.status, 'reconciled');
});

test('reserve refuses a ledger with cap 0 or malformed entries', () => {
  const zeroCap = ledgerWith(1);
  zeroCap.cap_usd = 0;
  assert.throws(() => reserveAnswer(zeroCap), /invalid ledger/);

  const malformed = ledgerWith(1);
  malformed.entries.push({ id: 'x', label: '', status: 'bogus', reserved_usd: -1, actual_usd: 2, created_at: 'not-a-date' });
  assert.throws(() => reserveAnswer(malformed), /invalid ledger/);
  assert.equal(malformed.entries.length, 1);
});

test('ledgerStatus reports totals and entry counts', () => {
  const ledger = ledgerWith();
  const a = reserveAnswer(ledger, { label: 'a', inputTokensUpperBound: 1000, maxOutputTokens: 0, priceInPerMillion: 1, priceOutPerMillion: 0 }); // 0.001
  const b = reserveAnswer(ledger, { label: 'b', inputTokensUpperBound: 2000, maxOutputTokens: 0, priceInPerMillion: 1, priceOutPerMillion: 0 }); // 0.002
  const c = reserveAnswer(ledger, { label: 'c', inputTokensUpperBound: 3000, maxOutputTokens: 0, priceInPerMillion: 1, priceOutPerMillion: 0 }); // 0.003
  reconcile(ledger, a.id, { actualInputTokens: 500, actualOutputTokens: 0, priceInPerMillion: 1, priceOutPerMillion: 0 }); // 0.0005 spent
  reconcile(ledger, b.id, { missing: true, reason: 'no usage' });
  assert.deepEqual(ledgerStatus(ledger), {
    cap_usd: 1,
    reserved_usd: 0.005,
    spent_usd: 0.0005,
    remaining_usd: 0.9945,
    entries_by_status: { reserved: 1, reconciled: 1, unreconciled: 1 }
  });
  assert.equal(c.status, 'reserved');
});

test('money is accumulated in integer micro-dollars without drift', () => {
  const ledger = ledgerWith();
  for (let i = 0; i < 3; i += 1) {
    reserve(ledger, { label: `r${i}`, inputTokensUpperBound: 1, maxOutputTokens: 0, priceInPerMillion: 1.000001, priceOutPerMillion: 0 });
  }
  assert.equal(ledger.reserved_usd, 0.000003);
  assert.equal(ledgerStatus(ledger).reserved_usd, 0.000003);
});

test('validateLedger accepts a consistent ledger', () => {
  const ledger = ledgerWith(0.01);
  const entry = reserveAnswer(ledger);
  reconcile(ledger, entry.id, { actualInputTokens: 400, actualOutputTokens: 200, priceInPerMillion: 1.5, priceOutPerMillion: 3 });
  reserveAnswer(ledger, { label: 'pending', inputTokensUpperBound: 100, maxOutputTokens: 0 });
  assert.deepEqual(validateLedger(ledger), []);
});

test('validateLedger reports structural and accounting errors', () => {
  const ledger = ledgerWith(0.01);
  const entry = reserveAnswer(ledger);
  reconcile(ledger, entry.id, { actualInputTokens: 500, actualOutputTokens: 0, priceInPerMillion: 1.5, priceOutPerMillion: 3 });
  assert.deepEqual(validateLedger(ledger), []);

  const broken = structuredClone(ledger);
  broken.cap_usd = 0;
  broken.reserved_usd = -1;
  broken.spent_usd = 0.5;
  broken.entries[0].actual_usd = null;
  const errors = validateLedger(broken);
  assert.ok(errors.some((error) => error.includes('cap_usd')), errors.join('\n'));
  assert.ok(errors.some((error) => error.includes('reserved_usd')), errors.join('\n'));
  assert.ok(errors.some((error) => error.includes('spent_usd')), errors.join('\n'));
  assert.ok(errors.some((error) => error.includes('actual_usd')), errors.join('\n'));
});

test('validateLedger detects a dropped unreconciled reservation', () => {
  const ledger = ledgerWith(0.01);
  const entry = reserveAnswer(ledger);
  reconcile(ledger, entry.id, { missing: true, reason: 'no usage' });
  assert.deepEqual(validateLedger(ledger), []);
  ledger.reserved_usd = 0;
  assert.ok(validateLedger(ledger).some((error) => error.includes('reserved_usd')));
});

test('validateLedger detects an entry counted as both reserved and spent', () => {
  const ledger = ledgerWith(0.01);
  const entry = reserveAnswer(ledger);
  reconcile(ledger, entry.id, { actualInputTokens: 100, actualOutputTokens: 0, priceInPerMillion: 1.5, priceOutPerMillion: 3 });
  // Pretend the reconciled entry is still an outstanding reservation.
  ledger.reserved_usd = 0.003;
  const errors = validateLedger(ledger);
  assert.ok(errors.some((error) => error.includes('reserved_usd')), errors.join('\n'));
});

test('validateLedger rejects duplicate ids and malformed entries', () => {
  const ledger = ledgerWith(0.01);
  reserveAnswer(ledger);
  const broken = structuredClone(ledger);
  broken.entries.push({ ...broken.entries[0], status: 'bogus', actual_usd: 1 });
  const errors = validateLedger(broken);
  assert.ok(errors.some((error) => error.includes('duplicates')), errors.join('\n'));
  assert.ok(errors.some((error) => error.includes('status')), errors.join('\n'));
});

// ---------------------------------------------------------------------------
// Run record
// ---------------------------------------------------------------------------

test('validateRunRecord accepts a fully populated valid record', () => {
  assert.deepEqual(validateRunRecord(validRecord()), []);
});

test('validateRunRecord validates adjudication', () => {
  const record = validRecord();
  record.adjudication = { judge_id: 'J3', total: 20, criteria: { R1: 4, R2: 3 } };
  assert.deepEqual(validateRunRecord(record), []);
  record.adjudication = { judge_id: 'J1', total: 20 };
  assert.ok(validateRunRecord(record).some((error) => error.includes('must not duplicate a judge_id')));
  record.adjudication = { judge_id: 'J3', total: 20, criteria: { R1: 9 } };
  assert.ok(validateRunRecord(record).some((error) => error.includes('adjudication.criteria.R1')));
  record.adjudication = { judge_id: 'J3' };
  assert.ok(validateRunRecord(record).some((error) => error.includes('adjudication.total is required')));
});

test('validateRunRecord accepts a record with no usage and all token fields null', () => {
  const record = validRecord();
  record.usage = {
    source: null,
    input_tokens: null,
    output_tokens: null,
    cached_read_tokens: null,
    cached_write_tokens: null,
    reasoning_tokens: null,
    total_tokens: null,
    raw_usage_sha256: null
  };
  record.cost = { amount_usd: null, method: 'not_available', price_table_version: null };
  assert.deepEqual(validateRunRecord(record), []);
});

test('validateRunRecord rejects token numbers when usage.source is null', () => {
  const record = validRecord();
  record.usage = { source: null, input_tokens: 16000, output_tokens: null };
  const errors = validateRunRecord(record);
  assert.ok(errors.some((error) => error.includes('usage.input_tokens')), errors.join('\n'));
});

test('validateRunRecord rejects an amount for not_available cost', () => {
  const record = validRecord();
  record.cost = { amount_usd: 0.01, method: 'not_available' };
  const errors = validateRunRecord(record);
  assert.ok(errors.some((error) => error.includes('cost.amount_usd')), errors.join('\n'));
});

test('validateRunRecord rejects a null amount for free_model cost', () => {
  const record = validRecord();
  record.cost = { amount_usd: null, method: 'free_model' };
  const errors = validateRunRecord(record);
  assert.ok(errors.some((error) => error.includes('cost.amount_usd')), errors.join('\n'));

  record.cost = { amount_usd: 0, method: 'free_model' };
  assert.deepEqual(validateRunRecord(record), []);
});

test('validateRunRecord enforces the full cost method matrix', () => {
  const cases = [
    { method: 'provider_bill', amount_usd: 0.5, price_table_version: null, expected: [] },
    { method: 'provider_bill', amount_usd: null, price_table_version: null, expected: ['cost.amount_usd'] },
    { method: 'price_table_estimate', amount_usd: 0.5, price_table_version: 'v1', expected: [] },
    { method: 'price_table_estimate', amount_usd: 0.5, price_table_version: null, expected: ['cost.price_table_version'] },
    { method: 'price_table_estimate', amount_usd: null, price_table_version: 'v1', expected: ['cost.amount_usd'] },
    { method: 'not_available', amount_usd: null, price_table_version: null, expected: [] },
    { method: 'not_available', amount_usd: 0, price_table_version: null, expected: ['cost.amount_usd'] },
    { method: 'free_model', amount_usd: 0, price_table_version: null, expected: [] },
    { method: 'free_model', amount_usd: null, price_table_version: null, expected: ['cost.amount_usd'] },
    { method: 'free_model', amount_usd: 0.1, price_table_version: null, expected: ['cost.amount_usd'] }
  ];
  for (const { method, amount_usd, price_table_version, expected } of cases) {
    const record = validRecord();
    record.cost = { amount_usd, method, price_table_version };
    const errors = validateRunRecord(record);
    for (const needle of expected) {
      assert.ok(errors.some((error) => error.includes(needle)), `${method}/${amount_usd}: ${needle}\n${errors.join('\n')}`);
    }
    if (expected.length === 0) assert.deepEqual(errors, [], `${method}/${amount_usd}`);
  }
});

test('validateRunRecord rejects a cost when usage.source is null', () => {
  const record = validRecord();
  record.usage = {
    source: null,
    input_tokens: null,
    output_tokens: null,
    cached_read_tokens: null,
    cached_write_tokens: null,
    reasoning_tokens: null,
    total_tokens: null
  };
  for (const cost of [
    { amount_usd: 0.01, method: 'price_table_estimate', price_table_version: 'v1' },
    { amount_usd: 0.01, method: 'provider_bill' },
    { amount_usd: 0, method: 'free_model' }
  ]) {
    record.cost = cost;
    const errors = validateRunRecord(record);
    assert.ok(
      errors.some((error) => error.includes('cost.method must be not_available when usage.source is null')),
      `${cost.method}\n${errors.join('\n')}`
    );
  }
  record.cost = { amount_usd: null, method: 'not_available' };
  assert.deepEqual(validateRunRecord(record), []);
});

test('validateRunRecord rejects bad enums, hashes, ids and counters', () => {
  const record = validRecord();
  record.exit_status = 'unknown';
  record.task_completion = 'done';
  record.checks[0].status = 'skipped';
  record.usage.source = 'estimated';
  record.cost.method = 'guess';
  record.definition_sha256 = 'ABC';
  record.answer.sha256 = 'short';
  record.task_id = 'T01';
  record.tool_calls = -1;
  record.test_failures = 1.5;
  record.exclusion = { reason: 'because', decided_before_results: false };
  const errors = validateRunRecord(record);
  for (const needle of [
    'exit_status',
    'task_completion',
    'checks[0].status',
    'usage.source',
    'cost.method',
    'definition_sha256',
    'answer.sha256',
    'task_id',
    'tool_calls',
    'test_failures',
    'exclusion.reason',
    'exclusion.decided_before_results'
  ]) {
    assert.ok(errors.some((error) => error.includes(needle)), `${needle}\n${errors.join('\n')}`);
  }
});

test('validateRunRecord rejects out-of-range judge scores', () => {
  const record = validRecord();
  record.judges = [{ judge_id: 'J1', rubric_version: '1', scores: { R1: 5, R2: -1 }, total: null }];
  const errors = validateRunRecord(record);
  assert.ok(errors.some((error) => error.includes('judges[0].scores.R1')), errors.join('\n'));
  assert.ok(errors.some((error) => error.includes('judges[0].scores.R2')), errors.join('\n'));
});

test('validateRunRecord rejects bad timestamps and reversed ranges', () => {
  const record = validRecord();
  record.started_at = '2026-12-11T10:00:00Z';
  record.finished_at = '2026-12-11T09:00:00Z';
  let errors = validateRunRecord(record);
  assert.ok(errors.some((error) => error.includes('finished_at must not be before started_at')), errors.join('\n'));

  record.started_at = '2026-12-11 10:00';
  record.finished_at = 'yesterday';
  errors = validateRunRecord(record);
  assert.ok(errors.some((error) => error.includes('started_at')), errors.join('\n'));
  assert.ok(errors.some((error) => error.includes('finished_at')), errors.join('\n'));
});

test('validateRunRecord rejects missing required fields', () => {
  const errors = validateRunRecord({});
  assert.ok(errors.length > 0);
  for (const needle of [
    'run_id',
    'experiment_id',
    'definition_sha256',
    'task_id',
    'condition_code',
    'answerer',
    'started_at',
    'finished_at',
    'exit_status',
    'tool_calls',
    'tool_failures',
    'usage',
    'cost',
    'corrective_iterations',
    'test_failures',
    'task_completion',
    'answer',
    'checks',
    'exclusion'
  ]) {
    assert.ok(errors.some((error) => error.includes(needle)), `${needle}\n${errors.join('\n')}`);
  }
});

test('validateRunRecord rejects a non-object record', () => {
  assert.deepEqual(validateRunRecord(null), ['record must be an object']);
  assert.deepEqual(validateRunRecord([]), ['record must be an object']);
});
