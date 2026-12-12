// L2 analysis: task-level paired comparison, capped primary outcome, exact
// non-parametric tests, seeded percentile bootstrap, judge agreement and
// rubric ceiling.
//
// The task is the unit of analysis (07-l2-experiment-design.md §4). Repetitions
// are averaged inside a task-condition cell and judges are repeated
// measurements of the same answer, not independent runs. This module is
// deterministic, dependency-free (Node builtins only) and never calls a model.
//
// Primary outcome (H1): the capped final score. The raw judge mean is capped by
// the worst acceptance-check outcome (CD -> 4, MP -> 8, NC -> 16) and by the
// rubric scale maximum. A CD check implies MP.

const DEFAULT_SCALE_MAX = 24;
const DEFAULT_MIN_TASKS = 8;
const DEFAULT_MIN_JUDGES = 2;
const DEFAULT_INVALID_STATUSES = ['unavailable', 'timeout', 'infrastructure-error'];
const PRNG_ALGORITHM = 'mulberry32-v1';
const CAPS = { CD: 4, MP: 8, NC: 16 };
const PASS_STATUSES = new Set(['pass', 'passed', 'ok', 'skipped', 'skip']);
const PEARSON_CAVEAT = 'inflated by between-condition spread; not a reliability coefficient';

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

function normalizeStatus(status) {
  return String(status ?? '').toLowerCase();
}

function checkFailed(check) {
  return !PASS_STATUSES.has(normalizeStatus(check?.status));
}

