---
name: laravel-frontend-deploy
description: "Use when a Laravel app's delivery layer needs work: wiring Blade with Vite, choosing between Blade, Inertia and Livewire, building and hashing assets, separating build-time from runtime environment configuration, running the optimization commands in the right order, adding health checks, or designing a zero-downtime deploy and rollback. Discovers the installed Laravel, Vite and PHP versions first; never treats a dev server or a cached config as production."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: laravel
  category: backend
  kind: capability
---

# Laravel frontend and deploy

## Purpose and activation

Own the path from a Blade, Inertia or Livewire view through the Vite build to a running production release, and the release mechanics that make it reversible. The outcome is a reproducible asset build, explicit environment configuration, caches warmed in the right order, a health check that means something, and a deploy that can be rolled back without data loss.

Activate when:

- a view renders but the page fails with a missing Vite manifest or stale assets;
- the choice between Blade, Inertia and Livewire is open, or a page mixes them badly;
- `npm run dev` works and `npm run build` or production does not;
- configuration differs between local and production with no code change;
- `php artisan optimize` runs in the wrong order, or after the environment changed;
- a health check restarts a process because a non-critical dependency is down;
- the deploy overwrites files in place and causes 500s during the switch;
- a rollback must be planned before the next release.

Version anchor, verified 2026-12-08: Laravel 13.x is current (released 2026-03-17, requires PHP 8.3, supports 8.3–8.5). Vite's latest release was 8.4.2 (2026-12-08); Vite 8 requires Node.js 20.19+ or 22.12+ and bundles with Rolldown. These are orientation points; read the project's `composer.lock`, `package.json` and lockfile.

## When not to use

| Concern | Use instead |
|---|---|
| Eloquent, migrations, transactions, query performance | `laravel-data` |
| Policies, validation, sessions, CSRF, Sanctum/Passport | `laravel-security` |
| Routing, controllers, middleware, service container | `laravel-architecture` |
| Queues, jobs, scheduler internals | `laravel-background` |
| Broad Laravel review of an unfamiliar app | `laravel` (family entry) |
| CI pipeline, infrastructure, containers, observability platforms | `devops`, `devops-deployment` |
| Generic Vite or frontend framework work outside Laravel | `vite`, `frontend` |
| Incident response during a failed release | `reliability` or `reliability-rollback` first |
| PHP language or Composer mechanics | `php` (planned) |

## Project discovery

Record evidence before changing the build or the release.

| Area | Evidence to collect |
|---|---|
| Framework and runtime | `php artisan --version`, `php -v`, Laravel and PHP from `composer.lock` |
| Frontend stack | `package.json`, lockfile, Node version, `vite.config.js`, `laravel-vite-plugin` and Vite versions |
| Rendering model | Blade only, Inertia (which adapter), Livewire (which major), or a mix; entry points in `resources/js` and `resources/css` |
| Asset pipeline | Input array, output directory, manifest path, `public/hot` presence, CDN or `ASSET_URL` |
| Environment | `.env` keys (names only, never values), `.env.example` drift, `config/*.php` reads, what is cached |
| Deploy model | In-place, release directory plus symlink, container, PaaS; web server and PHP-FPM/opcache; who runs migrations; queue and scheduler restarts |
| Health, monitoring and rollback | Existing `/up` or health route, load-balancer probe, logs, error tracking; previous release retained, database rollback policy, asset retention |
| Acceptance | The observable check: a successful `npm run build`, a 200 from the health route, a smoke test after switch |

If the rendering model, Node/Vite version or deploy shape cannot be established where the advice depends on it, stop and report the missing evidence.

## Workflow

1. **Record the stack.** Complete the discovery table. Never assume Vite 8, Laravel 13 or a release-symlink deploy.
2. **Choose the rendering boundary.** Use the table below; keep one page's interactivity in one model.
3. **Fix the Blade and asset contract.** Use `@vite` with the exact entry points from `vite.config.js`; never hard-code hashed filenames.
4. **Separate build-time and runtime config.** Runtime secrets stay in `.env` and `config/`; only non-secret `VITE_` values reach the bundle.
5. **Produce a reproducible build.** `npm ci` from the lockfile, then `npm run build`; commit the lockfile and build in CI, not on the production host.
6. **Optimize in order.** Install PHP dependencies, build assets, ensure the final environment is present, then run the cache commands.
7. **Add a health check.** Liveness answers "restart?", readiness answers "send traffic?". Keep optional dependencies out of liveness.
8. **Design the release.** New directory, shared state, pre-switch build and warm-up, atomic symlink swap, worker restart, smoke test.
9. **Rehearse rollback.** Repoint to the previous release and verify; decide the database policy before the deploy, not after.
10. **Report evidence.** State what ran, what did not, and the residual risk.

