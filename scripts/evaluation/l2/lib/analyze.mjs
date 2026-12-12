// L2 analysis: task-level paired comparison, exact non-parametric tests,
// seeded percentile bootstrap, judge agreement and rubric ceiling.
//
// The task is the unit of analysis (07-l2-experiment-design.md §4). Repetitions
// are averaged inside a task-condition cell and judges are repeated
// measurements of the same answer, not independent runs. This module is
// deterministic, dependency-free (Node builtins only) and never calls a model.

const PASS_STATUSES = new Set(['pass', 'passed', 'ok', 'skipped', 'skip']);

/** Coerce a value to a finite number, or null. Never turns null into 0. */
function toFinite(value) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function mean(values) {
  if (!values.length) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/**
 * A failed must-pass check. Without severity metadata (the minimal record
 * shape is `{id, status}`) every non-passing check is treated as must-pass;
 * when a severity is present only `MP` gates. `unavailable`, `timeout` and
 * `infrastructure-error` are not passes.
 */
function isMustPass(check) {
  if (typeof check?.must_pass === 'boolean') return check.must_pass;
  if (typeof check?.mustPass === 'boolean') return check.mustPass;
  const severity = check?.severity == null ? null : String(check.severity).toUpperCase();
  if (severity) return severity === 'MP';
  return true;
}

function checkFailed(check) {
  const status = String(check?.status ?? '').toLowerCase();
  return !PASS_STATUSES.has(status);
}

/**
 * Group run records by task and condition.
 *
 * A run score is the mean of its judge totals. Excluded records
 * (`exclusion != null`) never enter the table. `must_pass_failed` is the
 * pre-registered worst-case rule: any run in the cell with a failed must-pass
 * check marks the whole cell.
 *
 * @param {Array<{task_id: string, condition_code: string, judges?: Array<{judge_id?: string, total?: number}>, checks?: Array<{id: string, status: string, severity?: string}>, exclusion?: unknown}>} records
 * @returns {{tasks: Array<{task_id: string, conditions: Record<string, {mean: number|null, n_runs: number, judge_mean: number|null, must_pass_failed: boolean}>}>}}
 */
export function taskMeans(records) {
  const tasks = new Map();
  for (const record of records ?? []) {
    if (record.exclusion != null) continue;
    const taskId = String(record.task_id);
    const conditionCode = String(record.condition_code);
    let task = tasks.get(taskId);
    if (!task) {
      task = { task_id: taskId, conditions: {} };
      tasks.set(taskId, task);
    }
    let cell = task.conditions[conditionCode];
    if (!cell) {
      cell = { runScores: [], judgeTotals: [], nRuns: 0, mustPassFailed: false };
      task.conditions[conditionCode] = cell;
    }
    cell.nRuns += 1;
    const totals = (record.judges ?? [])
      .map((judge) => toFinite(judge.total ?? judge.score))
      .filter((total) => total != null);
    if (totals.length) {
      cell.runScores.push(mean(totals));
      cell.judgeTotals.push(...totals);
    }
    for (const check of record.checks ?? []) {
      if (isMustPass(check) && checkFailed(check)) cell.mustPassFailed = true;
    }
  }

  return {
    tasks: [...tasks.values()].map((task) => ({
      task_id: task.task_id,
      conditions: Object.fromEntries(
        Object.entries(task.conditions).map(([condition, cell]) => [
          condition,
          {
            mean: mean(cell.runScores),
            n_runs: cell.nRuns,
            judge_mean: mean(cell.judgeTotals),
            must_pass_failed: cell.mustPassFailed
          }
        ])
      )
    }))
  };
}

/**
 * One paired difference per task present in both conditions:
 * `treatment - baseline`. Accepts the task table or its `tasks` array.
 */
export function pairedDifferences(taskTable, baseline, treatment) {
  const tasks = Array.isArray(taskTable) ? taskTable : taskTable?.tasks ?? [];
  const pairs = [];
  for (const task of tasks) {
    const base = task.conditions?.[baseline];
    const treat = task.conditions?.[treatment];
    if (!base || !treat || !Number.isFinite(base.mean) || !Number.isFinite(treat.mean)) continue;
    pairs.push({
      task_id: task.task_id,
      baseline: base.mean,
      treatment: treat.mean,
      difference: treat.mean - base.mean
    });
  }
  return pairs;
}

/** Descriptive statistics. SD is the sample SD (n - 1); SD is 0 for n = 1. */
export function summaryStats(values) {
  const sorted = (values ?? [])
    .map(toFinite)
    .filter((value) => value != null)
    .sort((a, b) => a - b);
  const n = sorted.length;
  if (!n) return { n: 0, mean: null, median: null, sd: null, min: null, max: null };
  const average = mean(sorted);
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const sd = n < 2
    ? 0
    : Math.sqrt(sorted.reduce((sum, value) => sum + (value - average) ** 2, 0) / (n - 1));
  return { n, mean: average, median, sd, min: sorted[0], max: sorted[n - 1] };
}

/** mulberry32 PRNG: deterministic floats in [0, 1) from a 32-bit seed. */
function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Type-7 (linear interpolation) quantile of an ascending array. */
function quantile(sorted, q) {
  if (!sorted.length) return null;
  if (sorted.length === 1) return sorted[0];
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

/**
 * Percentile bootstrap over tasks (resample tasks with replacement).
 * Deterministic for a given seed; the seed is echoed in the result.
 */
export function bootstrapCI(values, options = {}) {
  const { resamples = 10000, seed = 1, alpha = 0.05 } = options;
  const clean = (values ?? []).map(toFinite).filter((value) => value != null);
  if (!clean.length) return { low: null, high: null, resamples, seed };

  const random = mulberry32(seed);
  const n = clean.length;
  const means = new Array(resamples);
  for (let r = 0; r < resamples; r++) {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += clean[Math.floor(random() * n)];
    means[r] = sum / n;
  }
  means.sort((a, b) => a - b);
  return {
    low: quantile(means, alpha / 2),
    high: quantile(means, 1 - alpha / 2),
    resamples,
    seed
  };
}

/** Exact two-sided binomial p-value for the sign test, via log-sum-exp. */
function binomialTwoSided(positive, n) {
  const tail = Math.min(positive, n - positive);
  let logChoose = 0;
  const terms = [];
  for (let k = 0; k <= tail; k++) {
    if (k > 0) logChoose += Math.log(n - k + 1) - Math.log(k);
    terms.push(logChoose);
  }
  const largest = Math.max(...terms);
  const sum = terms.reduce((acc, term) => acc + Math.exp(term - largest), 0);
  const logTail = largest + Math.log(sum);
  return Math.min(1, 2 * Math.exp(logTail - n * Math.LN2));
}

/**
 * Sign test with zeros dropped (they carry no direction).
 * Returns the counts and the exact two-sided binomial p-value.
 */
export function signTest(values) {
  let positive = 0;
  let negative = 0;
  let zero = 0;
  for (const raw of values ?? []) {
    const value = toFinite(raw);
    if (value == null || value === 0) zero += 1;
    else if (value > 0) positive += 1;
    else negative += 1;
  }
  const n = positive + negative;
  return {
    positive,
    negative,
    zero,
    n,
    p: n === 0 ? 1 : binomialTwoSided(positive, n)
  };
}

/** Complementary error function (Numerical Recipes approximation). */
function erfc(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + z / 2);
  const poly = t * (1.00002368 +
    t * (0.37409196 +
    t * (0.09678418 +
    t * (-0.18628806 +
    t * (0.27886807 +
    t * (-1.13520398 +
    t * (1.48851587 +
    t * (-0.82215223 +
    t * 0.17087277))))))));
  const r = t * Math.exp(-z * z - 1.26551223 + poly);
  return x >= 0 ? r : 2 - r;
}

function normalTail(x) {
  return 0.5 * erfc(x / Math.SQRT2);
}

/**
 * Wilcoxon signed-rank test, two-sided.
 *
 * Zeros are dropped. For n <= 20 the exact null distribution of the positive
 * rank sum is built by subset-sum dynamic programming over the (tie-averaged,
 * doubled to stay integral) ranks. For n > 20 a normal approximation with tie
 * correction is used. `statistic` is the positive rank sum W+.
 */
export function wilcoxonSignedRank(values) {
  const nonZero = (values ?? []).map(toFinite).filter((value) => value != null && value !== 0);
  const n = nonZero.length;
  if (!n) return { statistic: 0, p: 1, n: 0, method: 'exact' };

  const absolute = nonZero.map((value) => Math.abs(value));
  const order = absolute.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const doubledRanks = new Array(n);
  for (let i = 0; i < n;) {
    let j = i;
    while (j + 1 < n && order[j + 1].value === order[i].value) j += 1;
    const averageRank = (i + 1 + (j + 1)) / 2;
    for (let k = i; k <= j; k++) doubledRanks[order[k].index] = Math.round(2 * averageRank);
    i = j + 1;
  }

  const doubledWPlus = nonZero.reduce(
    (sum, value, index) => sum + (value > 0 ? doubledRanks[index] : 0),
    0
  );

  if (n <= 20) {
    const total = doubledRanks.reduce((sum, rank) => sum + rank, 0);
    const counts = new Array(total + 1).fill(0);
    counts[0] = 1;
    let reach = 0;
    for (const rank of doubledRanks) {
      for (let s = reach; s >= 0; s--) {
        if (counts[s] !== 0) counts[s + rank] += counts[s];
      }
      reach += rank;
    }
    let lower = 0;
    let upper = 0;
    for (let s = 0; s <= total; s++) {
      if (s <= doubledWPlus) lower += counts[s];
      if (s >= doubledWPlus) upper += counts[s];
    }
    const outcomes = 2 ** n;
    return {
      statistic: doubledWPlus / 2,
      p: Math.min(1, (2 * Math.min(lower, upper)) / outcomes),
      n,
      method: 'exact'
    };
  }

  const tieCounts = new Map();
  for (const value of absolute) tieCounts.set(value, (tieCounts.get(value) ?? 0) + 1);
  const tieSum = [...tieCounts.values()].reduce((sum, count) => sum + (count ** 3 - count), 0);
  const variance = (n * (n + 1) * (2 * n + 1) - tieSum / 2) / 24;
  const expected = n * (n + 1) / 4;
  const sd = Math.sqrt(variance);
  if (!(sd > 0)) return { statistic: doubledWPlus / 2, p: 1, n, method: 'normal-approximation' };
  const z = (doubledWPlus / 2 - expected) / sd;
  return {
    statistic: doubledWPlus / 2,
    p: Math.min(1, 2 * normalTail(Math.abs(z))),
    n,
    method: 'normal-approximation'
  };
}

/**
 * Cohen's dz: mean difference divided by the sample SD of the differences.
 * Returns null when the SD is zero but the mean is not (undefined effect).
 */
export function cohensDz(values) {
  const clean = (values ?? []).map(toFinite).filter((value) => value != null);
  if (!clean.length) return null;
  const average = mean(clean);
  if (clean.length < 2) return average === 0 ? 0 : null;
  const sd = Math.sqrt(clean.reduce((sum, value) => sum + (value - average) ** 2, 0) / (clean.length - 1));
  if (sd === 0) return average === 0 ? 0 : null;
  return average / sd;
}

function pearson(xs, ys) {
  const n = xs.length;
  if (n < 2) return null;
  const meanX = mean(xs);
  const meanY = mean(ys);
  let covariance = 0;
  let varianceX = 0;
  let varianceY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    covariance += dx * dy;
    varianceX += dx * dx;
    varianceY += dy * dy;
  }
  if (varianceX === 0 || varianceY === 0) return null;
  return covariance / Math.sqrt(varianceX * varianceY);
}

