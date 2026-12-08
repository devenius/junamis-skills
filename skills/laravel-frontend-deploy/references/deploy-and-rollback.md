# Deploy and rollback

## When to load this reference

Load when designing a release, when a deploy causes errors during the switch, or when a rollback must be rehearsed before the next release.

## Release layout

```
releases/
  20261208-101500/
  20261208-113000/
shared/
  .env
  storage/
current -> releases/20261208-113000
```

- Each release is a complete checkout with its own `vendor/` and `public/build`.
- `shared/` holds `.env`, storage, uploads and anything that must survive releases.
- `current` is a symlink; the web server document root points at `current/public`.
- Repointing a symlink is atomic on the same filesystem. Copying files in place is not.

## Deploy sequence

1. Fetch and check out the target commit into a new release directory.
2. Link shared state (`storage`, `.env`).
3. `composer install --no-dev --optimize-autoloader`.
4. `npm ci && npm run build` (or copy the CI artifact).
5. Run forward-compatible migrations (expand only) from one host.
6. Warm caches: `php artisan optimize` against the shared `.env`.
7. Repoint `current`; reload PHP-FPM/opcache if configuration requires it.
8. `php artisan queue:restart`.
9. Smoke test: health route, one authenticated page, one asset.
10. Keep the previous release until the new one is proven.

## Zero-downtime conditions

- Old and new code both work against the current schema (expand/contract).
- Assets are hashed and the old ones remain, so in-flight pages still resolve.
- Sessions and cache are shared, so a switch does not log users out.
- Workers restart cleanly; jobs are backward compatible with the new code.
- The health/readiness probe passes before the load balancer sends traffic.

If any condition does not hold, this is a short-downtime deploy; say so rather than claiming zero downtime.

## Maintenance mode

`php artisan down` returns 503 for the whole site. Options such as a bypass secret and a custom render view exist in recent versions; verify with `php artisan down --help`. Prefer the symlink switch when possible; use maintenance mode for a schema change that cannot run online.

## Health checks

- Liveness: process responds, opcache works. Do not include the database.
- Readiness: database and cache reachable; optionally queue lag.
- Probe with a short timeout and a small body. Never return configuration or versions.
- A restart loop usually means a readiness dependency was placed in liveness.

## Rollback

| Layer | Roll back freely? | Notes |
|---|---|---|
| Symlink/code | Yes | Repoint and reload |
| Assets | Yes | Previous release keeps its build |
| Queue workers | Yes | `queue:restart` again |
| Cache/config | Usually | Clear and rebuild |
| Database | Only if designed reversible | A dropped column or backfill may be irreversible |

- Decide the database policy before the deploy: roll forward with a fix, or run a tested `down()`.
- Never run `migrate:rollback` blindly on production; inspect the migration's `down()`.
- Rehearse: deploy to staging, switch, smoke test, roll back, smoke test.

## Failure patterns

| Symptom | Cause | Recovery |
|---|---|---|
| 500 immediately after switch | Missing asset/vendor in the release | Repoint to the previous release |
| Some pages old, some new | In-place copy | Use an atomic symlink switch |
| Workers run old code | No restart | `queue:restart` |
| Migration broke the old release | Destructive migration during switch | Expand/contract; roll back code first |
| Rollback impossible | Previous release deleted | Retain at least one |
| Permissions error after deploy | Wrong owner or mode | Fix ownership of storage/cache |

## Verification

- A staging rehearsal with the exact deploy script.
- A health probe before and after the switch.
- A rollback to the previous release followed by a smoke test.
- Recorded timings and any step that was skipped.
