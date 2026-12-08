# State and isolation

## When to load this reference

Load when designing setup for a journey, adding role or tenant coverage, making a suite parallel-safe, or fixing tests that depend on another test's leftovers. Journey selection is in [journeys](journeys.md); failure diagnosis is in [failure modes](failure-modes.md).

## 1. Discover the topology

| Question | Why it changes the design |
|---|---|
| Local, preview, staging or ephemeral? | Determines whether cleanup is required and who else shares the data |
| Which services are real? | A stub or sandbox changes what the journey proves |
| How is the app started? | Server startup and `baseURL` belong to the harness, not the journey |
| Which database and cache? | Isolation strategy and reset cost |
| Which flags and tenants are seeded? | Hidden preconditions that the test must set explicitly |
| How do users sign in? | Programmatic login, storage state or UI login |
| What is the cleanup contract? | Per-run delete, TTL or disposable environment |

A shared staging environment with real customer data is not a valid E2E target. Stop and ask for a sandbox or disposable environment.

## 2. Setup seams

Prefer the narrowest seam that creates the exact state.

| Seam | Use when | Risk |
|---|---|---|
| Test-only API or factory endpoint | The product has one and it is safe outside production | Endpoint must not be reachable publicly |
| Seed script or CLI | The state is stable reference data | Drift from real creation rules |
| Database fixture | The state is hard to create through an API | Bypasses validation; may create impossible states |
| Admin tool | The product supports it and the flow is realistic | Slow and couples the test to admin UI |
| UI setup | Only when setup itself is the journey | Failure is misattributed and runtime grows |
| Shared fixture | Small, non-personal, versioned reference data | Must never be mutated by a test |

Create the user, tenant and business records the journey needs. Do not rely on a demo account whose password or role can change without notice.

## 3. Unique data per run

Give every run and worker a unique namespace:

- email: `buyer+<run>-<worker>@example.test` (a reserved test domain);
- tenant slug: `tenant-<run>-<worker>`;
- business keys: order number, invoice reference or idempotency key derived from the run id;
- file names: prefix with the run id and clean up the object store.

Rules:

- Never assert on an auto-increment ID; read the created entity's identifier from the setup response.
- Never reuse a fixed email or tenant across parallel workers.
- Never delete all rows or truncate a shared table; delete only what the run created.
- Seed reference data once, read-only, with a version.

## 4. Authentication and roles

| Pattern | Use when | Notes |
|---|---|---|
| Programmatic login per role | The app exposes a supported login API | Fast; still exercises the session creation path |
| Stored auth state per role | The runner supports setup projects and storage state | Reuse within a run; do not share across environments |
| UI login | Login itself is the journey | Keep it in one dedicated test, not every setup |
| Impersonation or test header | A controlled sandbox supports it | Must be impossible in production |

- Create one session per role and tenant; never borrow an admin session for a member journey.
- Include at least one denial path: a member cannot read another tenant's record, and a non-admin cannot perform the privileged action.
- Handle MFA through a sandbox mechanism or a test identity that bypasses it only outside production.
- Session expiry is a journey of its own when it affects the product.
- Never commit credentials, cookies or storage-state files containing real sessions.

## 5. Parallel isolation

Parallelism exposes shared state. Check each shared resource:

| Resource | Isolation |
|---|---|
| User account | Unique per run and worker |
| Tenant | Unique per run, or one tenant per worker with distinct members |
| Database rows | Created by the test, keyed by run id; no shared mutable rows |
| Object storage | Run-scoped prefix or bucket |
| Cache | Namespaced or reset per run; a warm cache must be deliberate |
| Feature flags | Set per environment or per tenant; never toggled globally during a run |
| Email or SMS | Sandbox inbox keyed by the run address |
| Third-party sandbox | One sandbox account per worker or a serialized section |
| Browser storage | Fresh context per test; no shared cookies or local storage |

Run the suite at the CI worker count and in randomized order before declaring isolation fixed.

## 6. Cleanup

Choose one model and state its limit:

| Model | How | Limit |
|---|---|---|
| Disposable environment | Destroy the environment after the run | Slow provisioning; best isolation |
| Per-run tenant | Delete the tenant and its cascade | Cascade must cover all stores |
| Per-test delete | Delete created records in dependency order | Missed records accumulate; soft deletes remain |
| TTL | Expire records after a window | Not deterministic for immediate reruns |
| No cleanup | Read-only journeys against seeded data | Only safe for non-mutating tests |

Cleanup must not delete data another suite needs. Prefer run-scoped namespaces so cleanup is a prefix delete, not a table truncate. Verify no residue after a run and record the check.

## 7. Test independence

A test must pass alone, in file order, in randomized order and in parallel.

- No test may depend on a record created by an earlier test.
- No test may depend on a global counter or a fixed ID.
- No test may assume a clean database unless it created that condition.
- No test may leave a session or flag that changes the next test.
- Setup and teardown must be symmetric; a failed setup must not leave residue that poisons the next run.

If order dependence exists, fix isolation before adding retries or serial execution.

## 8. Artifact hygiene

E2E artifacts are evidence and a privacy risk.

- Trace, video and screenshots can contain tokens, cookies, personal data and internal URLs.
- Redact authorization headers, cookies and known personal fields before upload, or restrict access and shorten retention.
- Never attach a storage-state file or `.env` to a build artifact.
- Use synthetic identities; a screenshot of a real customer record is a data incident.
- Record the run id, environment, commit and browser version with the artifact.
- Delete artifacts on the retention schedule; do not keep them indefinitely "for debugging".

## 9. State review checklist

- [ ] Each journey names its user, role, tenant, records and flags.
- [ ] Setup uses a supported seam, not the journey's own UI.
- [ ] Data is unique per run and worker.
- [ ] Sessions are per role and never shared across roles.
- [ ] A denial or cross-tenant path is covered where authorization matters.
- [ ] Cleanup is scoped and verified, or the environment is disposable.
- [ ] The suite passes alone, in randomized order and at CI worker count.
- [ ] Artifacts are redacted and retained for a bounded period.

## Sources

- Playwright, *Best Practices* (isolation and authentication; checked 2026-12-07): https://playwright.dev/docs/best-practices
- Playwright, *Authentication* (storage state and setup projects; checked 2026-12-07): https://playwright.dev/docs/auth
- Playwright, *Parallelism and sharding* (workers and isolation; checked 2026-12-07): https://playwright.dev/docs/test-parallel
- OWASP, *Web Security Testing Guide* (test data and environment safety; checked 2026-12-07): https://owasp.org/www-project-web-security-testing-guide/
- NIST, *SP 800-188, De-Identifying Government Datasets* (synthetic data concepts; checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/188/final