/**
 * Agreement between exactly two judge totals per record. Excluded records and
 * records with a different number of judges are ignored. `mad` is the mean
 * absolute difference; `pearson` is the correlation of the two totals.
 */
export function judgeAgreement(records) {
  const pairs = [];
  for (const record of records ?? []) {
    if (record.exclusion != null) continue;
    const judges = record.judges ?? [];
    if (judges.length !== 2) continue;
    const first = toFinite(judges[0].total ?? judges[0].score);
    const second = toFinite(judges[1].total ?? judges[1].score);
    if (first == null || second == null) continue;
    pairs.push([first, second]);
  }
  const n = pairs.length;
  if (!n) return { n: 0, exact: 0, within_one: 0, mad: null, pearson: null };

  let exact = 0;
  let withinOne = 0;
  let absoluteSum = 0;
  for (const [first, second] of pairs) {
    const difference = Math.abs(first - second);
    if (difference === 0) exact += 1;
    if (difference <= 1) withinOne += 1;
    absoluteSum += difference;
  }
  return {
    n,
    exact,
    within_one: withinOne,
    mad: absoluteSum / n,
    pearson: pearson(pairs.map(([first]) => first), pairs.map(([, second]) => second))
  };
}

/** Normalize criterion scores from arrays ({id, score}) or objects ({C1: 2}). */
function criterionScores(source) {
  if (!source) return [];
  if (Array.isArray(source)) {
    const scores = [];
    for (const entry of source) {
      if (!entry || typeof entry !== 'object') continue;
      const id = entry.id ?? entry.criterion ?? entry.name;
      const score = toFinite(entry.score ?? entry.value ?? entry.points);
      if (id != null && score != null) scores.push({ id: String(id), score });
    }
    return scores;
  }
  if (typeof source === 'object') {
    const scores = [];
    for (const [id, raw] of Object.entries(source)) {
      const score = toFinite(raw);
      if (score != null) scores.push({ id, score });
    }
    return scores;
  }
  return [];
}

