# Deployment failure modes

Load when a deployment fails or behaves differently from local builds and you need a cause, a diagnostic and a recovery.

## Build and artifact

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Build succeeds locally, platform build fails | Node version, lockfile, missing env, platform adapter | Compare Node and package-manager versions; read the full build log | Pin the toolchain, use the frozen lockfile, provide build-time env |
| `Cannot find module` only at runtime | Dependency in `devDependencies` but needed at runtime, or not copied into the artifact | Run the built artifact locally | Move runtime deps to `dependencies`; copy `node_modules`/lockfile |
| Static build: route not prerendered | `prerender` missing, route unreachable by the crawler, or dynamic params | Read the adapter error listing routes | Add `prerender`, an `entries` generator or a `fallback` |
| Prerendered page is an empty shell | `ssr = false` on a route expected to have content | View source of the built HTML | Remove `ssr = false` or do not prerender |
| Prerender fails on `url.searchParams` | Search params are unavailable at build time | Stack trace points at the load | Move the logic to the browser or stop prerendering |
| Worker exceeds size limit | Large server dependency bundled into the edge build | Adapter size report | Move the library to the client or replace it |
| `fs` unavailable on edge | Filesystem access in server code | Build/runtime error | Use `read` from `$app/server` or prerender |

## Runtime and configuration

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| 500 only in production | Missing runtime env, origin mismatch, unhandled error | Platform logs + `handleError` id | Set the env, fix origin, reproduce with `vite preview` |
| Private env `undefined` | Not declared in `src/env.ts`, wrong name/prefix, not set on the platform | Log the name (never the value) at startup | Declare and set it per environment |
| Secret present in client JS | Private value imported into browser code or marked `public` | Grep the client bundle for a sentinel | Remove the import, mark private, rotate the secret |
| `Cross-site POST form submissions are forbidden` | Origin differs from the trusted origin | Compare request `Origin`, `event.url.origin`, configured origin | Set `paths.origin`/`ORIGIN`, fix proxy headers |
| Redirects or links point to the wrong host | Origin/paths misconfigured behind a proxy | Inspect generated URLs | Configure origin and trusted headers |
| Session cookie missing in production | `secure` cookie over HTTP, wrong domain/path, proxy stripping it | Inspect `Set-Cookie` and the request | Serve HTTPS and align cookie attributes |
| Stale content after deploy | CDN/ISR cache or service worker | Check `Cache-Control`, `Age`, deployment id | Purge, correct caching, version the service worker |
| Cached response leaks a session | HTML or JSON with user data cached publicly | Inspect cache keys and `Vary` | `private, no-store`; purge; audit the rule |
| Version-skew navigation errors | Old HTML references removed assets | Compare page version to deployed version | Atomic deploys, skew protection, hard reload |

## Operations and release

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Container restarts on deploy | No SIGTERM handling, slow drain, open connections | Container events and logs | Handle shutdown, close pools, raise the grace period |
| Health check flaps | Readiness depends on a slow dependency, or probe timeout is too short | Probe logs and latency | Bound dependency checks; separate liveness from readiness |
| Deploy succeeds, traffic fails | DNS/TLS, wrong port, wrong origin, proxy config | `curl` from inside and outside | Fix routing and origin; verify from the target network |
| Double deploy or partial deploy | Non-atomic upload, two pipelines | Compare artifact ids on instances | Deploy atomically; pin one artifact |
| Rollback impossible | Previous artifact discarded, migration incompatible | Check artifact retention | Retain artifacts; use expand/contract migrations |
| Rollback restores code but not data | Destructive migration | Check schema compatibility | Restore data or roll forward; document RPO/RTO |
| Credentials baked into an image | Secrets copied at build | Scan image layers | Rebuild without secrets, rotate them |

## Triage order

1. Confirm which stage failed: Vite build, prerender, adapter, upload, runtime, proxy or cache.
2. Capture the exact artifact id, environment, status, headers and log id.
3. Reproduce with the built artifact locally before changing code.
4. Fix the cause; do not disable CSRF, loosen cookies, cache personalized pages or expose errors to make a symptom disappear.
5. Re-run the smoke checks and verify the rollback still works.

## Reporting blocked work

Report `blocked` when platform access, credentials, a version, a failing dependency or a reproduction is unavailable. State the evidence collected, what is missing and the smallest decision needed. Do not claim a deployment or rollback succeeded without observing it.
