# Benchmarking and regression gates

Load when you are designing a benchmark, deciding whether a difference is real, or adding a CI gate.

## 1. Benchmark types

| Type | Answers | Caveat |
|---|---|---|
| Micro-benchmark | Cost of one function or operation | May not reflect the product path |
| Macro / component | Cost of a realistic unit of work | Setup can dominate |
| End-to-end | User-visible latency or throughput | Noisy; expensive; best for confirmation |
| Load test | Behaviour under concurrent traffic | Needs an approved target and workload model |

Use the narrowest benchmark that can answer the question, then confirm the win end to end before claiming a product improvement.

## 2. Harness hygiene

- Benchmark a production build with optimizations on.
- Warm up: JIT, caches, connection pools, file system.
- Keep the measured work observable: consume the result, assert on it, or use a framework that prevents dead-code elimination.
- Avoid measuring setup in the timed region; hoist it out.
- Use realistic inputs, including a large and a pathological case.
- Exclude the clock's overhead where it matters; time batches, not single nanosecond calls.

## 3. Noise and statistics

Sources: CPU frequency scaling, thermal throttling, other processes, shared CI runners, garbage collection, network, page cache, ASLR and code layout.

Controls:

- pin to a CPU or isolate the runner when possible;
- fix frequency/turbo policy if allowed, or at least record it;
- close background work;
- interleave baseline and candidate runs rather than running all of one then all of the other;
- run enough samples, report median and spread (MAD, IQR or standard deviation);
- use a statistical test (Welch's t-test, Mann-Whitney U) when the difference is small, and report effect size;
- treat a difference smaller than run-to-run noise as inconclusive.

Never select the fastest run. Report the distribution.

## 4. Comparing runs

A valid comparison has:

- the same commit except the intended change;
- the same build mode, flags and dependencies;
- the same data and workload;
- the same machine, region and concurrency;
- the same warmup and run count;
- the raw results retained.

If any of these differ, the comparison is confounded. Re-run instead of explaining the difference away.

## 5. Regression gate design

A gate is a test that fails when performance regresses. It must be actionable.

1. **Choose a stable metric** with a real budget, not a vanity number.
2. **Measure the noise floor** over many runs on the target runner.
3. **Set a threshold above noise** with margin for legitimate variation, tied to the budget where one exists.
4. **Use a relative threshold** (for example a percentage over baseline) when hardware varies, and an absolute budget when the user-facing limit is absolute.
5. **Store the baseline** with the code or a versioned artifact, and update it deliberately.
6. **Fail with evidence:** the metric, baseline, candidate, difference, run count and raw artifact link.
7. **Quarantine, do not delete,** a flaky gate. Track its flake rate and fix the environment or widen the threshold with a reason.

A gate that is red for unrelated reasons will be ignored or disabled. Fewer trustworthy gates beat many noisy ones.

## 6. Where to run

- Micro-benchmarks: dedicated runner or nightly job; fast enough to iterate.
- Load tests: approved environment, not CI by default.
- Browser metrics: Lighthouse CI or equivalent with a fixed browser/device profile; treat field data as authoritative for users.

Record runner class and tool versions; a gate result from a different machine is not comparable.

## 7. Benchmark record

```
Question: ...
Commit(s): baseline ... candidate ...
Build: command, mode, flags ...
Workload: input sizes, data, concurrency, warmup ...
Environment: machine, CPU, memory, OS, runtime version ...
Runs: n, median, spread, percentiles ...
Result: metric baseline -> candidate, delta, effect size, verdict (win / no change / loss / inconclusive)
Guardrails: error rate, memory, p99, cost ...
Artifact: path or link to raw output
Decision: keep / revert / follow-up ...
```

A benchmark without this record is an anecdote. A gate without a record is a coin flip.
