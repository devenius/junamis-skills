# Process model and runtime

## When to load this reference

Load when deciding how to run a Medusa application in development or production, splitting server and worker, sizing cluster instances, or explaining which process owns which work. Verified 2026-12-09.

## Worker modes

`projectConfig.workerMode` accepts three values:

| Mode | What runs in the process | Use |
|---|---|---|
| `shared` | Server and worker together | Default; development and small deployments |
| `server` | API routes only | Production server instance |
| `worker` | Scheduled jobs and subscribers | Production worker instance |

A common production configuration reads the mode from an environment variable:

```ts
// medusa-config.ts
module.exports = defineConfig({
  projectConfig: {
    workerMode: process.env.WORKER_MODE || "shared",
  },
})
```

Set `WORKER_MODE=server` on one instance and `WORKER_MODE=worker` on another. The two instances share the same codebase and database; they differ only in what they run.

## Disable the admin on the worker

The worker does not serve the dashboard, so disable it there to save resources:

```ts
// medusa-config.ts
module.exports = defineConfig({
  admin: {
    disable: process.env.ADMIN_DISABLED === "true",
  },
})
```

Set `ADMIN_DISABLED=true` on the worker and `false` on the server.

## Cluster options

When starting in cluster mode, `--servers` and `--workers` (counts or percentages) split instances. They were introduced in Medusa v2.11.0:

```bash
npx medusa start --cluster 4 --servers 25% --workers 75%
npx medusa start --cluster 4 --servers 1 --workers 3
```

If the counts do not cover every instance, the remainder runs in `shared` mode. Do not describe `shared` as a production split.

## Data and infrastructure

- **PostgreSQL** is the only supported core database. The application injects one connection per module.
- **Redis is optional but common in production.** `projectConfig.redisUrl` makes the server store sessions in Redis instead of memory. Redis is also a provider for the Event, Locking, Workflow Engine and Caching modules, configured separately from the session URL.
- Do not assume a provider is configured by default. Read `medusa-config.ts` and the modules section before claiming Redis backs a given concern.
- In-memory sessions break as soon as there is more than one server instance; externalize them before scaling.

## Startup and migration sequence

1. Provision PostgreSQL and set `DATABASE_URL`.
2. Run `npx medusa db:migrate` to apply module migrations, sync links and run data migrations.
3. Generate module migrations after data-model changes with `npx medusa db:generate <module>`.
4. Roll back one module with `npx medusa db:rollback <module>`.
5. Start the server and worker with their respective modes.

Migrations and link sync should run once per release, not concurrently on every instance. A deployment that runs migrations from multiple replicas can deadlock or race.

## Upgrades

Minor releases can contain breaking changes. The documented procedure:

1. Read the release notes.
2. Work on a branch or long-lived staging branch.
3. Bump all `@medusajs/*` dependencies and reinstall.
4. Run `npx medusa db:migrate`.
5. Exercise the admin, custom routes, workflows, subscribers, jobs and storefront.
6. Deploy to staging, then production.

To revert after migrating, run `db:rollback` for each affected module, restore the previous dependency versions, reinstall, and run `db:migrate` again to sync links. Code rollback alone does not undo database changes.

## What to observe

- Server and worker logs separately, with their mode stated.
- Whether scheduled jobs run exactly once when several workers exist.
- Whether a long job on a `shared` instance delays API responses.
- Session behavior across restarts and replicas.
- Migration status before and after a deploy.

## Version note

Cluster options, Caching Module behavior and defaults differ across releases. Confirm the installed version with `npx medusa -v` before quoting a flag or default.
