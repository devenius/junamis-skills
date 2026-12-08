---
name: supabase
description: "Establish how a Supabase project is discovered, run and composed before choosing a capability: local CLI versus hosted project, Postgres and Data API surface, Auth and Storage wiring, Realtime and Edge Functions, and client libraries. Use for broad Supabase work, cross-capability changes, project discovery and selecting among supabase-database, supabase-auth-storage and supabase-operations. Does not replace Postgres internals, auth protocol or deployment skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: supabase
  category: data-persistence
  kind: framework
---

# Supabase

Supabase is a Postgres platform with Auth, Storage, Realtime, Edge Functions and a Data API layered over one database. Most incidents come from treating those pieces as independent products: a client key is trusted more than it should be, a table is exposed without Row Level Security, or a migration is applied to the wrong environment. This family establishes the project facts first, then routes the work to one capability.

## Purpose and activation

Outcome: a named Supabase project whose environment, CLI version, database version, API surface, auth model, storage model, realtime publications and function runtime are recorded, with one owning capability selected from evidence.

Activate for:

- "Review our Supabase setup end to end before launch."
- "We are adding a feature that touches a table, its RLS policy, an Auth flow and a Storage bucket; decide what owns which part."
- "The app works locally but not on the hosted project" when environment or configuration differences are suspected.
- "Which Supabase skill applies?" when the concern is not yet narrowed.
- A question about project discovery, local versus hosted behavior, client library choice, or how the Supabase services fit together.

This family owns framework-level reasoning and child selection. It does not re-teach a child's procedure.

## When not to use

- **Schema, migrations, RLS policy bodies, functions/triggers, realtime publication or generated types are the task.** Use `supabase-database`.
- **Auth flows, JWT claims, sessions, Storage buckets or object policies are the task.** Use `supabase-auth-storage`.
- **CLI workflow, local stack, backups, pooling, secrets, observability or rollback are the task.** Use `supabase-operations`.
- **The question is generic Postgres planning, indexing, locking or vacuum.** Use `postgresql` and its children; Supabase consumes Postgres, it does not redefine it.
- **The question is an OAuth/OIDC message flow, passkeys, MFA design or a non-Supabase IdP.** Use `authentication` and its children.
- **The question is browser rendering, routing or form state.** Use `frontend` and its children.
- **The question is deployment pipelines, environments or release process.** Use `devops` and its children.
- **You are asked to run a destructive or production command without approval.** Stop at a reviewed plan and name the exact command the user may run.

## Project discovery

Discovery is read-only and comes before any recommendation. Record what was inspected, what the user reported, and what remains unknown.

| Area | What to establish |
|---|---|
| Environment | Local stack, hosted project, preview branch or self-hosted; project ref and organization. Never assume a familiar URL is the right project. |
| Tooling | Supabase CLI version (`supabase --version`), how it is installed (global or project dev dependency), container runtime, and Node version when run through `npx`. |
| Database | Postgres major version, extensions, schemas exposed through the Data API, and whether direct, pooled or Data API access is used. |
| API keys | Which key types are in play: publishable/anon, secret/service_role, or a newer secret key. Record names only, never values. |
| Auth | Providers enabled, JWT expiry, session settings, whether SSR cookies or client storage is used, and which framework adapter is installed. |
| Storage | Buckets, public/private access model, upload restrictions, and whether `storage.objects` policies exist. |
| Realtime | Which tables are in the `supabase_realtime` publication, whether RLS applies, and broadcast/presence usage. |
| Edge Functions | Functions deployed, their JWT verification settings, secrets they read, and the runtime. |
| Client libraries | `supabase-js`, `@supabase/ssr`, Dart, Swift, Python, C# or Kotlin client and version; whether server and browser clients differ. |
| Change context | Environment, freeze window, approver, rollback target, data-loss boundary and acceptance evidence. |

If the project cannot be reached, work from repository files and reported versions, and mark every live-state claim as inferred.

## Workflow

1. **Freeze project identity.** Record environment, project ref, CLI version, database version and the client libraries in use. A local result is not a hosted result.
2. **Establish access paths.** List the Data API, direct connection, pooler modes and any server-side key usage. Note which path each workload uses.
3. **Map the security surface.** For every exposed table and bucket, record RLS state, grants, policies and whether a secret key reaches a client.
4. **Read the local project state.** Inspect `supabase/config.jsonc` (or `config.toml`), `supabase/migrations`, `supabase/tests`, `supabase/functions` and the seed file. Do not infer hosted state from them.
5. **Classify the concern.** Separate database, auth/storage, and operations evidence. Name the evidence, not only the symptom.
6. **Select one capability.** Use the table below. Add a second only when evidence crosses the boundary, and state the sequence.
7. **Define the change boundary.** Name the project, schema, tables, buckets, functions and configuration in scope, and what must not change.
8. **Plan verification before change.** Choose the project-native check: a migration plus `supabase db reset`, a pgTAP test, a type generation diff, a policy test, or a function invocation.
9. **Plan rollback.** State the restore point, migration reversal, storage/object considerations and the data-loss boundary.
10. **Hand off execution.** The user runs `supabase db push`, `supabase functions deploy`, dashboard changes and any production command. Do not claim one ran unless its output was observed.
11. **Verify by evidence.** Ask for command output, test results, policy assertions and a real request through the affected path.
12. **Report.** Return project identity, versions, selected child, evidence, checks actually run, rollback plan and remaining risk.

