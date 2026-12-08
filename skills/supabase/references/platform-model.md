# Platform model

Supabase is one Postgres database plus services that read and write it. This file explains the pieces well enough to route work; the children own the procedures.

## The pieces

| Piece | Role | Shared dependency |
|---|---|---|
| Postgres | Source of truth for app data, Auth users/sessions, Storage metadata and Realtime publication. | Everything |
| Data API (PostgREST, GraphQL) | HTTP access as `anon` or `authenticated` roles, filtered by grants and RLS. | RLS and grants |
| Auth (GoTrue) | Issues JWTs and refresh tokens; stores users and sessions in `auth`. | JWT claims used by RLS |
| Storage | Object buckets with metadata in `storage`; file operations authorized by policies on `storage.objects`. | RLS and the user JWT |
| Realtime | Broadcast, Presence and Postgres Changes; sends rows the subscriber may read. | Publication and RLS |
| Edge Functions | Deno-compatible TypeScript runtime; reads secrets and calls Supabase or third-party APIs. | Postgres via pooler |
| CLI | Runs the local stack, applies migrations, generates types, deploys functions and manages projects. | All of the above |

## Keys and roles

- A **publishable/anon** key identifies a client but carries no privilege by itself. It is safe only when RLS and grants are correct.
- A **secret/service_role** key maps to a role that bypasses RLS. It belongs on a trusted server, never in a browser bundle, mobile app, log or repository.
- The Data API request runs as `anon` when unauthenticated and `authenticated` when it carries a user JWT. Policies can name either role.
- An **anonymous user** is different from the `anon` role: it is a signed-in user and runs as `authenticated`, with `is_anonymous` in the JWT.
- A secret key bypasses RLS only when the request carries no user access token. A user token still enforces that user's policies.

## Access paths

| Path | Typical use | Caveat |
|---|---|---|
| Data API | Frontend and client libraries | Requires RLS; not a general SQL interface |
| Direct connection | Persistent backend, migrations, `pg_dump`, replication | IPv6 unless the IPv4 add-on is present |
| Shared pooler, session mode | IPv4-only backend, BI tools | Session state works; still shared |
| Shared pooler, transaction mode | Serverless and edge functions | No prepared statements, cross-transaction cursors, session state or pipelining |
| Dedicated pooler | High-load Pro+ workloads | Transaction mode only; supports prepared statements on recent PgBouncer |

## Environment model

- Local: containers started by the CLI, local keys in `supabase status`, Studio on 54323, API on 54321, database on 54322 (defaults).
- Hosted: project in the dashboard, managed backups, real keys, real network restrictions.
- Preview branches: separate database with its own migrations.

Config drift, a different extension set, a different Postgres version, and unapplied migrations explain most "works locally" reports. Compare those before touching application code.
