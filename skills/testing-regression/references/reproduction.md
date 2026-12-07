# Reproducing and minimizing a defect

## When to load this reference

Load at the start of a regression task: a bug report, incident, failing deployment or intermittent production error. Use it to gather the evidence, establish a red observation and reduce the case before choosing a test level or a fix.

## Evidence checklist

| Evidence | Ask for | Why |
|---|---|---|
| Symptom | What the user saw, not what the reporter thinks broke | Separates the observable failure from the suspected cause |
| Exact input | Payload, file, query, headers, form values, locale | Reproduces the data condition |
| State | Role, tenant, account, feature flags, cart, session | Many defects depend on hidden state |
| Time | Timestamp, timezone, release, deploy id | Narrows the revision and environment |
| Request id / trace | Correlation id, trace id, log lines | Connects the report to server behavior |
| Frequency | Always, intermittent, one tenant, one device | Distinguishes deterministic logic from timing or data drift |
| Last known good | Version, date or release tag | Gives a bisect starting point |
| Environment | Browser, OS, runtime, dependency versions, region | Explains local-only or CI-only behavior |

Ask for the smallest safe artifact, not a production database dump. If the report lacks the input or version, say what is missing and what can still be tested.

## Reproduce before theorizing

1. **Work on the failing revision.** Check out the first known bad revision or the deployed tag. Reproducing on `main` after unrelated changes can hide or move the defect.
2. **Start from the reported path.** Use the same role, tenant, locale and data shape. Do not simplify before you have seen the failure once.
3. **Capture the observable failure.** Error message, status code, wrong value, missing row, broken layout or slow response. Save it verbatim.
4. **Reduce the environment.** Move from production to an isolated staging or local environment with synthetic data as soon as the failure is understood.
5. **Confirm determinism.** Run the reproduction several times. If it is intermittent, record the frequency and the conditions; a race is a different regression design.

If the failure cannot be reproduced after a reasonable attempt, report `blocked` with the evidence gathered. Do not write a test for a guessed cause and call it a regression.

## Writing the failing test

- Place the test near the code that owns the defect, at the lowest level that can observe it.
- Name the scenario, not the implementation: `rejects export when the name contains an apostrophe`, not `fixed escape bug`.
- Assert the contract the user or consumer relies on: status, error shape, persisted state, emitted event, visible text.
- Use the real boundary where the defect lives. If the bug is in SQL, serialization or middleware, a mock of that boundary may reproduce only the mock.
- Run the focused test on the unfixed revision. The failure message should be understandable without reading the test internals.
- Keep the reproduction deterministic: fixed clock, locale, IDs and seed. A regression that fails only on Tuesdays is not retained evidence.

## Minimization

Minimization is not cosmetic. The smallest failing case usually identifies the boundary that was missed.

| Remove | Keep | Watch for |
|---|---|---|
| Unrelated setup, providers, routes and fields | The condition that triggers the defect | Removing the trigger makes the test pass |
| Extra records and large payloads | The minimum data shape | A smaller payload hides the parsing boundary |
| Extra steps and navigation | The operation that produces the failure | A shorter path exercises a different branch |
| Real external services | A deterministic stub at the same boundary | The stub changes the failure mechanism |
| Time-dependent waits | A controlled clock or awaited condition | The test becomes flaky |

Minimize one dimension at a time and re-run after each removal. Stop when the next removal makes the test pass. Record the minimized input in the incident or pull request.

## Red/green evidence

A credible regression report contains:

1. **Red:** the command, revision and observed failure on the unfixed code.
2. **Green:** the same command and revision after the fix, with a pass.
3. **Sensitivity:** a deliberate re-break of the fix that makes the test red again, then restored.
4. **Minimized case:** the smallest input and state that still reproduces.
5. **Gate:** the suites that ran, and those that did not, with a reason.

A screenshot of a green run is not red/green evidence. Keep the command and the failure output.

## Intermittent failures

- Record the first failure before any retry. Retries hide the seed, timing and state that matter.
- Run the reproduction in a loop or with the runner's repeat option, and capture the first failing run.
- Check order dependence: run the test alone, then in the file, then in the full suite.
- Check shared state: database rows, global caches, module singletons, ports and temp directories.
- Check time: timezone, daylight saving, midnight, leap day, clock skew.
- Check concurrency: uncontrolled async, missing awaits, transaction isolation and retry storms.
- If the failure is a race, reduce it with a deterministic scheduler or a real integration environment. Do not add a sleep.

## Safe reproduction

| Risk | Safe approach |
|---|---|
| Production data | Synthetic tenant and generated records; never copy customer data |
| Destructive operation | Isolated environment or a reversible sandbox |
| Authorization bypass | Test accounts with explicit permission to probe; no real customer accounts |
| Payment or third-party side effect | Sandbox credentials and idempotency keys |
| Secrets in logs | Redact tokens, cookies and personal data before attaching evidence |
| Shared staging | Do not truncate, replay or load-test a shared environment |

If a safe environment is unavailable, stop and report the blocker. Reproducing a destructive or privacy-sensitive defect against production is not acceptable evidence.

## Bisecting a regression

1. Establish a known good and known bad revision that both build and run the same test.
2. Use the repository's bisect support or a manual midpoint. Keep the test and its data fixed.
3. At each midpoint, record pass/fail and the first failing revision.
4. Inspect the diff between the first bad revision and its parent. Look for the changed assumption, not only the changed line.
5. Add the regression at the lowest level that captures the introduced defect, then check whether the same class exists elsewhere in the diff.

If the repository cannot build historical revisions, bisect at the package or deployment level and state the reduced confidence.

## Report template

> Defect: export returns 500 when a customer name contains an apostrophe.
> Reproduced: revision `abc123`, `POST /exports` with synthetic customer `O'Brien`, 500 + stack trace.
> Minimized: one customer, one apostrophe, default locale.
> Test: integration test `exports a name with an apostrophe`, fails on `abc123`, passes on `def456`.
> Adjacent: same escaping helper used by invoice and label exports; added parameterized cases.
> Gate: export integration suite + full API suite; visual suite not affected.
> Limit: did not reproduce the original production tenant's encoding; synthetic ASCII apostrophe only.

## Sources

- ISTQB, *Regression Testing* glossary entry (vocabulary only; checked 2026-12-07): https://istqb-glossary.page/regression-testing
- Martin Fowler, *Eradicating Non-Determinism in Tests* (2011-04-14; isolation, async, time and resource leaks; checked 2026-12-07): https://martinfowler.com/articles/nonDeterminism.html
- Martin Fowler, *Reproducible Build* (2010-11-30; reproducing a reported bug and adding the missing test; checked 2026-12-07): https://martinfowler.com/bliki/ReproducibleBuild.html
- Vitest, *Command Line Interface* (v5.1.2; file and line filtering; checked 2026-12-07): https://vitest.dev/guide/cli.html
- Jest, *CLI Options* (30.5; focused runs and `--runTestsByPath`; checked 2026-12-07): https://jestjs.io/docs/cli
