---
name: supabase-database
description: "Design and review the Supabase Postgres layer: schema changes, CLI migrations and history, Row Level Security policies and grants, security definer functions and triggers, Realtime publication, and generated TypeScript types. Use for table or policy work, migration drift, recursive policies, realtime not firing and type mismatches. Defers generic Postgres internals to postgresql and auth/storage wiring to supabase-auth-storage."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: supabase
  category: data-persistence
  kind: capability
---

# Supabase Database

The database is the part of Supabase that survives every dashboard, client library and service change. Migrations define it, grants and RLS guard it, functions and triggers run inside it, Realtime reads it, and generated types describe it. This skill keeps those in one coherent, tested change.

## Purpose and activation

Outcome: a schema and policy change that is captured in a migration, applied and tested locally, type-checked, and safe to push to a named remote project.

Activate for:

- Creating or altering tables, columns, indexes, constraints, enums or views.
- Writing or reviewing RLS policies, grants or `security definer` functions.
- "The migration history is out of sync", "db push fails", or "the dashboard change was never captured."
- "Realtime does not fire for this table."
- "The generated TypeScript types are wrong or stale."
- Designing multi-tenant or shared-row access where policies read other tables.
- Reviewing a trigger that touches `auth` or `storage` metadata.

## When not to use

- **The change is auth flows, sessions, buckets or storage object policies.** Use `supabase-auth-storage`.
- **The task is CLI setup, local stack, backups, pooling, secrets or rollback.** Use `supabase-operations`.
- **The question is generic Postgres planning, locking, vacuum, indexing theory or transaction isolation.** Use `postgresql` and its children.
- **The task is application-level authorization outside the database.** Use `authentication-authorization`.
- **The task is the client data-fetching layer.** Use `frontend-data-fetching` or the framework skill.
- **You are asked to run SQL against production, drop data or rewrite migration history without approval.** Stop at a reviewed plan.

## Project discovery

| Area | What to establish |
|---|---|
| Project | Ref, environment, Postgres major version, and whether the local stack is running. |
| CLI | `supabase --version`, config format (`config.jsonc` or `config.toml`), and how the command is run. |
| Migrations | Files in `supabase/migrations`, local versus remote history (`supabase migration list --remote`), and the diff engine in use. |
| Schemas | Which schemas are exposed through the Data API; where app tables, private helpers and extensions live. |
| Grants | Table and schema privileges for `anon`, `authenticated` and `service_role`. |
| RLS | Which tables have RLS enabled, which policies exist per operation and role, and any `force row level security`. |
| Functions and triggers | `security definer` functions, their `search_path`, owner, execute grants, and triggers on app, `auth` or `storage` schemas. |
| Realtime | `supabase_realtime` publication membership and replica identity. |
| Types | Where generated types live, how they are generated, and the last diff. |
| Tests | pgTAP files under `supabase/tests` and how they run. |
| Change context | Environment, approval, rollback and data-loss boundary. |

## Workflow

1. **Freeze the target.** Record project ref, environment, Postgres version and CLI version. Never run a hosted command against an unnamed project.
2. **Read the actual state.** Compare local migrations with remote history. A dashboard edit on the remote project bypasses history and will make `db push` fail later.
3. **Model the schema change.** Write the smallest SQL that satisfies the requirement: columns, constraints, indexes and comments. Prefer additive, reversible changes; name the destructive ones.
4. **Set grants and RLS together.** In the same migration, enable RLS, revoke broad default grants, and grant only the operations each role needs. Policies without grants, or grants without policies, are both incomplete.
5. **Write per-operation policies.** `select`/`update`/`delete` use `using`; `insert` uses `with check`; `update` uses both. Name the role. Index the filter columns.
6. **Avoid recursion and privilege traps.** Prefer a direct column check. If a policy must read another protected table, use a `security definer` function in a private schema with `set search_path = ''` and schema-qualified names, and revoke execute from public.
7. **Capture the migration.** `supabase migration new <name>` for authored SQL, or `supabase db diff -f <name>` for changes made in the local dashboard. Never edit the remote directly.
8. **Apply and test locally.** `supabase db reset` replays migrations and seed. Write pgTAP tests for allowed and denied operations for each role. `supabase test db`.
9. **Regenerate types.** `supabase gen types` against the correct target, then diff the committed file.
10. **Plan Realtime.** If the table is subscribed, add it to the publication, ensure select grant and policy, and set replica identity when old records or filtered deletes are needed. Remember that DELETE is not RLS-filtered.
11. **Review the push.** Confirm the pending set with `supabase migration list --remote`, then have the user run `supabase db push --remote`. One deployer at a time; migrations apply in timestamp order.
12. **Verify and report.** Show test output, type diff, migration list and the applied result. Report what was not checked and the rollback.

## Correctness, security and operations

**Correctness**

- A migration is the only durable record. Dashboard edits to a remote database drift from history.
- Policies are implicit `WHERE` clauses. Test the rows returned, not only that a query did not error.
- `lives_ok` is not proof of an allowed write; it passes when zero rows matched. Use `returning` and assert the value.
- A denied `using` clause returns zero rows silently; a missing grant or `with check` violation raises `42501`. Assert the right one.
- `update` needs a matching `select` policy.
- Views bypass RLS by default; use `security_invoker = true` on Postgres 15+ or keep them unexposed.
- Generated types follow the schema; stale types produce false confidence, not runtime safety.

**Security**