function recordCriterionScores(record) {
  const scores = [
    ...criterionScores(record.criteria),
    ...criterionScores(record.criterion_scores),
    ...criterionScores(record.scores)
  ];
  for (const judge of record.judges ?? []) {
    scores.push(
      ...criterionScores(judge.criteria),
      ...criterionScores(judge.criterion_scores),
      ...criterionScores(judge.scores)
    );
  }
  return scores;
}

/**
 * Per-criterion mean and the count at the rubric maximum.
 *
 * `rubricMax` is either one number for every criterion or an object keyed by
 * criterion ID (with an optional `default`). It defaults to the level scale
 * maximum 4.
 */
export function criterionCeiling(records, rubricMax = 4) {
  const maxFor = (id) => {
    if (typeof rubricMax === 'number') return rubricMax;
    if (rubricMax && typeof rubricMax === 'object') {
      return toFinite(rubricMax[id] ?? rubricMax.default) ?? 4;
    }
    return 4;
  };
  const accumulated = new Map();
  for (const record of records ?? []) {
    if (record.exclusion != null) continue;
    for (const { id, score } of recordCriterionScores(record)) {
      const entry = accumulated.get(id) ?? { id, sum: 0, n: 0, atMax: 0 };
      entry.sum += score;
      entry.n += 1;
      if (score === maxFor(id)) entry.atMax += 1;
      accumulated.set(id, entry);
    }
  }
  return {
    criteria: [...accumulated.values()].map(({ id, sum, n, atMax }) => {
      const max = maxFor(id);
      return {
        id,
        mean: n ? sum / n : null,
        n,
        max,
        at_max: atMax,
        at_max_share: n ? atMax / n : null
      };
    })
  };
}

