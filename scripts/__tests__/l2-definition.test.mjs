import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import YAML from 'yaml';
import { canonicalize, validateDefinition, freezeDefinition, verifyDefinitionHash, loadDefinition } from '../evaluation/l2/lib/definition.mjs';
import { mulberry32, shuffle, randomizeRuns, randomizeAnswers } from '../evaluation/l2/lib/randomize.mjs';

function validDefinition() {
  return {
    schema: 'junamis.l2_experiment_definition.v1',
    id: 'l2-observability-shape',
    title: 'Observability deployment shape',
    tasks: ['EQ-T01', 'EQ-T02', 'EQ-T03'],
    conditions: [
      { name: 'with-skill', skills: ['observability', 'netdata'] },
      { name: 'without-skill', skills: [] },
      { name: 'control', skills: ['observability'] }
    ],
    repetitions: 3,
    models: [
      { role: 'answerer', provider: 'example-provider', id: 'example-model' },
      { role: 'second-answerer', provider: 'example-provider', id: 'example-model-2' }
    ],
    judges: [
      { provider: 'example-judge', id: 'judge-model' }
    ],
    limits: { max_output_tokens: 4096, timeout_seconds: 120 },
    budget: { cap_usd: 25, price_table_version: '2026-01' },
    randomization: { seed: 7, algorithm: 'mulberry32-v1' },
    analysis: {
      unit: 'task',
      primary_outcome: 'rubric_score',
      scale_max: 100,
      test: 'wilcoxon',
      alpha: 0.05,
      bootstrap_resamples: 1000
    },
    exclusions: { invalid_statuses: ['error', 'timeout'], min_tasks: 2 }
  };
}

function assertInvalid(mutate, pattern) {
  const doc = validDefinition();
  mutate(doc);
  const errors = validateDefinition(doc);
  assert.ok(errors.length > 0, 'expected at least one validation error');
  if (pattern) assert.ok(errors.some((error) => pattern.test(error)), `expected ${pattern} in:\n${errors.join('\n')}`);
}

test('a complete definition is valid', () => {
  assert.deepEqual(validateDefinition(validDefinition()), []);
});

test('non-object definitions are rejected', () => {
  for (const value of [null, undefined, [], 'definition', 42]) {
    assert.deepEqual(validateDefinition(value), ['definition must be an object']);
  }
});

test('schema, id and title are validated', () => {
  assertInvalid((doc) => { doc.schema = 'junamis.l2_experiment_definition.v2'; }, /schema/);
  assertInvalid((doc) => { delete doc.schema; }, /schema/);
  assertInvalid((doc) => { doc.id = 'Not A Slug'; }, /id/);
  assertInvalid((doc) => { doc.id = ''; }, /id/);
  assertInvalid((doc) => { doc.title = '   '; }, /title/);
  assertInvalid((doc) => { delete doc.title; }, /title/);
});

test('tasks must be a non-empty unique list of EQ-Tnn IDs', () => {
  assertInvalid((doc) => { doc.tasks = []; }, /tasks/);
  assertInvalid((doc) => { doc.tasks = 'EQ-T01'; }, /tasks/);
  assertInvalid((doc) => { doc.tasks = ['EQ-T01', 'EQ-T01']; }, /duplicate task/);
  assertInvalid((doc) => { doc.tasks = ['EQ-T1']; }, /EQ-T/);
  assertInvalid((doc) => { doc.tasks = ['EQ-X01']; }, /EQ-T/);
});

test('conditions need at least two unique names and slug skill IDs', () => {
  assertInvalid((doc) => { doc.conditions = [{ name: 'solo', skills: [] }]; }, /two/);
  assertInvalid((doc) => { doc.conditions = 'with-skill'; }, /two/);
  assertInvalid((doc) => { doc.conditions[1].name = 'with-skill'; }, /duplicate condition/);
  assertInvalid((doc) => { doc.conditions[0].name = ''; }, /name/);
  assertInvalid((doc) => { doc.conditions[0].skills = ['Not A Slug']; }, /known slug/);
  assertInvalid((doc) => { doc.conditions[0].skills = 'observability'; }, /skills/);
  assertInvalid((doc) => { doc.conditions[0] = null; }, /condition 1/);
});

test('repetitions must be a positive integer', () => {
  assertInvalid((doc) => { doc.repetitions = 0; }, /repetitions/);
  assertInvalid((doc) => { doc.repetitions = 1.5; }, /repetitions/);
  assertInvalid((doc) => { doc.repetitions = '2'; }, /repetitions/);
});

test('models and judges carry role/provider/id', () => {
  assertInvalid((doc) => { doc.models = []; }, /models/);
  assertInvalid((doc) => { delete doc.models[0].role; }, /role/);
  assertInvalid((doc) => { doc.models[0].provider = ''; }, /provider/);
  assertInvalid((doc) => { doc.models[0].id = 7; }, /id/);
  assertInvalid((doc) => { doc.judges = []; }, /judges/);
  assertInvalid((doc) => { delete doc.judges[0].provider; }, /judge 1 provider/);
  assertInvalid((doc) => { doc.judges[0].id = null; }, /judge 1 id/);
});

