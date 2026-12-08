# Flake and test isolation

A flaky test passes and fails without a code change. Treat it as a defect in the test or the system, not noise to retry away.

## Classify before fixing

| Signature | Likely cause | First probe |
|---|---|---|
| Fails only in CI | Browser/viewport/data/Node differ | Reproduce headed with the CI browser |
| Fails only in the full suite | Leaked state or ordering | Run alone with `.only()` |
| Fails only under parallelization | Shared backend or data collision | Unique data per spec; check server state |
| Fails on the first run, passes on retry | Timing race | Read the video; find the un-awaited step |
| Intermittent element not found | Animation, re-render, detached subject | Split chains; assert stable state |
| Intermittent 401/500 | Auth or backend race | Alias and assert the request |

## Isolation

Cypress with `testIsolation: true` (default for E2E) resets the browser context before each test: it visits `about:blank` and clears cookies, `localStorage` and `sessionStorage` for all domains. It does **not** clear IndexedDB or other storage, and it does not reset your backend.

Component testing always resets (unmount + web storage clear) and cannot be configured otherwise.

Leaks that remain:

- server-side data created by a previous test;
- IndexedDB and browser caches;
- module-level state in the app or support file;
- intercepts assumed to carry over (they do not).

Fix by giving each test its own data (unique IDs, seeded via `cy.request`), clearing what isolation does not, and removing hidden shared state. Disabling isolation trades correctness for speed; only do it if every test still passes with `.only()`.

## Retries

```
retries: { runMode: 2, openMode: 0 }
```

Retries are for *evidence gathering*, not for a green build. Record:

- how often a spec retried and passed (flake rate);
- the first failure's error and artifact, not the retried pass;
- an owner and an expiry for any quarantined spec.

A suite that is green only after retries is not green.

## Quarantine policy

- Requires an owner, a reason, a link to a failing run and an expiry date.
- Keep the spec runnable (skip with a reason) rather than deleting the evidence.
- Track the worst offenders by flake rate; fix or delete on expiry.
- Never silently skip; report the quarantine list in the run summary.

## Prove the fix

- Run the spec repeatedly (for example ten times) at the CI worker count.
- Confirm it passes alone and in the full suite.
- If you cannot reproduce, say so and keep the artifact rather than declaring it fixed.