### Platform model

| Model | What it means | Where the detail goes |
|---|---|---|
| Postgres is the source of truth | Auth users, Storage metadata and your data live in Postgres schemas; RLS and grants are enforced there. | `supabase-database` for policy bodies; `supabase-auth-storage` for auth/storage wiring. |
| Two keys, two trust levels | Publishable/anon keys are client-safe only with correct RLS; secret/service_role keys bypass RLS and stay server-side. | `supabase-auth-storage` for JWT and key behavior; `supabase-database` for grants. |
| Data API is a second entry point | REST and GraphQL requests run as Postgres roles (`anon`, `authenticated`) under RLS. | `supabase-database`. |
| Local mirrors hosted | The CLI runs the stack in containers with local keys; config drift and migration history are common causes of "works locally". | `supabase-operations`. |
| Services share one database | Realtime, Storage and Auth all interact with RLS, connections and backups. | Each child, plus `postgresql` for database internals. |

### Choosing a child

| Child | Load when | Keep out when |
|---|---|---|
| `supabase-database` | Schema design, migrations, RLS policy bodies, grants, functions/triggers, realtime publication or generated types are the task. | The question is how a client authenticates or how files are stored. |
| `supabase-auth-storage` | Auth flows, JWT claims, session handling, SSR versus client clients, Storage buckets or object policies are the task. | The policy being edited is a database table policy unrelated to auth or storage. |
| `supabase-operations` | CLI workflow, local stack, backups, connection pooling, secrets, observability or rollback is the task. | The work is a schema or auth change that operations only deploys. |

If evidence spans two children, state the order. A schema change normally precedes auth/storage policy review, which precedes deployment and rollback planning.

## Correctness, security and operations

**Correctness**

- Local and hosted projects differ in keys, extensions, Postgres version and applied migrations. Verify which environment a claim applies to.
- The Data API maps requests to `anon` or `authenticated`; a policy is only one of two checks. Missing grants fail with `42501` before a policy runs.
- Generated types reflect a schema at a moment in time. After a migration, regenerate and diff before trusting TypeScript.
- Realtime delivers only rows the subscriber's role can read; a policy that hides rows also hides their events.

**Security**

- Never print key values, JWTs, database passwords or function secrets. Record names and metadata only.
- A table in an exposed schema without RLS is readable and writable by any role with a grant. Treat that as a finding, not a default.
- The secret/service_role key bypasses RLS. Its presence in browser code, a bundle, a log or a repository is an incident.
- `user_metadata` is user-modifiable and must not drive authorization. Use `app_metadata` or a server-controlled table.
- Discovery is read-only. Do not widen permissions to inspect a project.

**Performance and operations**

- Every policy filter column needs an index, and helper calls should be wrapped in `select` to be cached per statement.
- Connection strategy matters: serverless and edge workloads need pooling and often transaction mode with prepared statements disabled.
- Record the deploy marker and keep the previous known-good revision visible until verification passes.
- Do not quote limits, prices, defaults or performance numbers that were not confirmed on the current official page or measured here.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong project or environment | A valid command changes the wrong hosted project | Stop, record the resolved project ref, assess what changed, and require explicit confirmation before cleanup |
| Exposed table | Data readable or writable without a policy | Enable RLS, revoke broad grants, add per-operation policies, test with pgTAP |
| Secret key leaked | Any client can bypass RLS | Treat as disclosed: rotate the key first, then remove it from code, bundles and logs |
| Migration drift | `db push` reports history mismatch | Compare `migration list --remote`, repair the history only when the schema is known correct |
| Auth/session mismatch | Works on one client, loops or logs out on another | Hand to `supabase-auth-storage`; inspect cookie/storage strategy and JWT expiry |
| Pool exhaustion | Intermittent connection errors under load | Hand to `supabase-operations`; review pooler mode and per-instance pool size |
| Realtime silence | Subscribed but no events arrive | Check publication membership, select grant and RLS policy; `DELETE` is not RLS-filtered |
| Function deploy surprise | Local function works, hosted one fails | Check secrets, JWT verification setting and dependencies |

When blocked, report the project, environment, what could not be inspected, why, the risk that remains, and which access or decision would unblock it. Never present an unrun command or test as passed.

## Verification and completion criteria

Read-only checks, run only with permission:

- `supabase --version` and `supabase status` — CLI version and local stack state.
- `supabase migration list --remote` — local versus remote migration history.
- `supabase db lint` and `supabase db advisors` — schema and security findings on the target database.
- `supabase gen types --lang typescript` (with the correct target) and a diff against the committed types.
- `supabase test db` for authored pgTAP policy tests.

Complete when:

1. Project identity, environment, CLI version, database version and client libraries are recorded or explicitly unknown.
2. The Data API, direct and pooled access paths in use are listed.
3. RLS, grants, buckets, auth configuration and realtime publication state are recorded or marked unverified.
4. One child is selected with evidence, or the cross-child sequence is justified.
5. The change boundary, verification method, rollback and data-loss boundary are stated.
6. Checks actually run are distinguished from inferred claims.
7. The pending production command is named and left to the user.
8. Residual risk and the accepting owner are stated.

## Related first-party skills

- Children: `supabase-database`, `supabase-auth-storage`, `supabase-operations` — select by the table above; do not load all three.
- `postgresql`, `postgresql-schema`, `postgresql-security`, `postgresql-operations` — Postgres modeling, indexing, roles, locking and maintenance beneath Supabase.
- `authentication`, `authentication-authorization`, `authentication-sessions`, `authentication-oauth-oidc` — identity contract, authorization model, session and OAuth/OIDC protocols.
- `object-storage` (planned) — bucket and object design beyond Supabase's Storage implementation.
- `realtime` (planned) — realtime architecture, subscriptions and fan-out beyond Supabase Realtime.
- `frontend`, `frontend-data-fetching`, `frontend-security` — client rendering, data access and browser security.
- `devops`, `devops-deployment`, `devops-environments` — delivery, environment separation and release verification.
- `security`, `security-secrets` — threat framing and secret lifecycle.

Load only the skill that owns the next layer. If a related skill is unavailable, apply this skill's method, state the gap, and do not invent its procedure.

## External recommendations

`supabase-platform` (applies to `supabase`, `authentication`, `nextjs-authentication`; upstream status verified) is an optional external recommendation for Supabase platform guidance. It is disabled by default and never bundled or copied. This skill and its references are the first-party fallback; consult it only with explicit opt-in and the repository's external-skill policy.

## Sources

Opened 2026-12-08 unless stated otherwise. Service behavior changes; re-check against the project's own versions.

- Supabase, *Local Development & CLI* — CLI install, local stack, ports and `init`/`start`/`stop`. https://supabase.com/docs/guides/local-development
- Supabase, *Supabase CLI* getting started — install methods, Node requirement, version channels and telemetry. https://supabase.com/docs/guides/local-development/cli/getting-started
- Supabase, *Supabase CLI reference* — global flags and command surface for `init`, `start`, `status`, `db`, `migration`, `gen`, `functions`, `secrets`. https://supabase.com/docs/reference/cli/introduction
- Supabase, *Connect to your database* — direct, shared pooler session/transaction and dedicated pooler selection. https://supabase.com/docs/guides/database/connecting-to-postgres
- Supabase, *Row Level Security* — grants versus policies, per-operation policies, helper functions and tests. https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase, *Storage access control* and *Storage buckets* — object and bucket policies, public versus private access. https://supabase.com/docs/guides/storage/security/access-control and https://supabase.com/docs/guides/storage/buckets/fundamentals
- Supabase, *Server-Side Rendering* and *User sessions* — SSR cookie clients, JWT/refresh behavior. https://supabase.com/docs/guides/auth/server-side/overview and https://supabase.com/docs/guides/auth/sessions
- Supabase, *Realtime* and *Postgres Changes* — broadcast/presence/changes and publication requirements. https://supabase.com/docs/guides/realtime and https://supabase.com/docs/guides/realtime/postgres-changes
- Supabase, *Edge Functions* — Deno-based runtime, local serving, secrets and Postgres connection guidance. https://supabase.com/docs/guides/functions
- Supabase, *Database Backups* — daily backups, PITR and what is excluded. https://supabase.com/docs/guides/platform/backups
- Supabase, *Deploy database migrations* and *Generating TypeScript types* — CLI migration workflow and type generation. https://supabase.com/docs/guides/deployment/database-migrations and https://supabase.com/docs/guides/api/rest/generating-types
- Supabase CLI 3.5.0 — current npm release at check time, read from https://registry.npmjs.org/supabase/latest. The CLI docs describe v3 behavior and v4 deprecations; confirm with `supabase --version`.

## Reference map

| File | Load when |
|---|---|
| [Selection and discovery](references/selection-and-discovery.md) | You must decide which Supabase capability owns a task or establish project facts before advising. |
| [Platform model](references/platform-model.md) | You need how the services, keys, schemas and access paths fit together. |
| [Failure modes](references/failure-modes.md) | The project behaves unexpectedly and you must separate environment, policy, auth, storage, realtime and connection causes. |
| [Sources](references/sources.md) | You need the dated source register and the rule for re-checking a version-specific claim. |