test('limits and budget must be positive and versioned', () => {
  assertInvalid((doc) => { doc.limits = null; }, /limits/);
  assertInvalid((doc) => { doc.limits.max_output_tokens = 0; }, /max_output_tokens/);
  assertInvalid((doc) => { doc.limits.timeout_seconds = -1; }, /timeout_seconds/);
  assertInvalid((doc) => { doc.budget.cap_usd = 0; }, /cap_usd/);
  assertInvalid((doc) => { doc.budget.cap_usd = 'lots'; }, /cap_usd/);
  assertInvalid((doc) => { doc.budget.price_table_version = ''; }, /price_table_version/);
});

test('randomization requires an integer seed and the v1 algorithm', () => {
  assertInvalid((doc) => { doc.randomization.seed = 1.2; }, /seed/);
  assertInvalid((doc) => { delete doc.randomization.seed; }, /seed/);
  assertInvalid((doc) => { doc.randomization.algorithm = 'lcg'; }, /mulberry32-v1/);
  assertInvalid((doc) => { doc.randomization = []; }, /randomization/);
});

test('analysis pins unit, outcome, scale, test, alpha and resamples', () => {
  assertInvalid((doc) => { doc.analysis.unit = 'run'; }, /unit/);
  assertInvalid((doc) => { doc.analysis.primary_outcome = ''; }, /primary_outcome/);
  assertInvalid((doc) => { doc.analysis.scale_max = 0; }, /scale_max/);
  assertInvalid((doc) => { doc.analysis.test = 't-test'; }, /wilcoxon/);
  assertInvalid((doc) => { doc.analysis.alpha = 0; }, /alpha/);
  assertInvalid((doc) => { doc.analysis.alpha = 1; }, /alpha/);
  assertInvalid((doc) => { doc.analysis.bootstrap_resamples = 99; }, /bootstrap_resamples/);
  assertInvalid((doc) => { doc.analysis.bootstrap_resamples = 100.5; }, /bootstrap_resamples/);
});

test('exclusions need a status list and a positive minimum task count', () => {
  assertInvalid((doc) => { doc.exclusions.invalid_statuses = 'error'; }, /invalid_statuses/);
  assertInvalid((doc) => { doc.exclusions.invalid_statuses = [42]; }, /invalid_statuses/);
  assertInvalid((doc) => { doc.exclusions.min_tasks = 0; }, /min_tasks/);
  assertInvalid((doc) => { doc.exclusions.min_tasks = 1.5; }, /min_tasks/);
});

test('canonicalize sorts object keys recursively and preserves array order', () => {
  const first = { b: 1, a: { d: 4, c: [{ f: 6, e: 5 }, 2] } };
  const second = { a: { c: [{ e: 5, f: 6 }, 2], d: 4 }, b: 1 };
  assert.equal(canonicalize(first), '{"a":{"c":[{"e":5,"f":6},2],"d":4},"b":1}');
  assert.equal(canonicalize(first), canonicalize(second));
  assert.equal(canonicalize([2, 1]), '[2,1]');
  assert.equal(canonicalize({ z: undefined, a: 1 }), '{"a":1}');
});

test('freezeDefinition is deterministic, key-order independent and non-mutating', () => {
  const doc = validDefinition();
  const snapshot = structuredClone(doc);
  const first = freezeDefinition(doc);
  const second = freezeDefinition({ ...doc });
  assert.deepEqual(doc, snapshot);
  assert.equal(first.sha256, second.sha256);
  assert.equal(first.canonical, canonicalize(doc));
  assert.match(first.sha256, /^[0-9a-f]{64}$/);

  const reordered = Object.fromEntries(Object.entries(doc).reverse());
  assert.equal(freezeDefinition(reordered).sha256, first.sha256);

  doc.title = 'Changed title';
  assert.notEqual(freezeDefinition(doc).sha256, first.sha256);
});

test('verifyDefinitionHash accepts only the matching digest', () => {
  const doc = validDefinition();
  const { sha256 } = freezeDefinition(doc);
  assert.equal(verifyDefinitionHash(doc, sha256), true);
  assert.equal(verifyDefinitionHash(doc, '0'.repeat(64)), false);
  assert.equal(verifyDefinitionHash(doc, null), false);
  const reordered = { ...doc, title: 'Different' };
  assert.equal(verifyDefinitionHash(reordered, sha256), false);
});

