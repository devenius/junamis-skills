# Next.js cross-boundary failure modes

## When to load this reference

Load when a Next.js symptom could belong to more than one boundary, when a change failed only in production, or when you must decide whether to fix, revert or block. Each entry names the cause, recovery and proof; the owning child has the detailed procedure.

## Triage order

1. **Confirm the version and router.** Most wrong advice is a version or router mismatch, not a subtle bug.
2. **Reproduce on the real target.** Dev-only and single-process success do not prove production.
3. **Locate the boundary.** Decide whether the defect is in routing, rendering, data, authorization, cache, mutation or delivery before editing.
4. **Fix the cause, not the symptom.** Removing a warning, a check or a boundary usually moves the failure rather than resolving it.
5. **Add the proof.** A negative authorization test, two-tenant cache test, direct-load check or runtime smoke is part of the fix.

## Failure catalogue

| Failure | Symptom | Likely cause | Recovery | Proof |
|---|---|---|---|---|
| Wrong router assumption | App Router file conventions are added to a Pages Router project, or a hybrid route is unreachable. | Discovery skipped; advice came from a newer tutorial. | Re-inventory `app/` and `pages/`; state which router owns the URL; apply that router's conventions only. | Route manifest, direct load and navigation both work. |
| Version fiction | An API or flag does not exist, or behaves inversely. | Recommendation came from memory or current docs while the project is older. | Check the lockfile; restate the minimum version and fallback; downgrade the recommendation or plan the upgrade. | Type-check and build pass on the installed version. |
| Server-only boundary leak | Database client, secret or Node-only module appears in the client bundle. | `"use client"` placed too high, or a shared barrel re-exports a server module. | Move the interactive boundary down, split the barrel, import `server-only`, return a narrow DTO. | Client bundle inspection shows no server module or secret. |
| Over-broad DTO | The browser receives ORM rows, internal flags or other users' fields. | Whole entity passed as props "so the UI can decide". | Define the exact client fields; map on the server; keep policy fields out. | Payload test asserts internal fields are absent. |
| Authorization in proxy or layout | Private data appears despite a redirect, or a direct action succeeds without permission. | Interception or layout treated as the security gate. | Keep coarse redirects, but re-check in the data function and each mutation with a tenancy predicate. | Forbidden read and forbidden write both fail server-side. |
| Cache crosses identity | One user or tenant sees another's data, often intermittently. | Shared cache key omits session, tenant or locale; route cached while per-user. | Add identity to the key, make the route dynamic or per-user, purge the bad entries, then re-test two identities. | Two sessions and two tenants receive their own data. |
| Stale after mutation | A successful write is followed by old data in the UI or on reload. | No revalidation, wrong tag, or client router cache not refreshed. | Invalidate with the version's API, return the updated DTO, refresh the client router where appropriate. | Mutation then immediate read shows the new value. |
| Public mutation endpoint | A Server Function or Route Handler can be called outside the UI. | Assumption that only the app can call it. | Authenticate and authorize inside the function, validate input, add CSRF/origin protection where applicable, rate-limit. | Direct POST without permission is rejected. |
| Deployment cache surprise | Works locally, stale or missing data behind a load balancer. | Per-instance cache, no shared store, missing `cacheHandler`, or no deployment ID. | Use a shared cache for multi-instance, configure the handler and deployment ID, verify key sharing. | Two replicas return consistent data after a write. |
| Streaming buffered or cut | Suspense reveals do not stream in production, or a proxy buffers the response. | Reverse proxy buffering, compression, or a runtime that does not stream. | Disable response buffering for the route, verify runtime and headers, test with a slow query. | Time to first byte arrives before the slow region completes. |
| Environment mismatch | A value differs between build and runtime, or a secret is exposed. | `NEXT_PUBLIC_` inlined at build; old runtime config; env read too early. | Read secrets on the server, rebuild when public values change, use `connection()` before request-time env reads. | Build artifact and runtime show the intended value; client bundle has no secret. |
| Parallel-route omission | Build fails, or a slot is blank on direct load. | Missing `default.js` for a `@slot`, or navigation-only assumption. | Add `default.js` for every slot; test direct load and client navigation separately. | Build passes; direct load and navigation render the slot. |
| Build passes, runtime fails | Type-check and build succeed but the route errors after deploy. | Missing env, wrong runtime, absent encryption key, unshared cache or filesystem assumptions. | Run the target smoke, inspect logs, reproduce with production env and multiple instances. | A request against the deployed target succeeds. |
| Over-composition | The answer contradicts itself or never names a decision. | Whole family plus several catalogs loaded. | Return to the selection matrix; justify each child by an artifact or check; drop the rest. | The plan names one owner per boundary and a minimal set. |
| Destructive repair | A cache purge or route rename loses data or breaks external links. | No backup, redirect or rollback. | Stop; require a backup, redirect map and approved window; prefer an additive migration. | Rollback rehearsed; old URLs redirect; data restored in a drill. |
| Unknown evidence | The answer depends on a version, target or policy that was not provided. | Guessing to appear complete. | Report blocked with the smallest missing decision; do not present a conditional guess as verified. | The report names the unknown and the next check. |

