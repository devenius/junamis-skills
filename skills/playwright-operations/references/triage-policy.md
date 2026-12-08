# Triage and policy

## Reading a trace

1. **Timeline.** Find the last successful action and the first failure.
2. **DOM at the failure.** Was the element present, visible, covered, disabled, inert?
3. **Network.** Did the request the UI needed succeed, fail, hang, or never fire?
4. **Console and page errors.** A React error or unhandled rejection often explains the state.
5. **Source and call log.** Which helper or fixture was involved?
6. **Retry history.** Did it pass on retry, and what differed?

Decide: was the test waiting for the wrong thing, or was the application wrong? Those lead to different owners.

## Classification record

For each flake, record:

```yaml
test: checkout.spec.ts > pays with saved card
category: product-race        # or test-race, shared-state, ...
confidence: medium
evidence: trace.zip (run 4821), network 500 on /api/pay then retry
first_seen: 2026-12-01
owner: payments-team
decision: fix | quarantine
expiry: 2027-01-15
```

The category determines the fix; the owner and expiry prevent rot.

## Retry policy

| Context | Suggested default | Reason |
|---|---|---|
| Local | 0 | See the failure immediately |
| PR CI | 0–1 with trace on first retry | Balance feedback and evidence |
| Scheduled/full | 1–2 | Cope with environment noise, still log flakes |
| Destructive/payment | 0 unless idempotent | Avoid duplicate side effects |

A retry is acceptable only when the first failure is retained and triaged. Do not use retries to make a red suite green.

## Timeout policy

Set a global test timeout that reflects the slowest legitimate test, per-test overrides for known slow paths, and assertion timeouts below the test timeout. If timeouts are being raised repeatedly, the suite is hiding a wait or an environment problem.

## Annotations and quarantine

| Tool | Meaning | Policy |
|---|---|---|
| `test.skip` | Not applicable here | Must state why |
| `test.fixme` | Known broken | Needs an issue and owner |
| `test.slow` | Triple the timeout | Justify |
| `test.fail` | Expected failure | Remove when fixed |
| `test.only` | Focus | Blocked in CI by `forbidOnly` |
| tags (`@smoke`, `@flaky`) | Selection | Document the taxonomy |

A quarantine needs an owner, an issue, an expiry and a trace. Review quarantined tests on a schedule; delete or fix them, do not let them accumulate.

## Detecting flakes

- `--repeat-each=N` on new or changed tests (burn-in).
- `--shuffle` (newer versions) to expose order dependence.
- Historical pass rates from CI results.
- Separate "new flake" from "long-standing quarantine".
- A single green rerun is not evidence; require repeated runs.

## Reporting a flake

Include the test id, category, confidence, trace, first failure, environment and versions, retry history, owner and decision. State what remains unknown.