### Rendering boundary

| Model | Use when | Avoid when |
|---|---|---|
| Blade | Mostly server-rendered HTML, forms, progressive enhancement | Rich client state across many components |
| Inertia | A SPA feel with server-side routing and props, one frontend framework | Pages that could be simple server-rendered forms |
| Livewire | Server-driven interactivity and validation without writing JS | Heavy client-side state, charts, offline, drag-and-drop |

### Blade, Inertia and Livewire rules

- `{{ $value }}` escapes; `{!! $value !!}` does not. Raw output is only for trusted, sanitized HTML.
- Use `@csrf` in every state-changing form and `@method('PUT')` for spoofed verbs.
- Keep query logic out of views; a relation accessed in a loop is an N+1 (`laravel-data`).
- Inertia: keep shared props in `HandleInertiaRequests` minimal and non-secret; lazy/optional props for expensive data; bump the asset version when the build changes; the root view holds `@vite` and `@inertia`.
- Livewire: verify the installed major, since asset injection and component conventions changed between majors; use it for server round-trips, not for a client-only interaction, and do not nest an Inertia page inside it without a clear reason.

### Asset builds

```bash
npm ci
npm run build          # vite build; writes hashed files and manifest
# production ships public/build; never run `npm run dev` in production
```

- The manifest maps logical entry names to hashed files; a missing entry produces a Vite manifest exception at render time.
- Build on the same platform/arch as production when native modules are involved.
- `VITE_` variables are inlined at build time: changing one requires a rebuild, and any secret placed there ships to the browser.

### Environment configuration

- Commit `.env.example`, never `.env`; compare the two on deploy.
- Call `env()` only inside `config/*.php`; after `config:cache`, `env()` elsewhere returns `null`. Use `config()` in application code.
- Production baseline: `APP_ENV=production`, `APP_DEBUG=false`, a valid `APP_KEY` (rotating it invalidates encrypted data and sessions), correct `APP_URL`, and shared cache/session/queue drivers when more than one instance serves traffic.

### Optimization commands

Verify available commands with `php artisan list` for the installed version; the common sequence is:

```bash
composer install --no-dev --optimize-autoloader
npm ci && npm run build
php artisan migrate --force
php artisan optimize          # config, routes, views, events
php artisan storage:link      # once, if public storage is used
php artisan queue:restart     # after the new code is live
```

- `php artisan optimize:clear` (or `config:clear`, `route:clear`, `view:clear`, `event:clear`) when debugging a stale cache.
- Cache after the final `.env` is in place; a config cache built from the wrong environment is a classic outage.
- Do not cache routes that use closures if the installed version forbids it; the command fails loudly.

### Health checks

- Laravel can register a health route through `withRouting(health: '/up')` in `bootstrap/app.php`; verify the installed version supports it.
- Liveness: the PHP process and opcache work. Readiness: the app can reach the database and cache it needs; the queue is usually a separate signal.
- Never put a non-critical dependency in liveness; it turns a partial outage into a restart loop.
- Return a small body and a status code; do not expose versions, stack traces or configuration.

### Zero-downtime deploy and rollback

1. Create `releases/<timestamp>`; keep `current` as a symlink and `shared/` for `.env`, storage and uploads.
2. Install dependencies and build (or fetch the CI-built `public/build`) in the new release.
3. Run forward-compatible migrations (expand), never destructive ones during the switch.
4. Warm caches against the shared environment, then atomically repoint `current`; reload PHP-FPM/opcache if needed.
5. `queue:restart` so workers load the new code, then smoke test the health route and one real page.
6. Rollback: repoint `current` to the previous release, reload, restart workers. Roll back code freely; roll back the database only if the migration was designed reversible.

## Correctness, security and operations

