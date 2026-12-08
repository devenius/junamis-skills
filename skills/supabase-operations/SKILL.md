---
name: supabase-operations
description: "Operate a Supabase project: CLI and local stack workflow, migration deployment, backups and point-in-time recovery, connection pooling and serverless drivers, project secrets, observability and advisors, and rollback planning. Use when the local stack fails, a deploy must be pushed or reverted, connections are exhausted, or a backup and recovery plan is needed. Defers schema and policy authoring to supabase-database and auth/storage wiring to supabase-auth-storage."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: supabase
  category: data-persistence
  kind: capability
---

# Supabase Operations

Operating Supabase means keeping three environments honest: the local container stack, the hosted project and any preview branch. The CLI is the same tool in all three, which is convenient and dangerous: a flag that resolves to the wrong project can push a migration or restore a backup. This skill covers the workflow, the connection and backup model, and the rollback plan.

## Purpose and activation

Outcome: a reproducible Supabase workflow with a known CLI version, a healthy local stack, an intentional connection strategy, a tested backup and restore plan, managed secrets, observable health and a named rollback.

Activate for:

- "The local Supabase stack will not start" or "Docker is not available here."
- Setting up CI to push migrations or deploy Edge Functions.
- "`db push` fails" or a hotfix must be deployed and later reverted.
- "Too many connections", pooler errors, or choosing between direct, session and transaction mode.
- Planning backups, point-in-time recovery, or a restore drill.
- "Where do the Edge Function secrets live?"
- Reviewing advisors, logs, slow queries or database health.
- Any task that could affect a hosted project and needs a rollback and approval.

## When not to use

- **The change is schema, migration SQL, RLS or generated types.** Use `supabase-database`.
- **The change is auth flows, sessions, buckets or storage policies.** Use `supabase-auth-storage`.
- **The task is a broad project review or child selection.** Use `supabase`.
- **The task is generic Postgres maintenance, vacuum, locks or replication.** Use `postgresql-operations` or `postgresql-concurrency`.
- **The task is the deployment pipeline itself, environment promotion or release identity.** Use `devops-deployment`, `devops-environments` or `devops-release`.
- **The task is incident command or a general rollback strategy.** Use `reliability-incident-response` or `reliability-rollback`.
- **You are asked to restore over production, delete a project, rotate keys or run `stop --no-backup` without approval.** Stop and require explicit confirmation.

## Project discovery

| Area | What to establish |
|---|---|
| Environment | Local, hosted, preview branch or self-hosted; project ref and organization; who approves production changes. |
| CLI | `supabase --version`, install method, and whether commands run through `npx`/`pnpm`. The current line is v3; confirm. |
| Container runtime | Docker-compatible engine, its health, and whether the sandbox supports it. |
| Postgres | Major version, size, compute, extensions, and whether the project is on the current physical-backup process. |
| Connection strategy | Workload types, direct versus pooler, mode, driver, pool size, prepared-statement setting, SSL. |
| Backups | Plan, daily retention, PITR enabled or not, last restore test, and where an off-site logical dump lives. |
| Secrets | Which secrets Edge Functions and CI read; where they are stored; when they were last rotated. |
| Observability | Logs, metrics, advisors, slow-query views, and the deploy marker convention. |
| Change context | Freeze window, approver, rollback target, data-loss boundary and acceptance evidence. |

## Workflow

