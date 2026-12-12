import test from 'node:test';
import assert from 'node:assert/strict';
import {
  taskMeans,
  pairedDifferences,
  summaryStats,
  bootstrapCI,
  bootstrapDzCI,
  signTest,
  wilcoxonSignedRank,
  cohensDz,
  pairedTTest,
  histogram,
  judgeAgreement,
  criterionCeiling,
  analyzeExperiment,
  markdown
} from '../evaluation/l2/lib/analyze.mjs';

const run = (task_id, condition_code, totals, { checks = [], exclusion = null } = {}) => ({
  task_id,
  condition_code,
  judges: totals.map((total, index) => ({ judge_id: `J${index + 1}`, total })),
  checks,
  exclusion
});

const close = (actual, expected, tolerance = 1e-12) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} is not within ${tolerance} of ${expected}`);

// Independent normal CDF (Abramowitz & Stegun 7.1.26) for cross-checks.
function normalCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const density = 0.3989423 * Math.exp(-x * x / 2);
  const tail = density * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - tail : tail;
}

test('taskMeans averages runs per task and condition and applies the worst-case must-pass rule', () => {
  const table = taskMeans([
    run('T1', 'A', [3, 5]),
    run('T1', 'A', [5, 7]),
    run('T1', 'B', [4, 6], { checks: [{ id: 'MP-1', severity: 'MP', status: 'pass' }] }),
    run('T1', 'B', [8, 10], { checks: [{ id: 'MP-1', severity: 'MP', status: 'fail' }] }),
    run('T2', 'A', [4, 6]),
    run('T2', 'B', [8, 8], { checks: [{ id: 'NC-1', severity: 'NC', status: 'fail' }] })
  ]);

  assert.equal(table.tasks.length, 2);
  const t1 = table.tasks.find((task) => task.task_id === 'T1');
  const t2 = table.tasks.find((task) => task.task_id === 'T2');

  assert.equal(t1.conditions.A.n_runs, 2);
  close(t1.conditions.A.mean, 5);
  close(t1.conditions.A.judge_mean, 5);
  assert.equal(t1.conditions.A.must_pass_failed, false);

  assert.equal(t1.conditions.B.n_runs, 2);
  close(t1.conditions.B.mean, 6.5, 1e-12); // raw 5 and 9, the 9 is capped at 8
  close(t1.conditions.B.raw_mean, 7);
  close(t1.conditions.B.judge_mean, 7);
  assert.equal(t1.conditions.B.must_pass_failed, true);
  assert.equal(t1.conditions.B.runs_with_mp_failure, 1);

  assert.equal(t2.conditions.A.n_runs, 1);
  close(t2.conditions.A.mean, 5);
  assert.equal(t2.conditions.B.must_pass_failed, false, 'a failing NC check is not must-pass');
  assert.equal(t2.conditions.B.final_mean, 8);
});

test('a __proto__ condition code cannot pollute Object.prototype', () => {
  const table = taskMeans([run('T1', '__proto__', [4, 6])]);
  const cell = table.tasks[0].conditions['__proto__'];
  assert.equal(cell.n_runs, 1);
  assert.equal(Object.prototype.n_runs, undefined);
});

test('excluded records never enter the task table', () => {
  const table = taskMeans([
    run('T1', 'A', [10, 10], { exclusion: 'timeout' }),
    run('T1', 'A', [4, 6])
  ]);
  const cell = table.tasks[0].conditions.A;
  assert.equal(cell.n_runs, 1);
  close(cell.mean, 5);
  close(cell.judge_mean, 5);
  assert.equal(table.excluded_runs.length, 1);
  assert.equal(table.excluded_runs[0].reason, 'timeout');
});

test('pairedDifferences gives one treatment-minus-baseline value per shared task', () => {
  const table = taskMeans([
    run('T1', 'A', [3, 5]),
    run('T1', 'B', [4, 6]),
    run('T2', 'A', [4, 6]),
    run('T2', 'B', [8, 10]),
    run('T3', 'A', [9, 11])
  ]);
  const pairs = pairedDifferences(table, 'A', 'B');
  assert.deepEqual(
    pairs.map((pair) => [pair.task_id, pair.baseline, pair.treatment, pair.difference]),
    [
      ['T1', 4, 5, 1],
      ['T2', 5, 9, 4]
    ]
  );
  assert.equal(pairedDifferences(table.tasks, 'A', 'B').length, 2);
});

test('summaryStats matches hand-computed values and handles n = 0 and n = 1', () => {
  const stats = summaryStats([1, 2, 3, 4, 5]);
  assert.equal(stats.n, 5);
  assert.equal(stats.mean, 3);
  assert.equal(stats.median, 3);
  close(stats.sd, Math.sqrt(2.5));
  assert.equal(stats.min, 1);
  assert.equal(stats.max, 5);

  const even = summaryStats([1, 2, 3, 4]);
  assert.equal(even.median, 2.5);
  close(even.sd, Math.sqrt(5 / 3));

  assert.deepEqual(summaryStats([]), { n: 0, mean: null, median: null, sd: null, min: null, max: null });
  assert.deepEqual(summaryStats([5]), { n: 1, mean: 5, median: 5, sd: 0, min: 5, max: 5 });
});

test('bootstrapCI is deterministic per seed, order-independent and keeps the interval ordered', () => {
  const first = bootstrapCI([1, 2, 3, 4, 5], { resamples: 500, seed: 7 });
  const second = bootstrapCI([1, 2, 3, 4, 5], { resamples: 500, seed: 7 });
  const reversed = bootstrapCI([5, 4, 3, 2, 1], { resamples: 500, seed: 7 });
  const other = bootstrapCI([1, 2, 3, 4, 5], { resamples: 500, seed: 8 });
  const narrower = bootstrapCI([1, 2, 3, 4, 5], { resamples: 500, seed: 7, alpha: 0.1 });

  assert.deepEqual(first, second);
  assert.deepEqual(first, reversed);
  assert.notDeepEqual(first, other);
  assert.equal(first.resamples, 500);
  assert.equal(first.seed, 7);
  assert.equal(first.algorithm, 'mulberry32-v1');
  assert.ok(first.low <= first.high);
  assert.ok(narrower.high - narrower.low <= first.high - first.low, 'a smaller alpha gives a wider interval');

  const constant = bootstrapCI([5, 5, 5], { resamples: 100, seed: 1 });
  assert.deepEqual([constant.low, constant.high], [5, 5]);
  const empty = bootstrapCI([], { resamples: 100, seed: 1 });
  assert.deepEqual([empty.low, empty.high], [null, null]);
  const single = bootstrapCI([5], { resamples: 100, seed: 1 });
  assert.deepEqual([single.low, single.high], [5, 5]);
});

test('signTest counts directions, drops zeros, counts missing separately and is exact for all-positive n = 10', () => {
  const all = signTest(Array(10).fill(2));
  assert.deepEqual([all.positive, all.negative, all.zero, all.missing, all.n], [10, 0, 0, 0, 10]);
  close(all.p, 0.001953125);

  const mixed = signTest([3, 2, 1, -4]);
  assert.deepEqual([mixed.positive, mixed.negative, mixed.zero], [3, 1, 0]);
  close(mixed.p, 0.625);

  const zeros = signTest([0, 2, -2, 0]);
  assert.deepEqual([zeros.positive, zeros.negative, zeros.zero, zeros.n], [1, 1, 2, 2]);
  assert.equal(zeros.p, 1);

  const missing = signTest([1, NaN, 0, undefined, -2]);
  assert.deepEqual(
    [missing.positive, missing.negative, missing.zero, missing.missing],
    [1, 1, 1, 2],
    'missing and NaN are not ties'
  );
  assert.deepEqual(signTest([]), { positive: 0, negative: 0, zero: 0, missing: 0, n: 0, p: 1 });
  assert.equal(signTest([7]).p, 1);
});

test('wilcoxonSignedRank is exact on small samples, including ties', () => {
  const four = wilcoxonSignedRank([1, 2, 3, 4]);
  assert.equal(four.method, 'exact');
  assert.equal(four.n, 4);
  assert.equal(four.statistic, 10);
  close(four.p, 0.125); // 2 / 2^4, all positive

  const five = wilcoxonSignedRank([1, 2, 3, 4, 5]);
  close(five.p, 0.0625); // 2 / 2^5, all positive

  const mixed = wilcoxonSignedRank([1, -2, 3, 4]);
  assert.equal(mixed.statistic, 8); // W+ = 1 + 3 + 4
  close(mixed.p, 0.375); // 2 * 3 / 16

  const tied = wilcoxonSignedRank([1, 1, 2]);
  assert.equal(tied.method, 'exact');
  close(tied.p, 0.25); // average ranks 1.5, 1.5, 3: 2 / 8
});

test('wilcoxonSignedRank drops zero differences and handles n = 0 and n = 1', () => {
  const dropped = wilcoxonSignedRank([0, 1, 2]);
  assert.equal(dropped.n, 2);
  close(dropped.p, 0.5);

  assert.deepEqual(wilcoxonSignedRank([0, 0]), { statistic: 0, p: 1, n: 0, method: 'exact' });
  const single = wilcoxonSignedRank([7]);
  assert.equal(single.n, 1);
  assert.equal(single.p, 1);
});

test('wilcoxonSignedRank uses the tie-corrected normal approximation for n > 20', () => {
  const values = [...Array(10).fill(1), ...Array(10).fill(2), 3];
  const result = wilcoxonSignedRank(values);
  assert.equal(result.method, 'normal-approximation');
  assert.equal(result.n, 21);
  assert.equal(result.statistic, 231); // 10 * 5.5 + 10 * 15.5 + 21

  const tieSum = (10 ** 3 - 10) + (10 ** 3 - 10) + (1 ** 3 - 1);
  const variance = (21 * 22 * 43 - tieSum / 2) / 24;
  const z = (231 - 21 * 22 / 4) / Math.sqrt(variance);
  close(result.p, 2 * (1 - normalCdf(z)), 1e-6);
});

test("cohensDz is the mean difference over the sample SD of differences", () => {
  close(cohensDz([1, 2, 3, 4, 5]), 3 / Math.sqrt(2.5));
  assert.equal(cohensDz([0, 0, 0]), 0);
  assert.equal(cohensDz([2, 2, 2]), null, 'a zero SD with a non-zero mean is undefined');
  assert.equal(cohensDz([5]), null);
});

test('bootstrapDzCI is seeded, deterministic and ordered', () => {
  const first = bootstrapDzCI([1, 2, 3, 4, 5], { resamples: 500, seed: 9 });
  const second = bootstrapDzCI([1, 2, 3, 4, 5], { resamples: 500, seed: 9 });
  const other = bootstrapDzCI([1, 2, 3, 4, 5], { resamples: 500, seed: 10 });
  assert.deepEqual(first, second);
  assert.notDeepEqual(first, other);
  assert.equal(first.algorithm, 'mulberry32-v1');
  assert.ok(first.low <= first.high);
  const single = bootstrapDzCI([5]);
  assert.deepEqual([single.low, single.high], [null, null]);
});

test('pairedTTest matches a hand-computed t and p', () => {
  const result = pairedTTest([1, 2]);
  close(result.t, 3);
  assert.equal(result.df, 1);
  close(result.p, (2 / Math.PI) * Math.asin(Math.sqrt(0.1)), 1e-9);

  assert.equal(pairedTTest([0, 0, 0]).p, 1);
  const single = pairedTTest([5]);
  assert.equal(single.n, 1);
  assert.equal(single.p, null);
});

test('histogram bins the task differences', () => {
  const result = histogram([1, 2, 3, 4, 5]);
  assert.equal(result.n, 5);
  assert.equal(result.min, 1);
  assert.equal(result.max, 5);
  assert.equal(result.bins.reduce((sum, bin) => sum + bin.count, 0), 5);
  assert.deepEqual(histogram([2, 2, 2]).bins, [{ low: 2, high: 2, count: 3 }]);
  assert.deepEqual(histogram([]), { bins: [], min: null, max: null, n: 0 });
});

test('judgeAgreement counts exact and within-one pairs and includes a two-point disagreement', () => {
  const agreement = judgeAgreement([
    run('T1', 'A', [10, 10]),
    run('T1', 'A', [10, 11]),
    run('T1', 'B', [10, 12]), // two-point disagreement
    run('T1', 'B', [12, 14]),
    run('T2', 'B', [1, 2], { exclusion: 'harness crash' })
  ]);

  assert.equal(agreement.n, 4);
  assert.equal(agreement.exact, 1);
  assert.equal(agreement.within_one, 2);
  close(agreement.mad, 1.25);
  close(agreement.pearson, 4.5 / Math.sqrt(26.25), 1e-12);
  assert.match(agreement.pearson_caveat, /not a reliability coefficient/);
});

test('judgeAgreement pairs by judge_id, includes three-judge records and compares adjudication explicitly', () => {
  const agreement = judgeAgreement([
    {
      task_id: 'T1',
      condition_code: 'A',
      judges: [
        { judge_id: 'J2', total: 10, scores: { C1: 3, C2: 2 } },
        { judge_id: 'J1', total: 12, scores: { C1: 4, C2: 2 } },
        { judge_id: 'J3', total: 11, scores: { C1: 4 } }
      ],
      adjudication: { judge_id: 'J3', total: 11, criteria: { C1: 4 } },
      checks: [],
      exclusion: null
    }
  ]);

  assert.equal(agreement.n, 1, 'the two original judges are paired by ID');
  assert.equal(agreement.comparisons[0].judge_a, 'J1');
  assert.equal(agreement.comparisons[0].judge_b, 'J2');
  assert.equal(agreement.comparisons[0].difference, 2);

  assert.equal(agreement.adjudicated.n, 1);
  assert.equal(agreement.adjudicated.comparisons[0].raw_mean, 11);
  assert.equal(agreement.adjudicated.comparisons[0].adjudicated, 11);

  const c1 = agreement.criteria.find((criterion) => criterion.id === 'C1');
  assert.equal(c1.n, 3); // J1-J2, J1-J3, J2-J3
  close(c1.mad, (1 + 0 + 1) / 3);
  const c2 = agreement.criteria.find((criterion) => criterion.id === 'C2');
  assert.equal(c2.mad, 0);
});

test('criterionCeiling is per condition and does not double count record-level and judge-level scores', () => {
  const records = [
    { task_id: 'T1', condition_code: 'A', judges: [{ judge_id: 'J1', total: 5, scores: { C1: 4 } }], criteria: { C1: 2, C2: 2 }, checks: [], exclusion: null },
    { task_id: 'T1', condition_code: 'B', judges: [], criteria: { C1: 2, C2: 2 }, checks: [], exclusion: null },
    {
      task_id: 'T2',
      condition_code: 'A',
      judges: [{ judge_id: 'J1', total: 5, criteria: [{ id: 'C1', score: 4 }, { id: 'C2', score: 4 }] }],
      checks: [],
      exclusion: null
    },
    { task_id: 'T2', condition_code: 'B', judges: [], criteria: [{ id: 'C1', score: 0 }], checks: [], exclusion: 'timeout' }
  ];

  const ceiling = criterionCeiling(records);
  const overallC1 = ceiling.criteria.find((criterion) => criterion.id === 'C1');
  assert.equal(overallC1.n, 3, 'one C1 score per non-excluded record');
  close(overallC1.mean, 10 / 3);
  assert.equal(overallC1.max, 4);
  assert.equal(overallC1.at_max, 2);

  const conditionA = ceiling.conditions.A.criteria;
  assert.equal(conditionA.find((criterion) => criterion.id === 'C1').mean, 4);
  assert.equal(conditionA.find((criterion) => criterion.id === 'C1').n, 2);
  const conditionB = ceiling.conditions.B.criteria;
  assert.equal(conditionB.find((criterion) => criterion.id === 'C1').mean, 2);

  const capped = criterionCeiling(records, { C2: 2 });
  assert.equal(capped.criteria.find((criterion) => criterion.id === 'C2').at_max, 2);
});

test('cap application: CD caps at 4, MP at 8, NC at 16 and CD implies MP', () => {
  const table = taskMeans([
    run('T1', 'A', [20, 20], { checks: [{ id: 'CD-1', severity: 'CD', status: 'fail' }] }),
    run('T1', 'B', [20, 20], { checks: [{ id: 'MP-1', severity: 'MP', status: 'fail' }] }),
    run('T2', 'A', [20, 20], { checks: [{ id: 'NC-1', severity: 'NC', status: 'fail' }] }),
    run('T2', 'B', [20, 20])
  ], { scaleMax: 24 });

  const t1 = table.tasks.find((task) => task.task_id === 'T1');
  const t2 = table.tasks.find((task) => task.task_id === 'T2');

  assert.deepEqual(
    [t1.conditions.A.runs[0].cap, t1.conditions.A.runs[0].cap_reason, t1.conditions.A.runs[0].final],
    [4, 'CD', 4]
  );
  assert.equal(t1.conditions.A.runs[0].mp_failed, 1, 'CD implies MP');
  assert.equal(t1.conditions.A.must_pass_failed, true);
  assert.deepEqual(
    [t1.conditions.B.runs[0].cap, t1.conditions.B.runs[0].cap_reason, t1.conditions.B.runs[0].final],
    [8, 'MP', 8]
  );
  assert.deepEqual(
    [t2.conditions.A.runs[0].cap, t2.conditions.A.runs[0].cap_reason, t2.conditions.A.runs[0].final],
    [16, 'NC', 16]
  );
  assert.deepEqual(
    [t2.conditions.B.runs[0].cap, t2.conditions.B.runs[0].cap_reason, t2.conditions.B.runs[0].final],
    [null, null, 20]
  );
});

test('a judge total above scale_max invalidates the run and is reported', () => {
  const table = taskMeans([run('T1', 'A', [25, 20]), run('T1', 'A', [20, 20])], { scaleMax: 24 });
  assert.equal(table.invalid_runs.length, 1);
  assert.match(table.invalid_runs[0].reasons[0], /exceeds scale_max 24/);
  assert.equal(table.tasks[0].conditions.A.n_runs, 1);
  assert.equal(table.tasks[0].conditions.A.mean, 20);
});

test('a missing judge record is invalid, never a complete one-judge run', () => {
  const table = taskMeans([
    run('T1', 'A', [10]),
    {
      task_id: 'T1',
      condition_code: 'A',
      judges: [{ judge_id: 'J1', total: 10 }, { judge_id: 'J2', total: null }],
      checks: [],
      exclusion: null
    },
    run('T1', 'A', [8, 10])
  ]);
  assert.equal(table.invalid_runs.length, 2);
  assert.match(table.invalid_runs[0].reasons[0], /incomplete judge set/);
  assert.equal(table.tasks[0].conditions.A.n_runs, 1);
  assert.equal(table.tasks[0].conditions.A.mean, 9);
});

test('adjudication is reported and used as the run score', () => {
  const table = taskMeans([
    {
      task_id: 'T1',
      condition_code: 'A',
      judges: [
        { judge_id: 'J2', total: 14 },
        { judge_id: 'J1', total: 10 }
      ],
      adjudication: { judge_id: 'J3', total: 12 },
      checks: [],
      exclusion: null
    }
  ]);
  const scored = table.tasks[0].conditions.A.runs[0];
  assert.equal(scored.raw, 12);
  assert.equal(scored.adjudicated, 12);
  assert.equal(scored.score, 12);
  assert.equal(scored.final, 12);
  assert.equal(scored.judge_spread, 4);
  assert.equal(scored.adjudication_delta, 0);
  assert.deepEqual(scored.judge_totals.map((judge) => judge.judge_id), ['J2', 'J1']);
});

test('an unavailable MP check invalidates the whole task, both conditions', () => {
  const result = analyzeExperiment([
    run('T1', 'A', [10, 10], { checks: [{ id: 'MP-1', severity: 'MP', status: 'unavailable' }] }),
    run('T1', 'B', [12, 12]),
    run('T2', 'A', [9, 9]),
    run('T2', 'B', [11, 11]),
    run('T3', 'A', [8, 8]),
    run('T3', 'B', [12, 12])
  ], { minTasks: 1, resamples: 100 });

  assert.equal(result.dropped_tasks.length, 1);
  assert.equal(result.dropped_tasks[0].task_id, 'T1');
  assert.equal(result.dropped_tasks[0].reasons[0].check_id, 'MP-1');
  assert.deepEqual(result.paired.map((pair) => pair.task_id), ['T2', 'T3']);
});

test('a definition supplies invalid statuses, min tasks, scale, seed and claim metadata', () => {
  const definition = {
    analysis: { scale_max: 24, alpha: 0.05, bootstrap_resamples: 100 },
    exclusions: { invalid_statuses: ['fail'], min_tasks: 1 },
    randomization: { seed: 11 },
    repetitions: 1,
    conditions: [{ name: 'A', skills: [] }, { name: 'B', skills: [] }],
    judges: [{ provider: 'p', id: 'J1' }, { provider: 'p', id: 'J2' }],
    models: [{ role: 'answerer', provider: 'p', id: 'm' }],
    tasks: ['T1', 'T2']
  };
  const result = analyzeExperiment([
    run('T1', 'A', [10, 10], { checks: [{ id: 'M', severity: 'MP', status: 'fail' }] }),
    run('T1', 'B', [12, 12]),
    run('T2', 'A', [9, 9]),
    run('T2', 'B', [11, 11])
  ], { definition });

  assert.equal(result.dropped_tasks[0].task_id, 'T1');
  assert.equal(result.min_tasks, 1);
  assert.equal(result.scale_max, 24);
  assert.equal(result.seed, 11);
  assert.match(result.claim, /1 repetition/);
  assert.match(result.claim, /answerer m/);
  assert.match(result.claim, /2 judges/);
  assert.match(result.claim, /not verified/);
});

test('fewer than min_tasks is inconclusive, suppresses the CI and says so in the claim', () => {
  const result = analyzeExperiment([
    run('T1', 'A', [10, 10]), run('T1', 'B', [12, 12]),
    run('T2', 'A', [9, 9]), run('T2', 'B', [11, 11])
  ], { resamples: 200, seed: 5 });

  assert.equal(result.status, 'inconclusive');
  assert.match(result.inconclusive_reason, /at least 8/);
  assert.equal(result.ci.low, null);
  assert.equal(result.ci.high, null);
  assert.equal(result.ci.algorithm, 'mulberry32-v1');
  assert.equal(result.ci.seed, 5);
  assert.match(result.claim, /2 tasks/);
  assert.match(result.claim, /Inconclusive/);
  assert.match(result.claim, /not verified/);
  assert.match(markdown(result), /INCONCLUSIVE/);
});

test('a CI that includes zero with mixed signs is inconclusive', () => {
  const result = analyzeExperiment([
    run('T1', 'A', [10, 10]), run('T1', 'B', [11, 11]),
    run('T2', 'A', [10, 10]), run('T2', 'B', [9, 9]),
    run('T3', 'A', [10, 10]), run('T3', 'B', [11, 11]),
    run('T4', 'A', [10, 10]), run('T4', 'B', [9, 9]),
    run('T5', 'A', [10, 10]), run('T5', 'B', [10, 10])
  ], { minTasks: 1, resamples: 1000, seed: 1 });

  assert.equal(result.status, 'inconclusive');
  assert.match(result.inconclusive_reason, /includes zero with mixed signs/);
  assert.ok(result.sign_test.positive > 0 && result.sign_test.negative > 0);
  assert.ok(result.ci.low <= 0 && result.ci.high >= 0);
});

test('analyzeExperiment assembles the report and its claim names the task count', () => {
  const records = [
    run('T1', 'A', [10, 12]),
    run('T1', 'B', [14, 16]),
    run('T2', 'A', [8, 10]),
    run('T2', 'B', [11, 13]),
    run('T3', 'A', [9, 9]),
    run('T3', 'B', [10, 10]),
    run('T4', 'A', [12, 12], { exclusion: 'timeout' }),
    run('T4', 'B', [15, 15])
  ];

  const result = analyzeExperiment(records, { baseline: 'A', treatment: 'B', resamples: 500, seed: 3 });
  assert.equal(result.task_count, 3);
  assert.deepEqual(result.paired.map((pair) => pair.difference), [4, 3, 1]);
  assert.equal(result.excluded, 1);
  close(result.summary.mean, 8 / 3);
  assert.equal(result.ci.resamples, 500);
  assert.equal(result.ci.seed, 3);
  assert.match(result.claim, /3 tasks/);
  assert.match(result.claim, /observed/i);
  assert.match(result.claim, /not verified/i);
  assert.equal(result.unpaired_tasks[0].task_id, 'T4');

  const report = markdown(result);
  assert.match(report, /Tasks: 3/);
  assert.match(report, /observed, not verified/i);
  assert.match(report, /\| T1 \|/);

  const defaults = analyzeExperiment(records, { resamples: 100 });
  assert.equal(defaults.baseline, 'A');
  assert.equal(defaults.treatment, 'B');
});

test('invalid runs are excluded from secondary agreement and ceiling analyses', () => {
  const scored = (condition, total) => ({
    ...run('T1', condition, [total, total]),
    judges: [
      { judge_id: 'J1', scores: { C1: 2 }, total },
      { judge_id: 'J2', scores: { C1: 2 }, total }
    ]
  });
  const records = [
    { task_id: 'T1', condition_code: 'A', judges: [{ judge_id: 'J1', scores: { C1: 4 }, total: 25 }, { judge_id: 'J2', scores: { C1: 4 }, total: 20 }], checks: [], exclusion: null },
    scored('A', 10),
    scored('B', 12)
  ];
  const result = analyzeExperiment(records, { minTasks: 1, resamples: 100, scaleMax: 24 });
  assert.equal(result.invalid_runs.length, 1);
  assert.equal(result.judge_agreement.n, 2, 'only the two valid records are compared');
  assert.equal(result.criterion_ceiling.criteria.find((criterion) => criterion.id === 'C1').n, 4);

  const nonOk = analyzeExperiment([
    { ...run('T1', 'A', [10, 10]), exit_status: 'harness_error' },
    run('T1', 'B', [12, 12])
  ], { minTasks: 1, resamples: 100 });
  assert.equal(nonOk.invalid_runs.length, 1);
});

test('default baseline and treatment are sorted, not encounter order', () => {
  const result = analyzeExperiment([
    run('T1', 'B', [12, 12]),
    run('T1', 'A', [10, 10])
  ], { minTasks: 1, resamples: 100 });
  assert.equal(result.baseline, 'A');
  assert.equal(result.treatment, 'B');
});