- **Never ship debug.** `APP_DEBUG=true` in production exposes environment values and stack traces. Assert it is false in the deployed config.
- **Secrets stay server-side.** `VITE_` values are public. `APP_KEY`, database passwords and API keys never enter the bundle.
- **Escape by default.** Raw Blade output is an explicit, reviewed exception.
- **Assets, caches, workers and code agree.** The manifest, view/config cache and release come from the same commit and environment, and workers are restarted so they do not process new jobs with old code.
- **Migrations are forward-compatible.** Old and new code run during a symlink switch; a destructive migration breaks the old release the moment it runs.
- **Least privilege on disk.** `storage` and `bootstrap/cache` are writable by the runtime user, not world-writable.
- **Version-dependent advice.** Vite majors change the Node floor and bundler; Laravel majors change optimization commands, middleware names and the health route. Verify before asserting.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Missing Vite manifest | 500 on every page | Build assets in the release; check `public/build/manifest.json`; never fall back to a dev server |
| Stale view cache | Old markup after a Blade change | `php artisan view:clear`, or rebuild `optimize` |
| Config cached from wrong env | Wrong database or debug on in production | `config:clear`, fix `.env`, re-run `optimize` |
| `env()` returns null | Code reads `env()` outside config after caching | Move to `config()`, add a config key |
| Mixed release assets | Some pages 404 a hashed file | Deploy assets and code together; keep the old release for rollback |
| Migration locks the table | Requests hang at the switch | Expand/contract, migrate earlier, watch locks |
| Workers on old code | New jobs behave like the old version | `queue:restart` after the switch |
| Debug enabled | Stack traces or env values in responses | Force `APP_DEBUG=false`, test the 500 page |
| Secret in the bundle | A `VITE_` variable contains a key | Remove, rotate the secret, rebuild |
| Bad rollback | Previous release deleted or DB migrated forward | Retain releases, decide the DB policy up front |

Recovery: keep the previous release, roll the symlink back, reload PHP, restart workers, and only then investigate. Never delete the previous release until the new one has served traffic and passed a smoke test.

## Verification and completion criteria

Run the project's own commands and distinguish **passed**, **failed** and **not run**:

```bash
php artisan --version
npm ci && npm run build
php artisan optimize
curl -fsS https://<host>/up
php artisan about
```

Add task-specific evidence:

- a production build with the manifest present and one page rendered from it;
- a config diff showing `APP_DEBUG=false` and the expected drivers;
- a health probe returning 200, and a forced dependency failure that does not restart the process for liveness;
- a release rehearsal: switch, smoke test, rollback to the previous release, smoke test again;
- a queue worker test showing the new code after `queue:restart`.

Complete when the stack is recorded, the rendering boundary is explicit, assets are built reproducibly, configuration is separated from build output, caches are warmed in order, health semantics are correct, and a rollback was rehearsed. Never claim an unrun check passed.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

| Skill | Load when | Boundary |
|---|---|---|
| `laravel` | The app is unfamiliar or the task is broad | Family entry point |
| `laravel-architecture` | The view is coupled to routing, controllers or providers | Application structure |
| `laravel-data` | The page's data loading, N+1 or migration is the real issue | Persistence |
| `laravel-security` | CSP, cookies, CSRF, signed URLs or exposure is involved | Security boundary |
| `laravel-background` | Queue workers or scheduler restarts are part of the release | Background delivery |
| `vite` | Vite configuration, plugins or the bundler itself is the question | Build tool |
| `frontend` | Component, state or accessibility design dominates | Frontend family |
| `devops`, `devops-deployment` | Pipeline, infrastructure or deployment strategy in general | Platform |
| `reliability-rollback` | A live release must be reverted under pressure | Rollback procedure |
| `testing` | The smoke or browser test layer is missing | Test strategy |
| `php` (planned) | Language or Composer behavior is the question | Record the gap |

## External recommendations

None. No entry in the external recommendation catalog applies to Laravel frontend delivery or deployment; this skill uses official Laravel, Vite and PHP documentation plus first-party guidance. Nothing is installed, copied or bundled.

## Sources

- Laravel 13.x documentation, *Frontend*, *Blade*, *Vite*, *Deployment* and *Optimization* (docs selector 13.x) — https://laravel.com/docs/frontend, https://laravel.com/docs/blade, https://laravel.com/docs/deployment, https://laravel.com/docs/optimization — accessed 2026-12-08.
- Laravel, *Release Notes* (13.x, PHP 8.3–8.5) — https://laravel.com/docs/releases — accessed 2026-12-08.
- Vite, *Getting Started* and release notes (v8.4.2, 2026-12-08; Node 20.19+/22.12+) — https://vite.dev/guide/ and https://github.com/vitejs/vite/releases/tag/v8.4.2 — accessed 2026-12-08.
- PHP, *Supported Versions* — https://www.php.net/supported-versions.php — accessed 2026-12-08.
- The dated register with per-claim anchors is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Blade, Inertia and Livewire](references/blade-inertia-livewire.md) | Choosing a rendering boundary or fixing a view, shared-prop or component issue |
| [Assets and Vite](references/assets-and-vite.md) | Building, hashing, manifest, dev server, CDN and `VITE_` exposure |
| [Production configuration](references/production-config.md) | Environment separation, cache commands, drivers and secrets |
| [Deploy and rollback](references/deploy-and-rollback.md) | Release layout, health checks, symlink switch, workers and rollback rehearsal |
| [Sources](references/sources.md) | Confirming a version, default or URL behind a claim |
