# Next.js migration cutover and rollback

## When to load this reference

Load before the first production batch, when defining the stop condition, when old and new sessions or schemas must overlap, or when a migration needs a rollback drill. It assumes the inventory, change register and baseline exist.

## 1. Batching model

Order work by reversibility, not by folder convenience.

| Batch | Contents | Exit gate |
|---|---|---|
| 0. Enablers | Node, TypeScript, ESLint, CI, build tool, test harness | Build and tests run on the target toolchain |
| 1. Infrastructure | Root layout, providers, styles, fonts, auth adapter, data access, error boundaries | One trivial App route renders under the shared shell |
| 2. Low-risk leaves | Static or simple dynamic routes with no auth or revenue risk | URL, status, metadata and content parity |
| 3. Shared surfaces | Components, metadata templates, navigation, images | Both routers use the shared implementation without duplication |
| 4. Auth and mutations | Session reads, Server Functions, Route Handlers, revalidation | Positive and negative auth paths pass |
| 5. Critical routes | Checkout, account, search, high-traffic and SEO routes | Baseline parity plus business-owner sign-off |
| 6. Closeout | Remove `_app`, `_document`, old API routes, shims and duplicate CSS | Only one router remains; docs updated |

Keep each batch reviewable. If a batch cannot be reverted with one deploy, split it. A maximum route count is less important than a clear owner, a rollback and a parity check.

## 2. Coexistence and routing

- One router owns each URL. Record the mapping in the inventory.
- Use rewrites or redirects to bridge a changed path, not to hide a broken move. Verify the final URL, status and canonical.
- Cross-router navigation is a hard navigation. Do not promise SPA transitions across the boundary.
- Keep the old API route until every caller has moved, then remove it with a deprecation window.
- Serve global CSS, fonts and analytics once. Duplicate imports cause ordering bugs and double requests.
- Keep the Pages Router auth enforcement and the App Router enforcement aligned until one is deleted; test both.

## 3. Baseline and per-batch acceptance

Capture from a production build, not only `next dev`.

| Check | Method | Pass condition |
|---|---|---|
| URL and status | Request every sample route | Same URL, status and redirect chain |
| Rendering mode | Response headers and build output | Matches the intended static/dynamic/ISR decision |
| Cache | Cold and warm requests | Intended freshness and cache headers |
| Metadata | Rendered `<head>` | Title, description, canonical, robots, OG correct |
| Auth | Old/new/expired/wrong-tenant sessions | Correct allow and deny outcomes |
| Content | Stable DOM marker | Equivalent user-visible content |
| Errors | Error and not-found paths | Correct status, boundary and copy |
| Assets | Images and fonts | Load, correct dimensions and cache policy |
| Performance | Lab and field sample | No unexplained regression |
| Business | One critical journey | Completion and error rate unchanged |

A batch is done only when its evidence is attached to the migration record. "Looks fine" is not evidence.

## 4. Session and cookie compatibility

Rolling deploys can run old and new code at the same time. For every session change, answer:

1. Can the old code read a session created by the new code?
2. Can the new code read a session created by the old code?
3. What happens on a failed read: logout, 401, retry or silent invalid session?
4. Is the cookie name, path, domain, `SameSite`, `Secure` and expiry unchanged?
5. Is there a version field, and does the verifier reject unknown versions?
6. Can the session store schema change while both versions run?
7. Is a forced re-login acceptable, and who communicates it?

Safe patterns:

- **Dual read, single write.** New code reads both formats; old code keeps reading the old format until drained.
- **Versioned envelope.** Add a version to the session payload and reject ambiguous values.
- **Compatibility window.** Keep the old writer alive until all sessions have rotated or expired.
- **Feature flag.** Move new sessions to the new format gradually, with a tested rollback.

Never deploy a new cookie format and the code that requires it at the same instant while claiming rollback is "just redeploy". The old deployment may not be able to read sessions created during the overlap.

## 5. Database and asset ordering

- Expand the schema first: add nullable columns or new tables that old code ignores.
- Deploy code that writes both shapes or tolerates both.
- Backfill in a separate, resumable job.
- Contract only after the old code is gone.
- Keep old static asset hashes addressable during the overlap so cached HTML does not request missing chunks.
- Do not run a destructive migration and a framework cutover in the same release.

## 6. Stop conditions

Stop the rollout and keep the previous deployment serving when any of these is true:

- no baseline or no tested rollback path;
- a crossed major has no guide-derived change register;
- the target Node, React or TypeScript version is unsupported by the host;
- auth allows a forbidden request or denies a valid session at a higher rate than baseline;
- a high-value route returns the wrong status, canonical or content;
- cache behaviour is unexplained or the cache-hit rate collapses;
- error rate or latency exceeds the agreed threshold;
- schema and code cannot coexist;
- the owner who can roll back is unavailable.

Write the numeric thresholds before cutover. "Significantly worse" is not a stop condition.

## 7. Rollback design

Rollback is a deploy of the previous known-good build plus whatever data and session compatibility it needs.

| Layer | Requirement |
|---|---|
| Build | Previous artifact is retained and deployable |
| Assets | Old chunks and images remain addressable |
| Data | Schema is backward-compatible or a tested down migration exists |
| Session | Old code can read sessions created during the new deployment, or forced re-login is planned |
| Config | Environment variables and flags have a previous value |
| Routing | Traffic can return to the old deployment without DNS drift |
| Cache | CDN and data cache can be purged or tolerated |
| Observability | Error, latency and cache dashboards distinguish versions |

Rehearse the rollback in a staging or canary environment. Record the command, duration, owner and verification. A rollback that has never run is a hypothesis.

## 8. Cutover sequence

1. Confirm the batch gate and the stop thresholds.
2. Deploy to a canary or a small traffic slice.
3. Watch errors, latency, cache hit rate, auth failures and the critical journey.
4. Expand traffic in steps; keep the previous deployment warm.
5. Announce the new owner of each route.
6. After the soak period, remove the old route and its shims.
7. Close the compatibility window only when old sessions and old clients have drained.

## 9. Migration record and handoff

Keep a short, current document:

- current and target versions, strategy and start date;
- batch board with owner, routes, status and evidence link;
- change register with open items;
- session, schema and asset compatibility windows;
- rollback command, owner and last drill date;
- known differences and accepted risks;
- remaining Pages Router routes and deletion dates;
- decision log for rejected routes or deferred work.

## 10. Closeout checklist

- [ ] One router owns every URL; no duplicate route files remain.
- [ ] Compatibility rewrites, redirects and shims are removed or owned with a date.
- [ ] `_app`, `_document`, `_error` and old API routes are deleted after the last move.
- [ ] Duplicate global CSS and provider shells are gone.
- [ ] Tests run against the production build and pass.
- [ ] Documentation and the change register reflect the shipped state.
- [ ] Remaining differences have an owner and a follow-up.
- [ ] The rollback path is retired only after the compatibility window closes.

## Sources

- Next.js, *Self-hosting* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *How to upgrade to version 16* (page last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *Migrating from `pages` to `app`* (page last updated 2026-10-20; checked 2026-12-07): https://nextjs.org/docs/app/guides/migrating/app-router-migration
- Next.js, *Caching* (page last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
