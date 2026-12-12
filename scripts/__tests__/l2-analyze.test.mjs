import test from 'node:test';
import assert from 'node:assert/strict';
import {
  taskMeans,
  pairedDifferences,
  summaryStats,
  bootstrapCI,
  signTest,
  wilcoxonSignedRank,
  cohensDz,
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

test('taskMeans averages runs per task and condition and applies the worst-case must-pass rule', () => {
  const table = taskMeans([
    run('T1', 'A', [3, 5]),
    run('T1', 'A', [5]),
    run('T1', 'B', [4, 6], { checks: [{ id: 'MP-1', severity: 'MP', status: 'pass' }] }),
    run('T1', 'B', [6], { checks: [{ id: 'MP-1', severity: 'MP', status: 'fail' }] }),
    run('T2', 'A', [4]),
    run('T2', 'B', [8], { checks: [{ id: 'NC-1', severity: 'NC', status: 'fail' }] })
  ]);

  assert.equal(table.tasks.length, 2);
  const t1 = table.tasks.find((task) => task.task_id === 'T1');
  const t2 = table.tasks.find((task) => task.task_id === 'T2');

  assert.equal(t1.conditions.A.n_runs, 2);
  close(t1.conditions.A.mean, 4.5);
  close(t1.conditions.A.judge_mean, 13 / 3);
  assert.equal(t1.conditions.A.must_pass_failed, false);

  assert.equal(t1.conditions.B.n_runs, 2);
  close(t1.conditions.B.mean, 5.5);
  close(t1.conditions.B.judge_mean, 16 / 3);
  assert.equal(t1.conditions.B.must_pass_failed, true);

  assert.equal(t2.conditions.A.n_runs, 1);
  close(t2.conditions.A.mean, 4);
  assert.equal(t2.conditions.B.must_pass_failed, false, 'a failing NC check is not must-pass');
});

test('excluded records never enter the task table', () => {
  const table = taskMeans([
    run('T1', 'A', [10], { exclusion: 'timeout' }),
    run('T1', 'A', [4])
  ]);
  const cell = table.tasks[0].conditions.A;
  assert.equal(cell.n_runs, 1);
  close(cell.mean, 4);
  close(cell.judge_mean, 4);
});

test('pairedDifferences gives one treatment-minus-baseline value per shared task', () => {
  const table = taskMeans([
    run('T1', 'A', [3, 5]),
    run('T1', 'A', [5]),
    run('T1', 'B', [4, 6]),
    run('T1', 'B', [6]),
    run('T2', 'A', [4]),
    run('T2', 'B', [8]),
    run('T3', 'A', [9])
  ]);
  const pairs = pairedDifferences(table, 'A', 'B');
  assert.deepEqual(
    pairs.map((pair) => [pair.task_id, pair.baseline, pair.treatment, pair.difference]),
    [
      ['T1', 4.5, 5.5, 1],
      ['T2', 4, 8, 4]
    ]
  );
  assert.equal(pairedDifferences(table.tasks, 'A', 'B').length, 2);
});

test('summaryStats matches hand-computed values', () => {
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
});

test('bootstrapCI is deterministic per seed and keeps the interval ordered', () => {
  const first = bootstrapCI([1, 2, 3, 4, 5], { resamples: 500, seed: 7 });
  const second = bootstrapCI([1, 2, 3, 4, 5], { resamples: 500, seed: 7 });
  const other = bootstrapCI([1, 2, 3, 4, 5], { resamples: 500, seed: 8 });
  const narrower = bootstrapCI([1, 2, 3, 4, 5], { resamples: 500, seed: 7, alpha: 0.1 });

  assert.deepEqual(first, second);
  assert.notDeepEqual(first, other);
  assert.equal(first.resamples, 500);
  assert.equal(first.seed, 7);
  assert.ok(first.low <= first.high);
  assert.ok(narrower.high - narrower.low <= first.high - first.low, 'a smaller alpha gives a wider interval');

  const constant = bootstrapCI([5, 5, 5], { resamples: 100, seed: 1 });
  assert.deepEqual([constant.low, constant.high], [5, 5]);
});

test('signTest counts directions, drops zeros and is exact for all-positive n = 10', () => {
  const all = signTest(Array(10).fill(2));
  assert.deepEqual([all.positive, all.negative, all.zero, all.n], [10, 0, 0, 10]);
  close(all.p, 0.001953125);

  const mixed = signTest([3, 2, 1, -4]);
  assert.deepEqual([mixed.positive, mixed.negative, mixed.zero], [3, 1, 0]);
  close(mixed.p, 0.625);

  const zeros = signTest([0, 2, -2, 0]);
  assert.deepEqual([zeros.positive, zeros.negative, zeros.zero, zeros.n], [1, 1, 2, 2]);
  assert.equal(zeros.p, 1);
});

test('wilcoxonSignedRank is exact on small samples', () => {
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

  const large = wilcoxonSignedRank(Array.from({ length: 21 }, (_, index) => index + 1));
  assert.equal(large.method, 'normal-approximation');
  assert.ok(large.p > 0 && large.p < 0.01);
});

test('wilcoxonSignedRank drops zero differences', () => {
  const dropped = wilcoxonSignedRank([0, 1, 2]);
  assert.equal(dropped.n, 2);
  close(dropped.p, 0.5);

  assert.deepEqual(wilcoxonSignedRank([0, 0]), { statistic: 0, p: 1, n: 0, method: 'exact' });
});

test("cohensDz is the mean difference over the sample SD of differences", () => {
  close(cohensDz([1, 2, 3, 4, 5]), 3 / Math.sqrt(2.5));
  assert.equal(cohensDz([0, 0, 0]), 0);
  assert.equal(cohensDz([2, 2, 2]), null, 'a zero SD with a non-zero mean is undefined');
});

test('judgeAgreement counts exact and within-one pairs and includes a two-point disagreement', () => {
  const agreement = judgeAgreement([
    run('T1', 'A', [10, 10]),
    run('T1', 'A', [10, 11]),
    run('T1', 'B', [10, 12]), // two-point disagreement
    run('T1', 'B', [12, 14]),
    {
      task_id: 'T2',
      condition_code: 'A',
      judges: [
        { judge_id: 'J1', total: 9 },
        { judge_id: 'J2', total: 9 },
        { judge_id: 'J3', total: 9 }
      ],
      checks: [],
      exclusion: null
    },
    run('T2', 'B', [1, 2], { exclusion: 'harness crash' })
  ]);

  assert.equal(agreement.n, 4);
  assert.equal(agreement.exact, 1);
  assert.equal(agreement.within_one, 2);
  close(agreement.mad, 1.25);
  close(agreement.pearson, 4.5 / Math.sqrt(26.25), 1e-12);
});

test('criterionCeiling reports per-criterion means and the count at the maximum', () => {
  const records = [
    { task_id: 'T1', condition_code: 'A', judges: [], checks: [], exclusion: null, criteria: [{ id: 'C1', score: 4 }, { id: 'C2', score: 2 }] },
    { task_id: 'T1', condition_code: 'B', judges: [], checks: [], exclusion: null, criteria: { C1: 4, C2: 4 } },
    {
      task_id: 'T2',
      condition_code: 'A',
      judges: [{ judge_id: 'J1', total: 5, criteria: [{ id: 'C1', score: 4 }, { id: 'C2', score: 4 }] }],
      checks: [],
      exclusion: null
    },
    { task_id: 'T2', condition_code: 'B', judges: [], checks: [], exclusion: 'timeout', criteria: [{ id: 'C1', score: 0 }] }
  ];

  const ceiling = criterionCeiling(records);
  const c1 = ceiling.criteria.find((criterion) => criterion.id === 'C1');
  const c2 = ceiling.criteria.find((criterion) => criterion.id === 'C2');

  assert.equal(c1.n, 3);
  assert.equal(c1.mean, 4);
  assert.equal(c1.max, 4);
  assert.equal(c1.at_max, 3);

  assert.equal(c2.n, 3);
  close(c2.mean, 10 / 3);
  assert.equal(c2.at_max, 2);

  const capped = criterionCeiling(records, { C2: 2 });
  assert.equal(capped.criteria.find((criterion) => criterion.id === 'C2').at_max, 1);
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

  const report = markdown(result);
  assert.match(report, /Tasks: 3/);
  assert.match(report, /observed, not verified/i);
  assert.match(report, /\| T1 \|/);

  const defaults = analyzeExperiment(records, { resamples: 100 });
  assert.equal(defaults.baseline, 'A');
  assert.equal(defaults.treatment, 'B');
});