- Enable RLS on every table in an exposed schema and revoke default grants from `anon` and `authenticated`.
- Never authorize from `user_metadata`; it is user-writable.
- A `security definer` function in an exposed schema is callable through the Data API with the owner's privileges.
- Always pin `search_path` on `security definer` functions.
- The `service_role`/secret key bypasses RLS; it must not appear in a client.
- Review triggers on `auth.users` and `storage.objects`: they run with elevated privileges and are easy to misuse.
- Test with synthetic users and data. Never use production credentials or traffic.

**Operations**

- Destructive migrations (drop column, table, type change, backfill) need a backup, a data-loss boundary and an explicit approval.
- Large backfills and index creation can lock or load the database. Use the documented online/concurrent options where supported and split into steps.
- Keep the previous migration state recoverable; know whether rollback is a new forward migration or a restore.
- Do not quote a Postgres limit, default or extension availability without checking the project's version.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Migration drift | `db push` says history mismatch | `migration list --remote`; pull or repair only after confirming the schema |
| Direct remote edit | Local migrations do not match remote | `supabase db pull --remote`, commit the captured migration, then follow the workflow |
| RLS open | Data readable without a policy | Enable RLS, revoke grants, add policies, test |
| `42501` | Permission denied before policy | Fix grants, not the policy |
| Recursive policy | `42P17` on query | Break the cycle with a private security definer function or a simpler check |
| Policy slow | Sequential scan with `Rows Removed by Filter` | Index the filter column; wrap helpers in `select`; avoid joins in the policy |
| Realtime silent | No events | Publication membership, select grant and policy, replica identity |
| Type mismatch | TypeScript says nullable or missing | Regenerate after the migration and commit the diff |
| Destructive push | Drop or rewrite planned | Stop; require backup and approval; prefer a forward-compatible migration |

When blocked, report project, migration name, SQL, error, tests run and remaining risk. Never claim a migration or test passed without output.

## Verification and completion criteria

- `supabase migration list --remote` for local/remote alignment.
- `supabase db reset` for a clean replay.
- `supabase test db` for pgTAP policy tests, with allowed and denied cases.
- `supabase db lint` and `supabase db advisors` for schema and security findings.
- `supabase gen types` diff against the committed types.
- A real query through the Data API as each role, or a documented reason it was not possible.

Complete when:

1. The migration file exists and replays cleanly.
2. Grants and RLS were changed together and every exposed table has RLS.
3. Policies are per operation and role, with filter columns indexed.
4. Tests cover allowed and denied paths for `anon` and `authenticated`.
5. Realtime publication and replica identity are addressed if subscribed.
6. Types are regenerated and the diff reviewed.
7. The remote push is either done with observed output or named as pending.
8. Rollback and residual risk are stated.

## Related first-party skills

- `supabase` — family discovery and selection.
- `supabase-auth-storage` — auth claims, sessions and Storage object policies.
- `supabase-operations` — CLI, local stack, backups, pooling and rollback.
- `postgresql`, `postgresql-schema`, `postgresql-queries`, `postgresql-security`, `postgresql-concurrency`, `postgresql-operations` — Postgres modeling, plans, roles, locks and maintenance.
- `database-migrations` and `database-security` — migration strategy and database security beyond Supabase.
- `authentication-authorization` — authorization design that RLS implements.
- `realtime` (planned) — realtime architecture beyond Postgres Changes.
- `frontend-data-fetching` — the client that consumes generated types and the Data API.

Load only what the task needs. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. The catalog lists no external recommendation for this capability. Supabase Postgres, RLS and CLI documentation for the installed versions is authoritative; this skill and its references are the first-party fallback. Any external migration tool, policy template or SQL helper must be reviewed, pinned and license-checked before use.

## Sources

Opened 2026-12-08. Re-check against the project's Postgres and CLI versions.

- Supabase, *Row Level Security* — grants versus policies, per-operation policies, helpers, recursion, definer functions, pgTAP. https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase, *RLS performance* — diagnosing policy cost, indexes, `select` wrapping, join avoidance. https://supabase.com/docs/guides/database/postgres/row-level-security-performance
- Supabase, *Deploy database migrations* — CLI workflow, history table, team rules, repair. https://supabase.com/docs/guides/deployment/database-migrations
- Supabase, *Generating TypeScript types* — `gen types` for local, remote and self-hosted. https://supabase.com/docs/guides/api/rest/generating-types
- Supabase, *Postgres Changes* — publication, grants, RLS, replica identity, delete behavior, scaling. https://supabase.com/docs/guides/realtime/postgres-changes
- Supabase, *Realtime* — broadcast, presence and Postgres Changes. https://supabase.com/docs/guides/realtime
- Supabase, *Connect to your database* — direct and pooled connections for migrations and dumps. https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase CLI reference — `migration`, `db`, `gen`, `test` commands. https://supabase.com/docs/reference/cli/introduction
- Supabase CLI 3.5.0 on npm at check time. https://registry.npmjs.org/supabase/latest

## Reference map

| File | Load when |
|---|---|
| [Schema and migrations](references/schema-and-migrations.md) | You are authoring a migration, resolving history drift or generating types. |
| [RLS policies](references/rls-policies.md) | You are writing grants, policy bodies, definer functions or policy tests. |
| [Functions, triggers and Realtime](references/functions-triggers-and-realtime.md) | You add triggers, security definer functions or a Realtime subscription. |
| [Failure modes](references/failure-modes.md) | A migration, policy, realtime subscription or type generation misbehaves. |
| [Sources](references/sources.md) | You need the dated source register and version caveats. |