1. **Name the environment.** Record project ref, environment and approver. Read `supabase projects list` or the dashboard URL rather than trusting a saved connection string.
2. **Confirm the toolchain.** CLI version, container runtime and Node version (Node 20+ is documented for the npm/npx CLI). A CLI upgrade can change flags and local image versions.
3. **Bring up the local stack safely.** `supabase init` then `supabase start`. On an untrusted network, bind to localhost with a separate Docker network. Never expose the local stack publicly.
4. **Protect local data.** Before `supabase stop --no-backup` or a CLI upgrade that deletes volumes, save schema as a migration (`supabase db diff -f`) and data to `supabase/seed.sql` (`supabase db dump --data-only`).
5. **Choose the connection path by workload.** Frontend uses the Data API. Serverless and edge use the shared pooler in transaction mode. Persistent backends use direct or session mode. Migrations, dumps and replication use a direct connection.
6. **Size the client pool.** In serverless, create the client once at module scope, set the pool to 1 unless measurements show contention, disable prepared statements in transaction mode, and set SSL to `require` (or verify-full with the root certificate).
7. **Plan the deploy.** Local reset and tests pass, migration list matches, types are current, and functions build. Use a dry run where the command supports it.
8. **Push deliberately.** The user runs `supabase db push --remote`, `supabase functions deploy`, and dashboard changes. One deployer at a time. Record the timestamp or deploy marker.
9. **Observe after deploy.** Check logs, advisors, error rates, connection counts and the affected feature. Compare against the deploy marker.
10. **Roll back by plan.** Prefer a forward corrective migration. Use a backup or PITR restore only when data loss is acceptable and the project can be offline. Never restore over production without explicit approval.
11. **Report.** State versions, target, commands run and output, checks passed, what was not verified, and the rollback status.

## Correctness, security and operations

**Correctness**

- `supabase stop` keeps data; `--no-backup` deletes volumes. `--all` with `--no-backup` deletes every local project.
- Local defaults (Studio 54323, API 54321, DB 54322) collide when several projects run at once; use separate stacks or ports.
- A pooler is not a database: transaction mode returns the connection after each transaction, so session state, `with hold` cursors and `listen`/`notify` do not survive.
- `db push` applies migrations in timestamp order. Concurrent pushes can conflict.
- A backup is not a restore until it has been restored somewhere.

**Security**

- Never print database passwords, keys, JWTs or secrets. Record names only.
- Project secrets live in the secrets manager (`supabase secrets set`) or the CI secret store, never in the repository or a client bundle.
- The secret/service_role key bypasses RLS. Rotate if exposed.
- Restrict network access; use SSL with verification where possible.
- Backups do not store passwords for custom roles; a restore requires resetting them.
- Deleting a project irreversibly deletes its data and backups, including S3-stored backups.

**Operations**

- Daily backups are documented for Pro, Team and Enterprise; retention differs by plan. Free projects should export logical dumps regularly and keep them off-site.
- PITR is an add-on with a documented WAL interval and an RPO measured in minutes, not zero. It replaces daily backups while enabled.
- Database backups contain Storage metadata, not the objects. A restore does not bring back deleted files.
- Restore replaces the current database state and makes the project unavailable for a period that grows with size. Restore to a new project when the current data must be preserved.
- Drop subscriptions and replication slots before restoring, except the slot Realtime uses.
- Do not quote prices, limits or default pool sizes that were not confirmed on the current page.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Docker missing or unhealthy | `supabase start` fails | Start the runtime; in a sandbox without it, report the blocker and use hosted read-only discovery |
| Port conflict | Stack starts partially or wrong project | `supabase status`; stop other stacks or change ports |
| Data volume reset | Local tables or rows gone | Restore from the saved migration and seed; check `--no-backup` usage |
| Wrong project targeted | Hosted change in the wrong project | Stop, record the ref, assess, require confirmation before cleanup |
| Migration history mismatch | `db push` refuses | Compare `migration list --remote`; repair only when the schema is correct |
| Connection exhaustion | Intermittent `too many connections` | Reduce per-instance pool, use transaction mode, reuse the client, inspect active connections |
| Prepared statement error | `prepared statement already exists` | Disable prepares in transaction mode |
| `CONNECT_TIMEOUT` or hangs | Stale pooled socket in a frozen runtime | Reuse module-scope client; follow the serverless driver guide |
| Backup restore surprise | Files missing or roles unusable | Storage is separate; reset custom role passwords; restore to a new project first |
| Secret missing | Function fails only on hosted | Set the secret and redeploy or restart as required |

