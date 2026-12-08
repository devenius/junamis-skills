# Pooling, secrets and observability

## Choose a connection path

| Workload | Use | Reason |
|---|---|---|
| Frontend | Data API | No Postgres client; requires RLS |
| Serverless / edge function | Shared pooler, transaction mode | Many short-lived connections |
| Persistent backend, IPv6 or IPv4 add-on | Direct connection | No pooler in the path |
| Persistent backend, IPv4-only | Shared pooler, session mode | Pooler is IPv4 |
| BI tool / GUI | Shared pooler, session mode | Prepared statements and session state |
| High-load Pro+ | Dedicated pooler | Same machine as the database |
| Migrations, `pg_dump`, replication | Direct connection | Single session, native tooling |

Host and port come from the dashboard Connect dialog. The pooler host cannot be composed from the region, and the pooled username is `postgres.[PROJECT-REF]`.

## Client settings

In a serverless function:

- Create the client once at module scope.
- Set the pool to 1 unless measured contention says otherwise; the instance is shared across invocations.
- Disable prepared statements in transaction mode (`prepare: false` in postgres.js/Drizzle, `pgbouncer=true` for Prisma, `statement_cache_size=0` for asyncpg, `prepareThreshold=0` for JDBC).
- Set SSL to `require` at minimum; `verify-full` with the downloaded root certificate to defend against a MITM.
- Expect stale sockets after a frozen runtime; follow the serverless driver guide for `CONNECT_TIMEOUT`.

Transaction mode does not preserve session state: `set`, advisory locks, `listen`/`notify`, temporary tables and `with hold` cursors do not survive between transactions. It also does not support query pipelining.

## Secrets

```bash
supabase secrets list
supabase secrets set MY_KEY=value
supabase secrets unset MY_KEY
```

- Edge Functions read secrets as environment variables.
- Keep secrets in the platform secret store or CI, never in `config.jsonc`, migrations or a client bundle.
- Rotate after exposure and update every environment.
- Record names and owners, not values.

## Observability

| Signal | Command or place |
|---|---|
| Migration/local state | `supabase status`, `migration list --remote` |
| Security and performance | `supabase db advisors`, `supabase db lint` |
| Bloat, indexes, locks, slow queries | `supabase inspect db ...` |
| Logs | dashboard logs, `supabase logs`, function logs |
| Connections | `supabase inspect db role-stats`, pooler metrics |
| Realtime | publication tables, channel health |

Use a deploy marker (timestamp, migration name, function version) so logs and metrics can be read against a change. Check error rate, latency, connection count and the specific feature after each deploy. A green CLI exit code is not evidence the feature works.
