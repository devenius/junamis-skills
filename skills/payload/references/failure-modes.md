# Failure modes

Symptoms that cross Payload's layers, with the evidence that distinguishes them. Use this when the same bug could plausibly belong to fields, hooks, access control, the adapter or Next.js.

## Access and data exposure

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| Unauthenticated caller reads everything | Local API used in a public path, or access function returns `true` | Which surface served the request; `overrideAccess` value; access function source | Put an authenticated HTTP boundary in front, or set `overrideAccess: false` with a user; add a negative test |
| Draft appears on the public site | Read access does not constrain `_status`, or a cache holds a draft response | REST response with no user; `_status` of the returned doc; cache headers | Constrain `_status` in read access; purge the cache; treat as an incident if public |
| Field visible that should be hidden | `hidden` mistaken for access control, or `showHiddenFields` enabled | Field config; Local API options; response payload | Use field `access`, not only admin visibility; remove `showHiddenFields` from untrusted paths |
| Admin hides a collection but API still allows it | Admin visibility reflects access, but a custom endpoint bypasses it | Access function results per operation; custom endpoint handler | Enforce in the endpoint or in access functions; test each operation |
| Preview URL is shareable | Preview route has no auth or no noindex | Request the preview URL logged out; inspect headers | Require auth, set noindex, short-lived signed URLs, keep out of caches |

## API and transport

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Upload fails with GraphQL | Uploads are REST/Local only | The mutation used | Move to REST multipart or Local `file`/`filePath` |
| 413 on upload | Payload multipart limits | File size, request size, configured limits | Raise limits deliberately or reduce the file; do not disable limits blindly |
| Custom endpoint returns 403 or leaks data | Endpoints are unauthenticated by default | `req.user` check in the handler | Add an explicit check or call the Local API with the right options |
| REST and Local return different data | Different `depth`, `select`, locale, `overrideAccess` or `showHiddenFields` | Both option objects | Align options; compare like with like |
| Query plan is slow | Deep `depth`, missing index, N+1 through hooks | Adapter query log; `explain`; index list | Add indexes, reduce depth, batch in hooks |

## Adapter and schema

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Column or table missing after deploy | Migration not run | `migrate:status`; migration files; deploy log | Run the migration in the approved window; roll back if it already broke |
| Transaction does not roll back | SQLite (disabled by default) or adapter without transaction support | Adapter config; whether `req` was passed | Do not claim atomicity; design compensating logic or use a transactional adapter |
| Duplicate values across documents | `unique` inside a block is collection-wide, or no index | Index definitions; duplicate rows | Add the correct index or a validation function; clean duplicates first |
| Data differs between Mongo and Postgres | Document versus relational storage of blocks/localization | Same query on both | Test on the adapter you deploy; do not assume parity of shape |

## Configuration and build

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Types do not match runtime | Stale `payload-types.ts` or version skew | `pnpm why payload`; regenerate output | Align versions; regenerate types |
| Admin component missing | Import map not regenerated | `admin.importMap`; generated file | Run `payload generate:importmap`; rebuild |
| Works locally, fails on deploy | Environment variable inlined or missing; Node version; connection limit | Build and runtime env; Node version; cold-start logs | Fix the env source, runtime and pool settings; reproduce on the target |
| GraphQL schema generation fails | Hyphenated field name or invalid identifier | Field names; build error | Rename to a valid identifier; regenerate |
| Config change has no effect | Cached build or wrong config file | Which config the process loaded; build hash | Clean rebuild; confirm the resolved path |

## Hooks and jobs

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Infinite loop or repeated work | Hook triggers an operation that triggers the hook again | Call stack; `req.context` | Guard with `context`, or move the work to a job |
| Slow reads | Expensive logic in `beforeRead`/`afterRead` | Profiling; hook source | Move to `beforeChange`/`afterChange` or a queued job |
| Scheduled publish never runs | Jobs queue not running | Jobs collection; runner process | Start a job runner; verify by observing execution |
| Hook sees truncated data | `enableListViewSelectAPI` or `select` omitted a field | The operation options | Add `forceSelect` for fields hooks depend on |

## Reporting blocked work

If the version, adapter, access context or route layout cannot be established, report `blocked`, name the missing evidence and the smallest decision needed. Do not present a conditional guess as verified, and never claim a migration, leak fix or deployment succeeded without observing it.