test('loadDefinition parses YAML, validates and returns the hash', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'l2-definition-'));
  try {
    const doc = validDefinition();
    const file = path.join(dir, 'experiment.yaml');
    fs.writeFileSync(file, YAML.stringify(doc));
    const loaded = loadDefinition(file);
    assert.deepEqual(loaded.doc, doc);
    assert.equal(loaded.sha256, freezeDefinition(doc).sha256);

    const invalid = path.join(dir, 'invalid.yaml');
    fs.writeFileSync(invalid, YAML.stringify({ ...doc, tasks: [], repetitions: 0 }));
    assert.throws(() => loadDefinition(invalid), (error) => /tasks/.test(error.message) && /repetitions/.test(error.message));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('mulberry32 is deterministic and stays in [0,1)', () => {
  const a = mulberry32(123);
  const b = mulberry32(123);
  const c = mulberry32(124);
  const values = Array.from({ length: 100 }, () => a());
  assert.deepEqual(values, Array.from({ length: 100 }, () => b()));
  for (const value of values) assert.ok(value >= 0 && value < 1, String(value));
  assert.notDeepEqual(values, Array.from({ length: 100 }, () => c()));
});

test('shuffle returns a permutation without mutating the input', () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8];
  const snapshot = [...input];
  const shuffled = shuffle(input, mulberry32(1));
  assert.deepEqual(input, snapshot);
  assert.notEqual(shuffled, input);
  assert.deepEqual([...shuffled].sort((x, y) => x - y), snapshot);
  assert.deepEqual(shuffle(input, mulberry32(1)), shuffled);
});

test('randomizeRuns is deterministic and covers every combination once', () => {
  const def = validDefinition();
  const first = randomizeRuns(def);
  assert.deepEqual(first, randomizeRuns(validDefinition()));
  assert.equal(first.seed, 7);
  assert.equal(first.algorithm, 'mulberry32-v1');

  const expected = [];
  for (const task of def.tasks) {
    for (const condition of def.conditions) {
      for (let repetition = 1; repetition <= def.repetitions; repetition++) {
        expected.push(`${task}-${condition.name}-r${String(repetition).padStart(2, '0')}`);
      }
    }
  }
  assert.equal(first.runs.length, expected.length);
  assert.deepEqual(first.runs.map((run) => run.run_id).sort(), expected.sort());

  const ids = new Set(first.runs.map((run) => run.run_id));
  assert.equal(ids.size, first.runs.length);
  for (const run of first.runs) assert.match(run.run_id, /^EQ-T\d{2}-[a-z0-9-]+-r\d{2}$/);

  const orders = first.runs.map((run) => run.execution_order).sort((a, b) => a - b);
  assert.deepEqual(orders, Array.from({ length: first.runs.length }, (_, index) => index + 1));
});

test('randomizeRuns varies condition order across task/repetition blocks', () => {
  const runs = randomizeRuns(validDefinition()).runs;
  const blocks = new Map();
  for (const run of runs) {
    const block = `${run.task}:${run.repetition}`;
    if (!blocks.has(block)) blocks.set(block, []);
    blocks.get(block).push(run);
  }
  const orders = new Map();
  for (const [block, entries] of blocks) {
    orders.set(block, entries.sort((a, b) => a.execution_order - b.execution_order).map((run) => run.condition).join('>'));
  }
  assert.ok(new Set(orders.values()).size > 1, `expected more than one condition order, got ${[...new Set(orders.values())].join(' | ')}`);

  const byTask = new Map();
  for (const [block, order] of orders) {
    const task = block.split(':')[0];
    if (!byTask.has(task)) byTask.set(task, new Set());
    byTask.get(task).add(order);
  }
  assert.ok([...byTask.values()].some((taskOrders) => taskOrders.size > 1));
});

test('randomizeAnswers is deterministic, strips metadata and keeps a private key', () => {
  const answers = [
    { answer_id: 'a1', model: 'model-1', condition: 'with-skill', run_id: 'r1', text: 'first answer', metadata: { judge: 'x' } },
    { answer_id: 'a2', provider: 'example', condition: 'without-skill', text: 'second answer' },
    { answer_id: 'a3', model: 'model-2', text: 'third answer' }
  ];
  const snapshot = structuredClone(answers);
  const first = randomizeAnswers(answers, 7);
  assert.deepEqual(first, randomizeAnswers(structuredClone(snapshot), 7));
  assert.deepEqual(answers, snapshot);
  assert.equal(first.seed, 7);
  assert.equal(first.packets.length, 3);

  const packetIds = first.packets.map((packet) => packet.packet_id);
  assert.equal(new Set(packetIds).size, 3);
  for (const id of packetIds) assert.match(id, /^ans-[0-9a-f]{8}$/);
  for (const packet of first.packets) {
    for (const field of ['answer_id', 'model', 'provider', 'condition', 'run_id', 'metadata']) {
      assert.equal(packet[field], undefined, `${field} leaked into ${packet.packet_id}`);
    }
  }
  assert.deepEqual(first.packets.map((packet) => packet.text).sort(), ['first answer', 'second answer', 'third answer']);
  assert.deepEqual(Object.keys(first.key).sort(), [...packetIds].sort());
  assert.deepEqual(Object.values(first.key).sort(), ['a1', 'a2', 'a3']);
  for (const packet of first.packets) assert.equal(typeof first.key[packet.packet_id], 'string');

  const second = randomizeAnswers(answers, 8);
  assert.notDeepEqual(second.key, first.key);

  assert.throws(
    () => randomizeAnswers([{ answer_id: 'dup', text: 'one' }, { answer_id: 'dup', text: 'two' }], 1),
    /duplicate answer_id/
  );
});