## Recovery sequence

1. **Stabilize.** If data is leaking or a destructive action is running, stop the action, revoke exposed credentials and preserve logs.
2. **Bound the impact.** Identify affected users, tenants, routes and time window from access logs and cache keys.
3. **Revert or isolate.** Roll back the deployment or disable the feature before attempting a forward fix in production.
4. **Fix at the owning boundary.** Move the check to the data and mutation layer, correct the cache key, or repair the route contract.
5. **Purge selectively.** Invalidate only the affected tags or keys; a global purge hides the cause and can overload origin.
6. **Prove with a negative test.** A forbidden request must fail, and a second tenant must not see the first tenant's data.
7. **Record.** Note the version, target, root cause, evidence and the guard that prevents recurrence.

## Stop conditions

Stop and report rather than guessing when:

- the Next.js or React major is unknown and the advice differs by version;
- the deployment target is unknown where cache, streaming or runtime behavior depends on it;
- authorization context or tenant policy is missing for a security-sensitive change;
- the public URL contract is unknown and a route move would break external integrations;
- credentials, backups or an approved window are unavailable for a destructive operation;
- the only evidence is a development build while the failure is production-only.

## Reporting a blocked result

State: what was observed, what is missing, which decision it blocks, the safest temporary posture, and the smallest next step. Example: "Blocked on the deployment topology: with two replicas and no shared cache, the route cannot be safely cached. Temporary posture: keep the route dynamic. Next step: confirm whether a shared cache handler exists."

## Sources

- Next.js documentation, "Upgrading: Version 16", page last updated 2026-12-04. https://nextjs.org/docs/app/guides/upgrading/version-16 — accessed 2026-12-07.
- Next.js documentation, "Authentication", page last updated 2026-12-03. https://nextjs.org/docs/app/guides/authentication — accessed 2026-12-07.
- Next.js documentation, "Caching", page last updated 2026-12-03. https://nextjs.org/docs/app/getting-started/caching — accessed 2026-12-07.
- Next.js documentation, "Self-Hosting", page last updated 2026-12-03. https://nextjs.org/docs/app/guides/self-hosting — accessed 2026-12-07.
- Next.js documentation, "Deploying", page last updated 2026-08-06. https://nextjs.org/docs/app/getting-started/deploying — accessed 2026-12-07.
- Next.js documentation, "Server Actions", https://nextjs.org/docs/app/guides/server-actions — accessed 2026-12-07.
- React documentation, "Server Components" and "`'use client'`", living documentation. https://react.dev/reference/rsc/server-components — accessed 2026-12-07.
- MDN, "HTTP caching", https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching — accessed 2026-12-07.
