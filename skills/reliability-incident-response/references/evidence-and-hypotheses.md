# Evidence and hypotheses

Use this reference after stabilization has begun. Its purpose is to keep diagnosis honest: read-only evidence, quoted with source and time, and a small ranked set of causes that can actually be distinguished.

## 1. Evidence rules

- **Read-only.** Do not restart, clear caches, replay messages or edit configuration to make collection easier. If a mitigation requires it, capture the relevant state first and record what was lost.
- **Quote, don't summarise.** "Connection pool exhausted" is a conclusion; `pool exhausted: 200/200 active, wait_ms=30000` at `14:07:12Z` is evidence.
- **Timestamp everything.** Use one timezone, state it once, and convert deploy times to it.
- **Name the source.** Log stream, query, dashboard panel, trace ID, deploy record, provider status page.
- **Separate observation from interpretation.** Keep "what the data shows" apart from "what I think it means".
- **Record absence too.** "No errors in the API logs between 14:00 and 14:10" is evidence and narrows the search.

## 2. Sources and what each answers

| Source | Answers | Watch for |
|---|---|---|
| Application logs | Which code path failed, with what error | Sampling, log level changes, retention gaps |
| Metrics and dashboards | When it started, how broad, saturation | Aggregation window hiding short spikes |
| Traces | Where in the request path time or errors appear | Incomplete sampling, missing spans |
| Deploy and config records | What changed, exactly when | Clock skew, delayed pipeline stages |
| Version control history | What code changed | Uncommitted or hot-patched changes |
| Queue and database metrics | Backlog, lag, locks, connections | Consumer restarts resetting counters |
| Provider status | Whether a dependency is failing | Delayed or incomplete provider reporting |
| Support reports | What users actually experience | Anecdote, not prevalence |

## 3. Timeline construction

Build a table with one row per event:

| Time (UTC) | Event | Source | Confidence |
|---|---|---|---|
| 13:58 | Deploy 2.4.1 completed | Deploy record | Confirmed |
| 14:02 | First 5xx in checkout logs | Log query | Confirmed |
| 14:05 | Alert fired | Alert history | Confirmed |
| 14:06 | Provider latency rose | Status page | Reported |

Rules:

- Put the change before the symptom only if the timestamps actually show it.
- Distinguish `confirmed` from `reported` and `inferred`.
- Include detection time separately from start time; the gap is a finding.
- If clocks disagree between systems, say so and use the most authoritative source.

## 4. Hypothesis format

At most three. For each:

```
H1: The 2.4.1 connection-pool change reduced the pool from 50 to 10.
Predicts: pool exhaustion on checkout, starting at deploy, recovering on revert.
For: deploy at 13:58; pool metric 10/10 from 14:01; both errors are acquire timeouts.
Against: other services on the same library are healthy; pool size unchanged in their config.
Discriminator: check the checkout pod's effective config, not the repository default.
```

A hypothesis without a discriminator is a guess. Write the observation that would separate it from the next hypothesis before you go looking.

## 5. Ranking

Rank by:

1. How much of the observed evidence it explains.
2. How few additional assumptions it needs.
3. Whether it predicts something not yet observed that you can check cheaply.

Do not rank by who suggested it, by recency, or by how interesting it is. A boring configuration error beats an exotic race condition when the evidence supports it.

## 6. Confirmation bar

A cause is confirmed when:

- an observation matches its prediction and not the alternatives';
- the mechanism is plausible for the installed version and configuration;
- the evidence predates the mitigation, or the mitigation is shown to reverse the symptom;
- a second person can follow the reasoning from the record.

If these do not hold, write "leading hypothesis, unconfirmed" and name the missing data. "We think" is acceptable; "the root cause is" is not, without the bar.

## 7. Common biases

| Bias | Looks like | Counter |
|---|---|---|
| Recency | Blaming the last deploy because it is recent | Check whether the symptom predates it |
| Confirmation | Collecting only supporting logs | Actively look for the evidence against |
| Anchoring | Keeping the first theory after it fails | Record the failed prediction and re-rank |
| Availability | Blaming the outage you remember | Compare against the current architecture |
| Single cause | Forcing one explanation for several symptoms | Check whether there are two independent failures |
| Authority | Accepting the senior person's guess | Ask for the discriminating observation |
| Outcome | "It recovered, so that was it" | Recovery can be coincidental; state the mechanism |

## 8. When evidence is unavailable

State:

- what you wanted to see and why;
- why it is unavailable (retention, access, sampling, destroyed);
- what you can still conclude;
- what would raise confidence, and who can provide it.

An incident record that says "cause unconfirmed; missing pool metrics before 14:00; retention is 15 minutes" is more useful than a fabricated root cause.