/** Stable task ordering that does not depend on locale or input order. */
function compareTaskIds(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * Check severity. Explicit severity wins; `must_pass` is mapped; a severity
 * table (from the frozen rubric) is consulted by check ID. The minimal record
 * shape has no severity, so an unknown check is treated as MP: the
 * conservative default that gates the task and caps at 8.
 */
function severityOf(check, checkSeverities) {
  const explicit = check?.severity == null ? null : String(check.severity).toUpperCase();
  if (explicit === 'MP' || explicit === 'CD' || explicit === 'NC') return explicit;
  if (typeof check?.must_pass === 'boolean') return check.must_pass ? 'MP' : 'NC';
  if (typeof check?.mustPass === 'boolean') return check.mustPass ? 'MP' : 'NC';
  const mapped = check?.id == null ? null : checkSeverities?.[check.id];
  if (mapped != null) {
    const severity = String(mapped).toUpperCase();
    if (severity === 'MP' || severity === 'CD' || severity === 'NC') return severity;
  }
  return 'MP';
}

function capForCounts(counts) {
  if (counts.CD > 0) return { cap: CAPS.CD, reason: 'CD' };
  if (counts.MP > 0) return { cap: CAPS.MP, reason: 'MP' };
  if (counts.NC > 0) return { cap: CAPS.NC, reason: 'NC' };
  return { cap: null, reason: null };
}

function exclusionReason(exclusion) {
  if (exclusion == null) return null;
  if (typeof exclusion === 'string') return exclusion;
  if (typeof exclusion === 'object') return exclusion.reason ?? 'excluded';
  return String(exclusion);
}

/**
 * Group run records by task and condition.
 *
 * Per run the table reports the raw judge mean, an adjudicated value when the
 * record has one, the applied cap and its reason, and the capped final score.
 * The cell `mean` is the mean of the capped final scores (the primary
 * outcome); `raw_mean` and `final_mean` are reported alongside.
 *
 * Excluded records (`exclusion != null`) and invalid runs (incomplete judge
 * set, duplicate judge ID, a judge total above `scaleMax`, an invalid exit
 * status) are listed with reasons and never enter a cell. A task is marked
 * invalid when an MP or CD check has a status from `invalidStatuses`; the
 * whole task is then dropped from paired analysis.
 *
 * @param {Array<object>} records
 * @param {{scaleMax?: number, minJudges?: number, invalidStatuses?: string[], checkSeverities?: Record<string, string>}} [options]
 */
export function taskMeans(records, options = {}) {
  const scaleMax = options.scaleMax ?? DEFAULT_SCALE_MAX;
  const minJudges = options.minJudges ?? DEFAULT_MIN_JUDGES;
  const checkSeverities = options.checkSeverities ?? {};
  const invalidStatuses = new Set(
    (options.invalidStatuses ?? DEFAULT_INVALID_STATUSES).map(normalizeStatus)
  );

  const tasks = new Map();
  const excludedRuns = [];
  const invalidRuns = [];

  for (const [recordIndex, record] of (records ?? []).entries()) {
    const taskId = String(record.task_id);
    const condition = String(record.condition_code);
    const runId = record.run_id ?? null;

    if (record.exclusion != null) {
      excludedRuns.push({
        run_id: runId,
        task_id: taskId,
        condition_code: condition,
        reason: exclusionReason(record.exclusion)
      });
      continue;
    }

    let task = tasks.get(taskId);
    if (!task) {
      task = { task_id: taskId, invalid: false, invalid_reasons: [], conditions: Object.create(null) };
      tasks.set(taskId, task);
    }

    const invalidReasons = [];
    // Any non-ok exit status is invalid for the primary analysis. `invalidStatuses`
    // still governs check-level statuses below.
    if (record.exit_status != null && normalizeStatus(record.exit_status) !== 'ok') {
      invalidReasons.push(`exit_status ${record.exit_status}`);
    }
    if ((record.judges ?? []).length > 2 && !record.adjudication) {
      invalidReasons.push('more than two judges without adjudication');
    }

    const judgeTotals = [];
    const seenJudgeIds = new Set();
    for (const [index, judge] of (record.judges ?? []).entries()) {
      const judgeId = judge.judge_id ?? `judge-${index + 1}`;
      const total = toFinite(judge.total ?? judge.score);
      if (total == null) continue;
      if (seenJudgeIds.has(judgeId)) invalidReasons.push(`duplicate judge_id ${judgeId}`);
      seenJudgeIds.add(judgeId);
      if (total > scaleMax) invalidReasons.push(`judge ${judgeId} total ${total} exceeds scale_max ${scaleMax}`);
      judgeTotals.push({ judge_id: judgeId, total });
    }

    const adjudication = record.adjudication && toFinite(record.adjudication.total) != null
      ? {
          judge_id: record.adjudication.judge_id ?? null,
          total: toFinite(record.adjudication.total),
          criteria: record.adjudication.criteria ?? null
        }
      : null;
    if (adjudication && adjudication.total > scaleMax) {
      invalidReasons.push(`adjudicated total ${adjudication.total} exceeds scale_max ${scaleMax}`);
    }

    const originalTotals = adjudication?.judge_id != null
      ? judgeTotals.filter((judge) => judge.judge_id !== adjudication.judge_id)
      : judgeTotals;
    if (originalTotals.length < minJudges) {
      invalidReasons.push(
        `incomplete judge set: ${originalTotals.length} original judge total${originalTotals.length === 1 ? '' : 's'}, at least ${minJudges} required`
      );
    }

    // Checks are inspected even when the run itself is invalid: an
    // unavailable/timeout/infrastructure-error MP or CD check invalidates the
    // whole task, both conditions.
    const checkCounts = { MP: 0, CD: 0, NC: 0 };
    for (const check of record.checks ?? []) {
      const severity = severityOf(check, checkSeverities);
      const status = normalizeStatus(check.status);
      if ((severity === 'MP' || severity === 'CD') && invalidStatuses.has(status)) {
        task.invalid = true;
        task.invalid_reasons.push({
          condition_code: condition,
          run_id: runId,
          check_id: check.id ?? null,
          severity,
          status: check.status ?? null
        });
      }
      if (checkFailed(check)) checkCounts[severity] += 1;
    }

    if (invalidReasons.length) {
      invalidRuns.push({
        record_index: recordIndex,
        run_id: runId,
        task_id: taskId,
        condition_code: condition,
        reasons: invalidReasons,
        // Check outcomes are still reported for an invalid run; they are not
        // folded into the task cells to avoid double counting.
        mp_failed: checkCounts.MP + checkCounts.CD,
        cd_failed: checkCounts.CD,
        nc_failed: checkCounts.NC
      });
      continue;
    }

    const { cap, reason: capReason } = capForCounts(checkCounts);
    const raw = mean(originalTotals.map((judge) => judge.total));
    const score = adjudication ? adjudication.total : raw;
    const final = Math.min(score, cap ?? Infinity, scaleMax);
    const judgeValues = originalTotals.map((judge) => judge.total);
    const mpFailed = checkCounts.MP + checkCounts.CD; // CD implies MP

    let cell = task.conditions[condition];
    if (!cell) {
      cell = {
        rawScores: [],
        runScores: [],
        finalScores: [],
        caps: [],
        judgeTotals: [],
        nRuns: 0,
        mustPassFailed: false,
        mpFailures: 0,
        cdFailures: 0,
        ncFailures: 0,
        runsWithMpFailure: 0,
        runs: []
      };
      task.conditions[condition] = cell;
    }
    cell.nRuns += 1;
    cell.rawScores.push(raw);
    cell.runScores.push(score);
    cell.finalScores.push(final);
    if (cap != null) cell.caps.push(cap);
    cell.judgeTotals.push(...judgeValues);
    cell.mpFailures += mpFailed;
    cell.cdFailures += checkCounts.CD;
    cell.ncFailures += checkCounts.NC;
    if (mpFailed > 0) {
      cell.mustPassFailed = true;
      cell.runsWithMpFailure += 1;
    }
    cell.runs.push({
      run_id: runId,
      raw,
      adjudicated: adjudication ? adjudication.total : null,
      score,
      cap,
      cap_reason: capReason,
      final,
      judge_totals: originalTotals,
      judge_spread: judgeValues.length ? Math.max(...judgeValues) - Math.min(...judgeValues) : null,
      adjudication_delta: adjudication ? adjudication.total - raw : null,
      mp_failed: mpFailed,
      cd_failed: checkCounts.CD,
      nc_failed: checkCounts.NC
    });
  }

  const taskList = [...tasks.values()]
    .map((task) => ({
      task_id: task.task_id,
      invalid: task.invalid,
      invalid_reasons: task.invalid_reasons,
      conditions: Object.fromEntries(
        Object.entries(task.conditions).map(([condition, cell]) => [
          condition,
          {
            mean: mean(cell.finalScores),
            n_runs: cell.nRuns,
            judge_mean: mean(cell.judgeTotals),
            must_pass_failed: cell.mustPassFailed,
            raw_mean: mean(cell.rawScores),
            score_mean: mean(cell.runScores),
            final_mean: mean(cell.finalScores),
            cap_mean: mean(cell.caps),
            capped_runs: cell.caps.length,
            mp_failures: cell.mpFailures,
            cd_failures: cell.cdFailures,
            nc_failures: cell.ncFailures,
            runs_with_mp_failure: cell.runsWithMpFailure,
            runs: cell.runs
          }
        ])
      )
    }))
    .sort((a, b) => compareTaskIds(a.task_id, b.task_id));

  return { tasks: taskList, excluded_runs: excludedRuns, invalid_runs: invalidRuns };
}

/**
 * One paired difference per valid task present in both conditions:
 * `treatment - baseline`, sorted by task ID. Accepts the task table or its
 * `tasks` array.
 */
export function pairedDifferences(taskTable, baseline, treatment) {
  const tasks = Array.isArray(taskTable) ? taskTable : taskTable?.tasks ?? [];
  const pairs = [];
  for (const task of tasks) {
    if (task.invalid) continue;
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
  return pairs.sort((a, b) => compareTaskIds(a.task_id, b.task_id));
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
 * Values are sorted first, so the interval is independent of input order.
 * Deterministic for a given seed; the seed and PRNG are echoed.
 */
export function bootstrapCI(values, options = {}) {
  const { resamples = 10000, seed = 1, alpha = 0.05 } = options;
  const clean = (values ?? [])
    .map(toFinite)
    .filter((value) => value != null)
    .sort((a, b) => a - b);
  if (!clean.length) {
    return { low: null, high: null, resamples, seed, algorithm: PRNG_ALGORITHM };
  }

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
    seed,
    algorithm: PRNG_ALGORITHM
  };
}

/** Seeded percentile bootstrap interval for Cohen's dz. */
export function bootstrapDzCI(values, options = {}) {
  const { resamples = 10000, seed = 1, alpha = 0.05 } = options;
  const clean = (values ?? [])
    .map(toFinite)
    .filter((value) => value != null)
    .sort((a, b) => a - b);
  if (clean.length < 2) {
    return { low: null, high: null, resamples, seed, algorithm: PRNG_ALGORITHM };
  }

  const random = mulberry32(seed);
  const n = clean.length;
  const statistics = [];
  for (let r = 0; r < resamples; r++) {
    const sample = new Array(n);
    for (let i = 0; i < n; i++) sample[i] = clean[Math.floor(random() * n)];
    const average = mean(sample);
    const sd = Math.sqrt(sample.reduce((sum, value) => sum + (value - average) ** 2, 0) / (n - 1));
    if (sd > 0) statistics.push(average / sd);
  }
  if (!statistics.length) {
    return { low: null, high: null, resamples, seed, algorithm: PRNG_ALGORITHM };
  }
  statistics.sort((a, b) => a - b);
  return {
    low: quantile(statistics, alpha / 2),
    high: quantile(statistics, 1 - alpha / 2),
    resamples,
    seed,
    algorithm: PRNG_ALGORITHM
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
 * Sign test with zeros dropped (they carry no direction). Missing and
 * non-finite values are counted separately as `missing`, never as ties.
 */
export function signTest(values) {
  let positive = 0;
  let negative = 0;
  let zero = 0;
  let missing = 0;
  for (const raw of values ?? []) {
    const value = toFinite(raw);
    if (value == null) missing += 1;
    else if (value === 0) zero += 1;
    else if (value > 0) positive += 1;
    else negative += 1;
  }
  const n = positive + negative;
  return {
    positive,
    negative,
    zero,
    missing,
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

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028,
  771.32342877765313, -176.61502916214059, 12.507343278686905,
  -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
];

function lgamma(z) {
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
  z -= 1;
  let x = LANCZOS[0];
  for (let i = 1; i < LANCZOS.length; i++) x += LANCZOS[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

function betacf(a, b, x) {
  const MAX_ITERATIONS = 200;
  const EPSILON = 3e-14;
  const TINY = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < TINY) d = TINY;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAX_ITERATIONS; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + aa / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < EPSILON) break;
  }
  return h;
}

function regularizedIncompleteBeta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const front = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return (front * betacf(a, b, x)) / a;
  return 1 - (front * betacf(b, a, 1 - x)) / b;
}

function studentTTwoSidedP(t, df) {
  if (!Number.isFinite(t)) return 0;
  if (!(df > 0)) return null;
  return regularizedIncompleteBeta(df / (df + t * t), df / 2, 0.5);
}

/**
 * Paired t-test as a secondary statistic (the Wilcoxon is primary).
 * Returns null fields when n < 2 or the SD is zero.
 */
export function pairedTTest(values) {
  const clean = (values ?? []).map(toFinite).filter((value) => value != null);
  const stats = summaryStats(clean);
  const n = clean.length;
  if (n < 2) {
    return { t: null, df: Math.max(0, n - 1), p: null, n, mean: stats.mean, sd: stats.sd };
  }
  if (!(stats.sd > 0)) {
    if (stats.mean === 0) return { t: 0, df: n - 1, p: 1, n, mean: 0, sd: 0 };
    return { t: null, df: n - 1, p: 0, n, mean: stats.mean, sd: 0, reason: 'zero variance' };
  }
  const t = stats.mean / (stats.sd / Math.sqrt(n));
  return {
    t,
    df: n - 1,
    p: studentTTwoSidedP(t, n - 1),
    n,
    mean: stats.mean,
    sd: stats.sd
  };
}

/** Simple equal-width histogram; the maximum falls in the last bin. */
export function histogram(values, binCount) {
  const clean = (values ?? []).map(toFinite).filter((value) => value != null);
  if (!clean.length) return { bins: [], min: null, max: null, n: 0 };
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const count = Math.max(1, binCount ?? Math.ceil(Math.sqrt(clean.length)));
  if (min === max) return { bins: [{ low: min, high: max, count: clean.length }], min, max, n: clean.length };
  const width = (max - min) / count;
  const bins = Array.from({ length: count }, (_, index) => ({
    low: min + index * width,
    high: min + (index + 1) * width,
    count: 0
  }));
  for (const value of clean) {
    const index = Math.min(count - 1, Math.floor((value - min) / width));
    bins[index].count += 1;
  }
  return { bins, min, max, n: clean.length };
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

/** Merge several criterion sources, last score wins per criterion ID. */
function mergedCriterionScores(sources) {
  const merged = new Map();
  for (const source of sources) {
    for (const { id, score } of criterionScores(source)) merged.set(id, score);
  }
  return merged;
}

function summarizeDifferences(values) {
  let exact = 0;
  let withinOne = 0;
  let absoluteSum = 0;
  for (const value of values) {
    const difference = Math.abs(value);
    if (difference === 0) exact += 1;
    if (difference <= 1) withinOne += 1;
    absoluteSum += difference;
  }
  return {
    n: values.length,
    exact,
    within_one: withinOne,
    mad: values.length ? absoluteSum / values.length : null
  };
}

/**
 * Judge agreement, paired by judge ID (never by array position).
 *
 * Records with two or more original judges contribute their judge pairs
 * (a three-judge record is included, not dropped). When a record has an
 * adjudication, an explicit comparison between the original judge mean and
 * the adjudicated total is reported separately in `adjudicated`. `mad` is the
 * local measure; `pearson` is reported with its caveat. `criteria` holds the
 * per-criterion disagreement.
 */
export function judgeAgreement(records) {
  const comparisons = [];
  const adjudicatedComparisons = [];
  const criteria = new Map();

  for (const record of records ?? []) {
    if (record.exclusion != null) continue;

    const judgeMap = new Map();
    let duplicate = false;
    for (const [index, judge] of (record.judges ?? []).entries()) {
      const id = judge.judge_id ?? `judge-${index + 1}`;
      const total = toFinite(judge.total ?? judge.score);
      if (total == null) continue;
      if (judgeMap.has(id)) duplicate = true;
      judgeMap.set(id, total);
    }
    if (duplicate) continue;

    const ids = [...judgeMap.keys()].sort();
    const adjudication = record.adjudication && toFinite(record.adjudication.total) != null
      ? { judge_id: record.adjudication.judge_id ?? null, total: toFinite(record.adjudication.total) }
      : null;
    const adjudicatorId = adjudication?.judge_id ?? null;
    const originalIds = adjudicatorId == null ? ids : ids.filter((id) => id !== adjudicatorId);

    const pairIds = (list) => {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          comparisons.push({
            record_id: record.run_id ?? null,
            judge_a: list[i],
            judge_b: list[j],
            a: judgeMap.get(list[i]),
            b: judgeMap.get(list[j]),
            difference: Math.abs(judgeMap.get(list[i]) - judgeMap.get(list[j]))
          });
        }
      }
    };
    pairIds(originalIds);

    if (adjudication) {
      const originalMean = mean(originalIds.map((id) => judgeMap.get(id)));
      if (originalMean != null) {
        adjudicatedComparisons.push({
          record_id: record.run_id ?? null,
          judge_id: adjudicatorId,
          raw_mean: originalMean,
          adjudicated: adjudication.total,
          difference: adjudication.total - originalMean
        });
      }
    }

    // Per-criterion disagreement, one score per judge ID.
    const criteriaByJudge = new Map();
    for (const [index, judge] of (record.judges ?? []).entries()) {
      const id = judge.judge_id ?? `judge-${index + 1}`;
      const scores = mergedCriterionScores([judge.criteria, judge.criterion_scores, judge.scores]);
      if (scores.size) criteriaByJudge.set(id, scores);
    }
    if (record.adjudication?.criteria != null) {
      const id = adjudicatorId ?? 'adjudicator';
      const scores = criteriaByJudge.get(id) ?? new Map();
      for (const [criterion, score] of mergedCriterionScores([record.adjudication.criteria])) {
        scores.set(criterion, score);
      }
      criteriaByJudge.set(id, scores);
    }
    const perCriterion = new Map();
    for (const [judgeId, scores] of criteriaByJudge) {
      for (const [id, score] of scores) {
        if (!perCriterion.has(id)) perCriterion.set(id, []);
        perCriterion.get(id).push({ judgeId, score });
      }
    }
    for (const [id, entries] of perCriterion) {
      entries.sort((a, b) => (a.judgeId < b.judgeId ? -1 : a.judgeId > b.judgeId ? 1 : 0));
      const entry = criteria.get(id) ?? { id, n: 0, absoluteSum: 0, exact: 0, withinOne: 0 };
      for (let i = 0; i < entries.length; i++) {
        for (let j = i + 1; j < entries.length; j++) {
          const difference = Math.abs(entries[i].score - entries[j].score);
          entry.n += 1;
          entry.absoluteSum += difference;
          if (difference === 0) entry.exact += 1;
          if (difference <= 1) entry.withinOne += 1;
        }
      }
      criteria.set(id, entry);
    }
  }

  const summary = summarizeDifferences(comparisons.map((comparison) => comparison.a - comparison.b));
  const changes = adjudicatedComparisons.map((comparison) => comparison.difference);
  return {
    n: summary.n,
    exact: summary.exact,
    within_one: summary.within_one,
    mad: summary.mad,
    pearson: pearson(comparisons.map((comparison) => comparison.a), comparisons.map((comparison) => comparison.b)),
    pearson_caveat: PEARSON_CAVEAT,
    comparisons,
    adjudicated: {
      n: adjudicatedComparisons.length,
      mean_change: mean(changes),
      mean_absolute_change: mean(changes.map(Math.abs)),
      max_absolute_change: changes.length ? Math.max(...changes.map(Math.abs)) : null,
      comparisons: adjudicatedComparisons
    },
    criteria: [...criteria.values()]
      .map(({ id, n, absoluteSum, exact, withinOne }) => ({
        id,
        n,
        mad: n ? absoluteSum / n : null,
        exact,
        within_one: withinOne
      }))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
  };
}

/**
 * Ceiling analysis per condition. Each record contributes at most one score
 * per criterion: judge-level scores take precedence over record-level scores,
 * so a record that carries both is not double counted. Multiple judges still
 * contribute one score each.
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

  const recordValues = (record) => {
    const recordLevel = mergedCriterionScores([record.criteria, record.criterion_scores, record.scores]);
    const byJudge = new Map();
    for (const [index, judge] of (record.judges ?? []).entries()) {
      const judgeId = judge.judge_id ?? `judge-${index + 1}`;
      const scores = mergedCriterionScores([judge.criteria, judge.criterion_scores, judge.scores]);
      if (scores.size) byJudge.set(judgeId, scores);
    }
    if (record.adjudication?.criteria != null) {
      const judgeId = record.adjudication.judge_id ?? 'adjudicator';
      const scores = byJudge.get(judgeId) ?? new Map();
      for (const [id, score] of mergedCriterionScores([record.adjudication.criteria])) {
        scores.set(id, score);
      }
      byJudge.set(judgeId, scores);
    }

    const values = new Map();
    for (const [id, score] of recordLevel) values.set(id, { judgeLevel: false, scores: [score] });
    for (const scores of byJudge.values()) {
      for (const [id, score] of scores) {
        const entry = values.get(id);
        if (!entry || !entry.judgeLevel) values.set(id, { judgeLevel: true, scores: [score] });
        else entry.scores.push(score);
      }
    }
    return values;
  };

  const ceilingFor = (subset) => {
    const accumulated = new Map();
    for (const record of subset) {
      if (record.exclusion != null) continue;
      for (const [id, { scores }] of recordValues(record)) {
        const entry = accumulated.get(id) ?? { id, sum: 0, n: 0, atMax: 0 };
        for (const score of scores) {
          entry.sum += score;
          entry.n += 1;
          if (score === maxFor(id)) entry.atMax += 1;
        }
        accumulated.set(id, entry);
      }
    }
    return [...accumulated.values()].map(({ id, sum, n, atMax }) => {
      const max = maxFor(id);
      return {
        id,
        mean: n ? sum / n : null,
        n,
        max,
        at_max: atMax,
        at_max_share: n ? atMax / n : null
      };
    });
  };

  const byCondition = new Map();
  for (const record of records ?? []) {
    if (record.exclusion != null) continue;
    const condition = String(record.condition_code);
    if (!byCondition.has(condition)) byCondition.set(condition, []);
    byCondition.get(condition).push(record);
  }

  return {
    criteria: ceilingFor(records ?? []),
    conditions: Object.fromEntries(
      [...byCondition.entries()]
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([condition, subset]) => [condition, { criteria: ceilingFor(subset) }])
    )
  };
}

function formatNumber(value, digits = 2) {
  return value == null || !Number.isFinite(value) ? 'n/a' : value.toFixed(digits);
}

function formatP(value) {
  if (value == null || !Number.isFinite(value)) return 'n/a';
  return value < 0.001 ? value.toExponential(2) : value.toFixed(4);
}

function formatHistogram(hist) {
  if (!hist?.bins?.length) return 'n/a';
  return hist.bins
    .map((bin) => `${formatNumber(bin.low)}..${formatNumber(bin.high)}: ${bin.count}`)
    .join(' | ');
}

/**
 * Full analysis of an L2 record set.
 *
 * Conditions default to the sorted condition codes (first = baseline, second =
 * treatment), never encounter order. A definition supplies `analysis.scale_max`,
 * `analysis.alpha`, `analysis.bootstrap_resamples`, `exclusions.invalid_statuses`,
 * `exclusions.min_tasks`, the randomization seed and the model/judge metadata.
 *
 * The result is marked `inconclusive` below `min_tasks` or when the CI includes
 * zero with mixed signs; a CI is not reported in the first case. The claim
 * names the task count and, when supplied, the repetitions, answerer and judge
 * count, and always says observed, not verified.
 */
export function analyzeExperiment(records, options = {}) {
  const definition = options.definition ?? null;
  const scaleMax = options.scaleMax ?? definition?.analysis?.scale_max ?? options.rubricMax ?? DEFAULT_SCALE_MAX;
  const alpha = options.alpha ?? definition?.analysis?.alpha ?? 0.05;
  const resamples = options.resamples ?? definition?.analysis?.bootstrap_resamples ?? 10000;
  const seed = options.seed ?? definition?.randomization?.seed ?? 1;
  const minTasks = options.minTasks ?? definition?.exclusions?.min_tasks ?? DEFAULT_MIN_TASKS;
  const invalidStatuses = options.invalidStatuses ?? definition?.exclusions?.invalid_statuses ?? DEFAULT_INVALID_STATUSES;

  const table = taskMeans(records, {
    scaleMax,
    invalidStatuses,
    checkSeverities: options.checkSeverities,
    minJudges: options.minJudges
  });

  const conditionCodes = [...new Set(
    table.tasks.flatMap((task) => Object.keys(task.conditions))
  )].sort();
  const baseline = options.baseline ?? conditionCodes[0] ?? 'A';
  const treatment = options.treatment ?? conditionCodes.find((code) => code !== baseline) ?? null;

  const paired = treatment == null ? [] : pairedDifferences(table, baseline, treatment);
  const differences = paired.map((pair) => pair.difference);
  const summary = summaryStats(differences);
  const sign = signTest(differences);
  const wilcoxon = wilcoxonSignedRank(differences);
  const dz = cohensDz(differences);
  const tTest = pairedTTest(differences);
  const differenceHistogram = histogram(differences, options.histogramBins);

  const belowMinimum = paired.length < minTasks;
  const minTasksReason = belowMinimum
    ? `only ${paired.length} paired task${paired.length === 1 ? '' : 's'}; at least ${minTasks} required`
    : null;
  const ci = belowMinimum
    ? { low: null, high: null, resamples, seed, algorithm: PRNG_ALGORITHM, suppressed: minTasksReason }
    : bootstrapCI(differences, { resamples, seed, alpha });
  const dzCi = belowMinimum || differences.length < 2
    ? {
        low: null,
        high: null,
        resamples,
        seed,
        algorithm: PRNG_ALGORITHM,
        suppressed: minTasksReason ?? 'fewer than 2 paired tasks'
      }
    : bootstrapDzCI(differences, { resamples, seed, alpha });

  let inconclusiveReason = minTasksReason;
  if (
    !inconclusiveReason &&
    ci.low != null && ci.high != null &&
    ci.low <= 0 && ci.high >= 0 &&
    sign.positive > 0 && sign.negative > 0
  ) {
    inconclusiveReason = 'the bootstrap CI includes zero with mixed signs';
  }
  const status = inconclusiveReason ? 'inconclusive' : 'observed';

  const droppedTasks = table.tasks
    .filter((task) => task.invalid)
    .map((task) => ({ task_id: task.task_id, reasons: task.invalid_reasons }));
  const unpairedTasks = [];
  for (const task of table.tasks) {
    if (task.invalid) continue;
    const hasBaseline = Number.isFinite(task.conditions?.[baseline]?.mean);
    const hasTreatment = treatment != null && Number.isFinite(task.conditions?.[treatment]?.mean);
    if (hasBaseline && hasTreatment) continue;
    unpairedTasks.push({
      task_id: task.task_id,
      reason: !hasBaseline && !hasTreatment
        ? 'missing both conditions'
        : !hasBaseline
          ? `missing ${baseline}`
          : treatment == null
            ? 'missing treatment condition'
            : `missing ${treatment}`
    });
  }

  const validTaskIds = new Set(table.tasks.filter((task) => !task.invalid).map((task) => task.task_id));
  const invalidRunIndexes = new Set(table.invalid_runs.map((run) => run.record_index));
  const validRecords = (records ?? []).filter(
    (record, index) => record.exclusion == null && validTaskIds.has(String(record.task_id)) && !invalidRunIndexes.has(index)
  );
  const agreement = judgeAgreement(validRecords);
  const criterionMax = options.criterionMax ??
    (typeof options.rubricMax === 'object' && options.rubricMax !== null ? options.rubricMax : 4);
  const ceiling = criterionCeiling(validRecords, criterionMax);

  const mustPassSummary = conditionCodes.map((condition) => {
    const cells = table.tasks
      .filter((task) => !task.invalid && task.conditions[condition])
      .map((task) => task.conditions[condition]);
    return {
      condition,
      tasks: cells.length,
      failed_tasks: cells.filter((cell) => cell.must_pass_failed).length,
      runs: cells.reduce((sum, cell) => sum + cell.n_runs, 0),
      runs_with_mp_failure: cells.reduce((sum, cell) => sum + cell.runs_with_mp_failure, 0),
      mp_failures: cells.reduce((sum, cell) => sum + cell.mp_failures, 0),
      cd_failures: cells.reduce((sum, cell) => sum + cell.cd_failures, 0),
      nc_failures: cells.reduce((sum, cell) => sum + cell.nc_failures, 0)
    };
  });

  const repetitions = options.repetitions ?? definition?.repetitions ?? null;
  const answerer = options.answerer ??
    definition?.models?.find((model) => model.role === 'answerer')?.id ??
    (records ?? []).map((record) => record.answerer?.model_id).find(Boolean) ??
    null;
  const judgeIds = new Set();
  for (const record of records ?? []) {
    for (const judge of record.judges ?? []) {
      if (judge.judge_id != null) judgeIds.add(judge.judge_id);
    }
  }
  const judgeCount = options.judgeCount ?? definition?.judges?.length ?? (judgeIds.size || null);

  const contextParts = [];
  if (repetitions != null) contextParts.push(`${repetitions} repetition${repetitions === 1 ? '' : 's'}`);
  if (answerer) contextParts.push(`answerer ${answerer}`);
  if (judgeCount != null) contextParts.push(`${judgeCount} judge${judgeCount === 1 ? '' : 's'}`);
  const context = contextParts.length
    ? ` (${contextParts.join(', ')}; ${baseline} vs ${treatment ?? 'n/a'})`
    : ` (${baseline} vs ${treatment ?? 'n/a'})`;
  const ciText = ci.low == null
    ? 'CI not reported'
    : `${Math.round((1 - alpha) * 100)}% CI ${formatNumber(ci.low)} to ${formatNumber(ci.high)}`;
  const claim = `Observed on ${paired.length} task${paired.length === 1 ? '' : 's'}${context}: mean paired difference ${formatNumber(summary.mean)} (${ciText}); ${sign.positive} favour ${treatment ?? 'treatment'}, ${sign.negative} favour ${baseline}, ${sign.zero} tie.${inconclusiveReason ? ` Inconclusive: ${inconclusiveReason}.` : ''} This is observed, not verified.`;

  return {
    baseline,
    treatment,
    alpha,
    seed,
    prng: PRNG_ALGORITHM,
    scale_max: scaleMax,
    min_tasks: minTasks,
    task_count: paired.length,
    status,
    inconclusive_reason: inconclusiveReason ?? null,
    repetitions,
    answerer,
    judge_count: judgeCount,
    rubric_max: scaleMax,
    tasks: table.tasks,
    paired,
    summary,
    ci,
    sign_test: sign,
    wilcoxon,
    dz,
    dz_ci: dzCi,
    t_test: tTest,
    histogram: differenceHistogram,
    judge_agreement: agreement,
    criterion_ceiling: ceiling,
    must_pass_summary: mustPassSummary,
    excluded: table.excluded_runs.length,
    excluded_runs: table.excluded_runs,
    invalid_runs: table.invalid_runs,
    dropped_tasks: droppedTasks,
    unpaired_tasks: unpairedTasks,
    claim
  };
}

/** Compact Markdown rendering of an `analyzeExperiment` result. */
export function markdown(result) {
  const lines = [];
  lines.push(`## L2 analysis (${result.status === 'inconclusive' ? 'INCONCLUSIVE' : 'observed, not verified'})`);
  lines.push('');
  lines.push(`- Status: ${result.status === 'inconclusive' ? `INCONCLUSIVE (${result.inconclusive_reason})` : 'observed'}`);
  lines.push(`- Tasks: ${result.task_count} (minimum ${result.min_tasks})`);
  lines.push(`- Scale max: ${result.scale_max}`);
  lines.push(`- Baseline / treatment: ${result.baseline} / ${result.treatment ?? 'n/a'}`);
  if (result.repetitions != null) lines.push(`- Repetitions: ${result.repetitions}`);
  if (result.answerer) lines.push(`- Answerer: ${result.answerer}`);
  if (result.judge_count != null) lines.push(`- Judges: ${result.judge_count}`);
  lines.push(`- Bootstrap: ${result.ci.algorithm}, seed ${result.ci.seed}, ${result.ci.resamples} resamples`);
  lines.push(`- Mean paired difference: ${formatNumber(result.summary.mean)} (${result.ci.low == null ? 'CI not reported' : `${Math.round((1 - result.alpha) * 100)}% CI ${formatNumber(result.ci.low)} to ${formatNumber(result.ci.high)}`})`);
  lines.push(`- Sign test: ${result.sign_test.positive} positive, ${result.sign_test.negative} negative, ${result.sign_test.zero} zero, ${result.sign_test.missing} missing; p = ${formatP(result.sign_test.p)}`);
  lines.push(`- Wilcoxon signed-rank: W+ = ${formatNumber(result.wilcoxon.statistic)}; p = ${formatP(result.wilcoxon.p)} (${result.wilcoxon.method}, n = ${result.wilcoxon.n})`);
  lines.push(`- Cohen's dz: ${formatNumber(result.dz)} (${result.dz_ci.low == null ? 'CI not reported' : `95% CI ${formatNumber(result.dz_ci.low)} to ${formatNumber(result.dz_ci.high)}`})`);
  lines.push(`- Paired t-test: t = ${formatNumber(result.t_test.t)}, df = ${result.t_test.df}, p = ${formatP(result.t_test.p)}`);
  lines.push(`- Histogram: ${formatHistogram(result.histogram)}`);
  lines.push(`- Must-pass: ${result.must_pass_summary.map((entry) => `${entry.condition} ${entry.failed_tasks}/${entry.tasks} tasks failed (${entry.runs_with_mp_failure} runs, ${entry.mp_failures} MP checks; CD ${entry.cd_failures}, NC ${entry.nc_failures})`).join('; ')}`);
  lines.push(`- Judge agreement: n = ${result.judge_agreement.n}, exact = ${result.judge_agreement.exact}, within one = ${result.judge_agreement.within_one}, MAD = ${formatNumber(result.judge_agreement.mad)} (local measure); Pearson r = ${formatNumber(result.judge_agreement.pearson)} - ${result.judge_agreement.pearson_caveat}`);
  if (result.judge_agreement.criteria.length) {
    lines.push(`- Criterion disagreement: ${result.judge_agreement.criteria.map((entry) => `${entry.id} MAD ${formatNumber(entry.mad)} (n=${entry.n})`).join(', ')}`);
  }
  lines.push(`- Excluded runs: ${result.excluded}`);
  for (const run of result.excluded_runs) {
    lines.push(`  - ${run.run_id ?? '(no run id)'} ${run.task_id}/${run.condition_code}: ${run.reason}`);
  }
  lines.push(`- Invalid runs: ${result.invalid_runs.length}`);
  for (const run of result.invalid_runs) {
    const counts = [
      run.mp_failed ? `MP ${run.mp_failed}` : null,
      run.cd_failed ? `CD ${run.cd_failed}` : null,
      run.nc_failed ? `NC ${run.nc_failed}` : null
    ].filter(Boolean);
    lines.push(`  - ${run.run_id ?? '(no run id)'} ${run.task_id}/${run.condition_code}: ${run.reasons.join('; ')}${counts.length ? ` [${counts.join(', ')}]` : ''}`);
  }
  lines.push(`- Dropped tasks: ${result.dropped_tasks.length}`);
  for (const task of result.dropped_tasks) {
    lines.push(`  - ${task.task_id}: ${task.reasons.map((reason) => `${reason.check_id ?? 'check'} ${reason.severity} ${reason.status} (${reason.condition_code})`).join('; ')}`);
  }
  if (result.unpaired_tasks.length) {
    lines.push(`- Unpaired tasks: ${result.unpaired_tasks.map((task) => `${task.task_id} (${task.reason})`).join('; ')}`);
  }

  lines.push('');
  lines.push('### Capped task scores');
  lines.push('');
  lines.push('| Task | Condition | Raw | Final | Cap | MP/run | Must-pass |');
  lines.push('|---|---|---:|---:|---:|---|---|');
  for (const task of result.tasks) {
    if (task.invalid) continue;
    for (const condition of Object.keys(task.conditions).sort()) {
      const cell = task.conditions[condition];
      lines.push(`| ${task.task_id} | ${condition} | ${formatNumber(cell.raw_mean)} | ${formatNumber(cell.final_mean)} | ${formatNumber(cell.cap_mean)} | ${cell.runs.map((run) => run.mp_failed).join(',')} | ${cell.must_pass_failed ? 'yes' : 'no'} |`);
    }
  }

  lines.push('');
  lines.push('### Paired task differences');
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