function formatNumber(value, digits = 2) {
  return value == null || !Number.isFinite(value) ? 'n/a' : value.toFixed(digits);
}

function formatP(value) {
  if (value == null || !Number.isFinite(value)) return 'n/a';
  return value < 0.001 ? value.toExponential(2) : value.toFixed(4);
}

/**
 * Full analysis of an L2 record set.
 *
 * Conditions default to the first two condition codes seen (first = baseline,
 * second = treatment). The claim names the task count and is labelled
 * observed, never verified.
 */
export function analyzeExperiment(records, options = {}) {
  const { resamples = 10000, seed = 1, alpha = 0.05, rubricMax = 24 } = options;
  const table = taskMeans(records);

  const conditionCodes = [];
  for (const task of table.tasks) {
    for (const code of Object.keys(task.conditions)) {
      if (!conditionCodes.includes(code)) conditionCodes.push(code);
    }
  }
  const baseline = options.baseline ?? conditionCodes[0] ?? 'A';
  const treatment = options.treatment ?? conditionCodes.find((code) => code !== baseline) ?? 'B';

  const paired = pairedDifferences(table, baseline, treatment);
  const differences = paired.map((pair) => pair.difference);
  const summary = summaryStats(differences);
  const ci = bootstrapCI(differences, { resamples, seed, alpha });
  const sign = signTest(differences);
  const wilcoxon = wilcoxonSignedRank(differences);
  const dz = cohensDz(differences);
  const agreement = judgeAgreement(records);
  const ceiling = criterionCeiling(
    records,
    options.criterionMax ?? (typeof rubricMax === 'object' && rubricMax !== null ? rubricMax : 4)
  );
  const excluded = (records ?? []).filter((record) => record.exclusion != null).length;

  const claim = `Observed on ${paired.length} tasks (${baseline} vs ${treatment}): mean paired difference ${formatNumber(summary.mean)} (${Math.round((1 - alpha) * 100)}% CI ${formatNumber(ci.low)} to ${formatNumber(ci.high)}); ${sign.positive} favour ${treatment}, ${sign.negative} favour ${baseline}, ${sign.zero} tie. This is observed, not verified.`;

  return {
    baseline,
    treatment,
    alpha,
    task_count: paired.length,
    rubric_max: rubricMax,
    tasks: table.tasks,
    paired,
    summary,
    ci,
    sign_test: sign,
    wilcoxon,
    dz,
    judge_agreement: agreement,
    criterion_ceiling: ceiling,
    excluded,
    claim
  };
}