When blocked, report environment, target, command, error, what was ruled out, remaining risk and what access would unblock it. Never report an unrun deploy, backup or restore as successful.

## Verification and completion criteria

- `supabase --version`, `supabase status` and a healthy local reset.
- `supabase migration list --remote` before any push.
- `supabase db lint`, `supabase db advisors` and the relevant `supabase inspect db` views.
- A connection test from the real workload type (serverless, persistent, edge) with the intended mode.
- A documented backup inventory and, where possible, a restore drill to a non-production project.
- Function logs for a deployed Edge Function.

Complete when:

1. Environment, project ref, CLI version and Postgres version are recorded.
2. The local stack is reproducible or the reason it cannot run is stated.
3. The connection strategy per workload is justified and prepared-statement behavior is correct.
4. Backup coverage, retention, PITR status and off-site copy are known.
5. Secrets are stored outside the repository and their names are documented.
6. Post-deploy health checks were observed, not assumed.
7. A rollback path and data-loss boundary are stated.
8. Anything not verified is reported as such.

## Related first-party skills

- `supabase` — family discovery and selection.
- `supabase-database` — migrations, policies and types that operations deploys.
- `supabase-auth-storage` — auth, session and Storage changes.
- `postgresql-operations`, `postgresql-concurrency` — Postgres maintenance, connections and locks.
- `devops`, `devops-deployment`, `devops-environments`, `devops-release` — pipelines, environment separation and release process.
- `reliability`, `reliability-incident-response`, `reliability-rollback` — incident command and rollback strategy.
- `security-secrets` — secret storage and rotation.
- `observability` and `observability-logging` — signals and log design beyond Supabase's own.
- `terraform` if Supabase-adjacent infrastructure is managed as code.

Load only what the task needs. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. The catalog lists no external recommendation for this capability. Supabase CLI, platform and Postgres documentation for the installed versions is authoritative; this skill and its references are the first-party fallback. Any external deployment action or backup tool must be reviewed, pinned and license-checked before use.

## Sources

Opened 2026-12-08. Re-check against the installed CLI and the project's plan.

- Supabase, *Local Development & CLI* and *CLI getting started* — stack, ports, install methods, Node requirement, version channels, telemetry. https://supabase.com/docs/guides/local-development and https://supabase.com/docs/guides/local-development/cli/getting-started
- Supabase, *CLI reference* — `start`, `stop`, `status`, `db`, `migration`, `functions`, `secrets`, `backups`, `inspect`. https://supabase.com/docs/reference/cli/introduction
- Supabase, *Connect to your database* — direct, pooler modes, client pool and prepared-statement settings, SSL. https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase, *Database Backups* — daily backups by plan, PITR, exclusions, restoration. https://supabase.com/docs/guides/platform/backups
- Supabase, *Deploy database migrations* — migration workflow and history. https://supabase.com/docs/guides/deployment/database-migrations
- Supabase, *Edge Functions* — Deno runtime, local serving, secrets, Postgres connection guidance. https://supabase.com/docs/guides/functions
- Supabase, *Postgres Changes* — Realtime slot and publication notes relevant to restore. https://supabase.com/docs/guides/realtime/postgres-changes
- Supabase CLI 3.5.0 on npm at check time. https://registry.npmjs.org/supabase/latest

## Reference map

| File | Load when |
|---|---|
| [CLI and local stack](references/cli-and-local-stack.md) | You are setting up, upgrading, troubleshooting or resetting the local environment. |
| [Backups and recovery](references/backups-and-recovery.md) | You are planning backups, PITR, an off-site dump or a restore. |
| [Pooling, secrets and observability](references/pooling-secrets-and-observability.md) | You must choose a connection path, size a pool, manage secrets or check health. |
| [Sources](references/sources.md) | You need the dated source register and version caveats. |
