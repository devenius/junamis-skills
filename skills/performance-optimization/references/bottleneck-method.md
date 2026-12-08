# Bottleneck method

Load when you need to decide *what* to optimize before touching code.

## 1. From symptom to cost

A symptom ("slow checkout") is not a bottleneck. Convert it into an attributed cost:

1. Reproduce with a representative workload.
2. Capture a profile, trace or timing breakdown.
3. Attribute cost to stages: client/network, server CPU, memory/GC, disk, database, queue, third party.
4. Name the dominant stage and its share of total time.

If you cannot state a share, you do not yet have a bottleneck; you have a suspicion.

## 2. Choose the measurement that matches the question

| Question | Measurement |
|---|---|
| Where does CPU go? | Sampling CPU profile, flame graph |
| Where does wall time go when not on CPU? | Off-CPU / blocking analysis, traces |
| Why does memory grow? | Heap snapshot, allocation profile |
| Which stage dominates a request? | Distributed trace or span timings |
| Is the database or the app the limit? | Query time and pool wait alongside app CPU |
| Is throughput or latency the problem? | Arrival-rate load test with percentiles |
| Does the change help end to end? | Same benchmark / load test before and after |

Use `performance-profiling` for the profiling tools; this file is about turning their output into a ranked decision.

## 3. Rank by share, not by interest

Amdahl's law gives the ceiling:

```
speedup = 1 / ((1 - p) + p / s)
```

where `p` is the fraction of total time affected and `s` is the improvement factor on that fraction. A 10x improvement on 10% of the time yields about 1.1x overall. Rank candidates by `p × expected improvement`, then by risk and effort.

Also ask:

- Is the cost per request or per operation? A hot path called once per request matters more than a slow admin job.
- Is it on the critical path or parallel work? Optimizing a parallel branch may not shorten the request.
- Does it scale with input? A cost that grows quadratically will dominate later even if it is small now.
- Is it a fixed startup cost? Optimize it only if the process is short-lived.

## 4. Hypothesis before change

Write:

```
Cause: <stage/function> accounts for <share> of <metric> at <workload>.
Change: <one change>.
Predicted effect: <metric> should move from <baseline> to roughly <estimate> because <reason>.
Falsified if: <observation that would make me revert>.
```

The prediction can be a range. The point is that the outcome is decidable in advance.

## 5. Controlled change

- One variable at a time; keep a control run.
- Same commit lineage, build mode, data, environment and warmup.
- Re-run the baseline if the machine or environment changed.
- If a change requires a refactor, land the refactor separately and re-baseline.

## 6. Attribution

If the result moved:

- confirm the change is the only difference;
- check that the improvement appears in the same metric you set out to improve;
- check guardrails (errors, memory, p99, cost);
- check that the effect exceeds the noise floor.

If the result did not move:

- Was the cause actually dominant? Re-profile.
- Was the predicted mechanism wrong? Read the code path again.
- Is the benchmark insensitive? Increase workload or measure a closer proxy.
- Is the effect hidden by another cost? Remove the other cost or measure a narrower scope.

## 7. When to stop

Stop optimizing when:

- the metric meets its target with guardrails intact;
- the remaining cost is spread thin and no candidate clears the noise floor;
- the next gain costs more risk or complexity than the SLO justifies;
- you are optimizing a benchmark rather than a user path.

Record residual cost and remaining headroom rather than chasing an arbitrary "as fast as possible".