/** Compact Markdown rendering of an `analyzeExperiment` result. */
export function markdown(result) {
  const lines = [];
  lines.push('## L2 analysis (observed, not verified)');
  lines.push('');
  lines.push(`- Tasks: ${result.task_count}`);
  lines.push(`- Excluded runs: ${result.excluded}`);
  lines.push(`- Baseline / treatment: ${result.baseline} / ${result.treatment}`);
  lines.push(`- Mean paired difference: ${formatNumber(result.summary.mean)} (${Math.round((1 - result.alpha) * 100)}% CI ${formatNumber(result.ci.low)} to ${formatNumber(result.ci.high)})`);
  lines.push(`- Sign test: ${result.sign_test.positive} positive, ${result.sign_test.negative} negative, ${result.sign_test.zero} zero; p = ${formatP(result.sign_test.p)}`);
  lines.push(`- Wilcoxon signed-rank: W+ = ${formatNumber(result.wilcoxon.statistic)}; p = ${formatP(result.wilcoxon.p)} (${result.wilcoxon.method}, n = ${result.wilcoxon.n})`);
  lines.push(`- Cohen's dz: ${formatNumber(result.dz)}`);
  lines.push(`- Judge agreement: n = ${result.judge_agreement.n}, exact = ${result.judge_agreement.exact}, within one = ${result.judge_agreement.within_one}, MAD = ${formatNumber(result.judge_agreement.mad)}, r = ${formatNumber(result.judge_agreement.pearson)}`);
  lines.push('');
  lines.push('| Task | Baseline | Treatment | Difference |');
  lines.push('|---|---:|---:|---:|');
  for (const pair of result.paired) {
    lines.push(`| ${pair.task_id} | ${formatNumber(pair.baseline)} | ${formatNumber(pair.treatment)} | ${formatNumber(pair.difference)} |`);
  }
  lines.push('');
  lines.push(result.claim);
  return lines.join('\n');
}
