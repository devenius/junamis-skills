# Sources

Opened 2026-12-08. Platform behavior, defaults and plan features change; confirm against the project's dashboard and the current page.

| Source | URL | Used for |
|---|---|---|
| Supabase, Local Development & CLI | https://supabase.com/docs/guides/local-development | Stack, ports, container runtime, quickstart |
| Supabase, CLI getting started | https://supabase.com/docs/guides/local-development/cli/getting-started | Install, Node requirement, version channels, upgrades, telemetry |
| Supabase, CLI reference | https://supabase.com/docs/reference/cli/introduction | Commands and flags for local, db, migration, functions, secrets, backups, inspect |
| Supabase, Connect to your database | https://supabase.com/docs/guides/database/connecting-to-postgres | Direct/pooler selection, transaction-mode limits, pool and SSL settings |
| Supabase, Database Backups | https://supabase.com/docs/guides/platform/backups | Daily backups, PITR, exclusions, restore |
| Supabase, Deploy database migrations | https://supabase.com/docs/guides/deployment/database-migrations | Push workflow and history |
| Supabase, Edge Functions | https://supabase.com/docs/guides/functions | Runtime, local serving, secrets, connections |
| Supabase, Postgres Changes | https://supabase.com/docs/guides/realtime/postgres-changes | Realtime publication and replication slot context |
| Supabase CLI on npm | https://registry.npmjs.org/supabase/latest | Current CLI release, read as 3.5.0 at check time |

## Version caveats

- CLI: npm reported 3.5.0. The v3 line deprecates several targeting flags in favor of `--remote`; v4 removes them. Run `supabase --version` and `supabase <command> --help` in the project.
- Plan features: backup retention, PITR availability and session limits depend on the plan. Check the dashboard.
- Postgres version: backup type and extensions depend on the project's major version.
- Pooler behavior: transaction mode limitations are documented for the current pooler; a dedicated pooler differs from the shared one.
- No price, quota or default pool size is asserted here. Confirm on the current official page or in the dashboard.
