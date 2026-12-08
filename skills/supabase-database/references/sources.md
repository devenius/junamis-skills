# Sources

Opened 2026-12-08. Re-check against the project's Postgres and CLI versions before relying on a specific behavior.

| Source | URL | Used for |
|---|---|---|
| Supabase, Row Level Security | https://supabase.com/docs/guides/database/postgres/row-level-security | Grants versus policies, per-operation policies, helpers, recursion, definer functions, pgTAP |
| Supabase, RLS performance | https://supabase.com/docs/guides/database/postgres/row-level-security-performance | Policy diagnosis, indexes, `select` wrapping, join avoidance |
| Supabase, Deploy database migrations | https://supabase.com/docs/guides/deployment/database-migrations | Migration workflow, history table, team rules, repair |
| Supabase, Generating TypeScript types | https://supabase.com/docs/guides/api/rest/generating-types | `gen types` for local, remote and self-hosted |
| Supabase, Postgres Changes | https://supabase.com/docs/guides/realtime/postgres-changes | Publication, grants, RLS, replica identity, delete behavior, scaling |
| Supabase, Realtime | https://supabase.com/docs/guides/realtime | Broadcast, Presence and Postgres Changes |
| Supabase, Connect to your database | https://supabase.com/docs/guides/database/connecting-to-postgres | Direct and pooled connections for migrations and dumps |
| Supabase, CLI reference | https://supabase.com/docs/reference/cli/introduction | `migration`, `db`, `gen`, `test` commands and flags |
| Supabase CLI on npm | https://registry.npmjs.org/supabase/latest | Current CLI release, read as 3.5.0 at check time |

## Version caveats

- The current npm CLI release at check time was 3.5.0. Flags such as `--project-ref` are documented as deprecated in favor of `--remote` in the v3 line and removed in v4; confirm with `supabase --version` and `--help`.
- `pg-delta` is the documented default diff engine, with `migra` as the legacy alternative. The two capture different objects.
- Postgres major versions differ by project. Extension availability, `security_invoker` support (15+) and backup type depend on it.
- The RLS and Postgres Changes pages state policy and delivery behavior for the current service; no quota, default or performance figure is asserted here beyond what those pages documented.
