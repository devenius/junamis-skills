# Post-experiment review

## Classify the result

- **Validated** — the steady state stayed within the threshold for the stated reason, and the evidence supports the mechanism.
- **Invalidated** — the steady state left the threshold, or the mechanism did not hold. This is a successful experiment: it found a weakness.
- **Inconclusive** — the fault did not apply, the signal was unreadable, the baseline was too noisy, or a confounder dominated. Say so; do not convert it into a pass.

A system that degraded safely may still validate the hypothesis ("stays within threshold"). A system that stayed up for the wrong reason (e.g. the fault never hit the target) is inconclusive, not validated.

## Evidence to keep

- Experiment manifest and version of the tooling.
- Timestamps: start, fault injected, observed, fault removed, recovered.
- Steady-state graphs or query results for experiment and control.
- Abort-threshold values and whether any fired.
- Error samples, logs and traces from the window.
- Data checks: duplicates, losses, lag, backlog.
- A note of concurrent changes: deploys, config, traffic, incidents.
- Who was present and what they decided.

Without evidence, the only honest verdict is inconclusive.

## Analysis questions

1. Did the fault actually reach the target? How do you know from the target's side?
2. Did the steady state move? By how much, compared with the control and the baseline noise?
3. Which mechanism held or failed: timeout, retry, breaker, fallback, queue, bulkhead, replication?
4. Was the user impact proportional to the fault, or amplified?
5. What happened during recovery: backlog, retries, flapping, duplicates?
6. Did anything unexpected happen that the hypothesis did not cover?
7. What would have happened at 10× the traffic or 10× the duration? Mark that as extrapolation, not measurement.
8. What did this not test?

## Actions

File each finding with:

- a concrete change (code, timeout, alert, runbook, capacity, test),
- an owner,
- a date,
- a way to verify it closed, ideally a repeat of the experiment.

Action types:

- **Fix** the failure path (add a bound, a fallback, a budget, a bulkhead).
- **Detect** it (alert, dashboard, SLO).
- **Document** it (runbook, known limitation, accepted risk with an owner).
- **Automate** the experiment once it is understood and safe.
- **Widen** the experiment if the result was inconclusive.

An action without an owner is a wish. Record accepted risk explicitly with who accepted it.

## Report template

```
Experiment:
Question and decision:
Environment and blast radius:
Hypothesis:
Fault and tool version:
Duration and window:
Result:              validated / invalidated / inconclusive
Steady state:        baseline -> observed (experiment vs control)
Abort conditions:    defined / fired
Recovery:            time to steady state, backlog, retries, duplicates
Mechanism that held or failed:
Surprises:
Not tested:
Actions:             change / owner / date
Repeat planned:
```

## Share it

- Keep the report where the team will find it, linked from the service's reliability documentation.
- Present the surprise, not only the conclusion.
- Update the runbook and alerts while the evidence is fresh.
- Feed related findings to a postmortem if the experiment resembles a past incident.
- Do not oversell a single experiment: one window, one configuration, one traffic level.

## Anti-patterns

- Declaring success because nothing visibly broke.
- Blaming the tool when the fault never applied.
- Hiding an invalidated hypothesis.
- Rerunning immediately without changing anything, hoping for a different result.
- Leaving injected faults, proxies or temporary flags behind.
- Producing a report nobody uses.
