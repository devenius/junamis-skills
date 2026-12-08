# Failure modes

Diagnose by layer. Supabase errors often point at the last hop, not the first cause.

## Local versus hosted

| Symptom | Check | Recovery |
|---|---|---|
| Works locally, fails hosted | Postgres version, extensions, applied migrations, environment variables, keys | Diff `supabase migration list --remote`; compare config; reproduce against the correct project |
| Hosted works, fails locally | Local stack unhealthy, stale volumes | `supabase status`; stop and restart; `db reset` for schema |
| `db push` history mismatch | Remote migration table versus local files | `migration list --remote`; `migration repair --status applied|reverted` only when the schema is known correct |

`supabase stop --no-backup` deletes local data volumes. Save schema changes as a migration and data to `seed.sql` first.

## Data API and RLS

| Symptom | Check | Recovery |
|---|---|---|
| Empty result, no error | RLS enabled with no matching policy; wrong role | Inspect policies for the operation and `to` role; test as the role |
| `42501` | Missing table grant, not a policy | `has_table_privilege`; grant only the needed operations |
| Works with secret key, not user key | Policy uses `auth.uid()` incorrectly, or a missing `select` policy blocks update | Add per-operation policies; verify claims |
| `42P17` infinite recursion | Policies read each other's tables | Break the cycle with a security definer function or a redesigned policy |
| Slow reads | Policy filter column unindexed; helper not wrapped in `select` | Add indexes; `(select auth.uid())`; inspect `explain analyze` |

A table in an exposed schema without RLS is open to any role with a grant. Enable RLS, revoke broad grants, then add policies.

## Auth and Storage

| Symptom | Check | Recovery |
|---|---|---|
| Login loop or random logout | Cookie strategy, SSR client creation, JWT expiry, refresh token reuse | Use the framework SSR pattern; one client per request; check clock skew |
| `user_metadata` drives access | Metadata is user-writable | Move authorization data to `app_metadata` or a server table |
| Upload denied | No `insert` policy on `storage.objects` | Add a scoped policy; `upsert` also needs `select` and `update` |
| Signed URL leaks access | URL holder bypasses policy until expiry | Short expiry; treat the URL as a credential |
| Public bucket lists everything | Broad `select` policy on a public bucket | Remove it; downloads by URL need no policy |

## Realtime and Functions

| Symptom | Check | Recovery |
|---|---|---|
| No change events | Table not in `supabase_realtime`, no select grant/policy | Add publication, grant, policy |
| `old` record empty | Replica identity not `full` | `alter table ... replica identity full`; note DELETE is not RLS-filtered |
| Function works locally, fails hosted | Secrets, JWT verification, dependencies | Set secrets; check invocation auth; read logs |
| Cold starts or pooled exhaustion | Per-invocation connection creation; pool too large | Reuse a module-scope client; pool size 1 in serverless |

## Reporting

When blocked, state: project and environment, the layer ruled out, the evidence, what could not be inspected, the remaining risk, and the access or decision needed to proceed. Never report an unrun command as passed.
