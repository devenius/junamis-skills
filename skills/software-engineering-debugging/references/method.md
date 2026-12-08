# Debugging method

Use this reference when the main workflow is not enough: the bug will not reproduce, the evidence is ambiguous, or several plausible causes compete.

## 1. Write the problem statement

One block, before tools:

```text
Expected:  what should happen, and where it was observed
Actual:    what happens instead, including the exact error
Scope:     who/what is affected, how often, since when
Evidence:  logs, trace IDs, input, screenshot, version
Access:    where it reproduces and what you may touch there
```

A report without expected behavior or a reproduction path is a lead, not a bug. Ask for the missing item; do not fill it with a guess.

## 2. The reproduction matrix

When the failure is intermittent or environment-specific, vary one factor per row and record the result. Do not conclude "cannot reproduce" until the matrix has meaningful coverage.

| Factor | Values to try |
|---|---|
| Input | the failing input, a nearby valid input, empty, maximum, malformed |
| Data | the failing record, a fresh database, an anonymized copy |
| Version | failing commit, previous release, `main` |
| Environment | local, container, CI, staging, production replica |
| Runtime | the declared version, the version actually deployed |
| Timing | cold cache, warm cache, with load, with injected delay |
| Concurrency | one request, N requests, parallel workers |
| Configuration | feature flags on/off, defaults versus deployed values |
| Identity | tenant, role, locale, timezone |

A factor that flips the result is a boundary. Record it and go there next.

## 3. Minimize

- Remove input fields, records, steps, configuration keys and code paths one at a time; after each removal, re-run and keep the failure.
- Prefer automated reduction (delta debugging or a project test-case reducer) when the input is large.
- Stop when removing anything makes the failure disappear. That is your minimal case.
- Keep the minimal case and its exact command in the log; it is the regression test seed.

## 4. Hypothesis and discriminator

Write each hypothesis in a form that can lose:

```text
Hypothesis: the cache returns a stale value after a write because it is not invalidated on update.
Predicts:   a read immediately after an update returns the old value; a read after the TTL returns the new one.
Rules out:  if the old value survives the TTL, the cause is not TTL expiry but a missing invalidation.
Test:       update key K, read K (expect old), wait past TTL, read K (expect new).
```

Rules:

- One hypothesis at a time; one variable changed per experiment.
- The test should distinguish hypotheses, not merely confirm the favorite one.
- A failed prediction is a result. Write it down and discard the hypothesis.
- Prefer the boring explanation: off-by-one, null, wrong branch, stale build, wrong environment, typo in a config key.
- Correlation is a lead, not a cause. Ask what common cause would produce both observations.

## 5. Evidence quality

Rank evidence from strongest to weakest:

1. A deterministic reproduction with the minimal input.
2. A debugger or instrumented observation at the failing line, with values.
3. A trace or log with a request ID that ties cause to effect.
4. A metric correlation with a known change.
5. A code-reading argument.
6. A hunch.

Do not promote a lower rank to a higher one because the story is plausible.

## 6. Root cause

Ask "why" until you reach a fault that can be fixed:

```text
Request failed with 500.
Why? A nil pointer in the handler.
Why nil? The tenant lookup returned nothing.
Why nothing? The tenant was cached as a miss after a deletion.
Why a miss cached? Negative caching has no invalidation on create.
Root cause: negative cache entries are not invalidated on create.
Trigger: a tenant created after a deleted tenant with the same key.
```

Separate:

- **Trigger** (the event or input that exposed it).
- **Latent fault** (the missing check, wrong assumption, unsafe default).
- **Contributing factors** (weak test, unclear API, observability gap).

Fix the latent fault. Report the trigger and the contributing factors.

## 7. Fix and regression

1. Change the smallest thing that addresses the cause.
2. Re-run the minimal case and the original reproduction.
3. Write a regression test that would have failed before the fix.
4. Verify the test fails on the pre-fix revision: `git stash` the fix, or check out the parent commit, run it, then restore. Record both outputs.
5. Run the related suite and compare with the baseline.
6. Remove diagnostics: breakpoints, verbose logs, flags, temporary files, attached debuggers.

## 8. Handoff

For a resolved incident, give the postmortem author:

- timeline (first symptom, detection, mitigation, fix, resolution, in the observed timezone);
- impact (users, data, duration, SLO);
- reproduction and evidence artifacts;
- root cause, trigger and contributing factors;
- what made it hard to find;
- the fix, the regression test, and the follow-up actions with owners.

Keep it blameless: describe what the system allowed, not who typed it.
