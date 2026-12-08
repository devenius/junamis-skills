# Interpreting profiles

Load when you have profile output and need to decide what it does and does not prove.

## 1. What a profile is

A profile is a **sample of a workload on a machine**, produced by a tool with a **method** and **blind spots**. It supports statements of the form:

> Under workload W on machine M, with tool T at rate R, approximately S% of captured samples were in stack F.

It does not by itself support:

- "F is the cause of the user-visible latency."
- "Optimizing F will improve the product by S%."
- "This holds for other inputs, tenants or hardware."

Those require an independent experiment.

## 2. The three-layer claim

Keep three claims separate:

| Layer | Example | Evidence |
|---|---|---|
| Observation | 42% of samples are under `serializeOrder` | Profile, sample count |
| Explanation | Serialization is expensive because it copies the payload twice | Code reading, counters, targeted test |
| Prediction | Removing one copy will cut p95 by about X ms | Controlled change and re-measure |

A profile alone gives the first. Do not report the third as if it were the first.

## 3. Sample counts and confidence

- Report total samples and the share, not only a percentage.
- A frame with 3 samples out of 100 is not a strong finding.
- Re-run and see whether the ranking is stable.
- Sampling error shrinks with more samples, but bias (blind spots, wrong workload) does not.
- Distinguish "not visible" from "not present": short or inlined functions may be missing.

## 4. Common overclaims

| Overclaim | Why it is wrong | Better statement |
|---|---|---|
| "This function is the bottleneck" | Wide frame may be an ancestor or a sampling artifact | "This leaf accounts for X% of samples; a targeted test will confirm the effect" |
| "The fix will give X% speedup" | Amdahl, overhead and other costs intervene | "Hypothesis: removing this cost should reduce the metric by up to X%; verify" |
| "Memory is leaking" | Snapshot may show cache or garbage | "Retained set grows with N via this retainer path; leak is the leading hypothesis" |
| "CPU is not the problem" | On-CPU profile was the only tool used | "CPU is low in this window; the time is in waits, per the trace/off-CPU data" |
| "It is faster after the change" | Different workload or build | "Same workload, same build mode, n runs: median moved from A to B, spread C" |
| "p99 is fine" | Too few samples in the tail | "p99 is supported by N samples; p99.9 is not" |

## 5. Correlate with an independent signal

Before calling a cause, look for a second source that points the same way:

- a counter or metric (allocations, syscall time, lock wait, GC pause);
- a trace span that matches the profile's hot path;
- a targeted microbenchmark of the suspect function;
- a controlled change that produces the predicted effect;
- a known code path that explains the mechanism.

If two independent signals disagree, investigate the disagreement rather than choosing the one you like.

## 6. Comparing profiles

- Same workload, same build, same machine, same sampling rate.
- Use differential flame graphs or a diff of top frames.
- Expect noise; a small shift in a thin frame is not a result.
- Check that the total sample count is comparable; a shorter run has fewer samples.

## 7. Memory-specific interpretation

- Retained size, not shallow size, tells you what would be freed.
- A growing retained set across `N` and `2N` operations is stronger than one large snapshot.
- Distinguish live objects from garbage awaiting collection.
- Check native/external memory when RSS disagrees with the managed heap.
- A cache that grows with tenants is a design issue, not necessarily a leak.

## 8. Reporting template

```
Question: ...
Workload: ... (rate, input, duration)
Tool and version: ..., method: sampling | instrumentation, rate/scope ...
Samples captured: ...; overhead: ...
Top findings: frame/path, share, samples, self vs total ...
Mechanism: ... (code path, counter, trace)
Independent validation: ... (what was run, what it showed)
Confidence: high | medium | low, because ...
Does not show: other workloads, other machines, native memory, ...
Next step: ... (experiment or optimization to try)
```

## 9. When to stop

Stop profiling when:

- the top cost is stable and validated;
- the remaining candidates are within noise;
- the question can only be answered by a controlled change, not more profiles;
- the profile's blind spots are the limit (then choose a different method).

More profiles of the same workload stop adding information. Change the method or the experiment instead.
