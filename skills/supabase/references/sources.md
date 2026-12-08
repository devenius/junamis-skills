# Sources

All pages opened 2026-12-08. Supabase documentation and service behavior change continuously; re-open a page before relying on a specific default, limit or flag.

| Source | URL | Used for |
|---|---|---|
| Supabase, Local Development & CLI | https://supabase.com/docs/guides/local-development | Local stack, ports, `init`/`start`/`stop`, container runtime |
| Supabase, Supabase CLI getting started | https://supabase.com/docs/guides/local-development/cli/getting-started | Install methods, Node requirement, version channels, telemetry |
| Supabase, CLI reference | https://supabase.com/docs/reference/cli/introduction | Command surface and global flags |
| Supabase, Connect to your database | https://supabase.com/docs/guides/database/connecting-to-postgres | Connection methods, pooler modes, client settings |
| Supabase, Row Level Security | https://supabase.com/docs/guides/database/postgres/row-level-security | Grants versus policies, per-operation policies, helpers, tests |
| Supabase, RLS performance | https://supabase.com/docs/guides/database/postgres/row-level-security-performance | Diagnosing and tuning policies |
| Supabase, Storage access control | https://supabase.com/docs/guides/storage/security/access-control | `storage.objects` policies and operations |
| Supabase, Storage buckets | https://supabase.com/docs/guides/storage/buckets/fundamentals | Public versus private bucket access model |
| Supabase, Server-Side Rendering | https://supabase.com/docs/guides/auth/server-side/overview | `@supabase/ssr`, cookie storage, PKCE |
| Supabase, User sessions | https://supabase.com/docs/guides/auth/sessions | JWTs, refresh tokens, session limits, claims |
| Supabase, Realtime | https://supabase.com/docs/guides/realtime | Broadcast, Presence, Postgres Changes |
| Supabase, Postgres Changes | https://supabase.com/docs/guides/realtime/postgres-changes | Publication, grants, RLS, replica identity, scaling |
| Supabase, Edge Functions | https://supabase.com/docs/guides/functions | Deno runtime, local serving, secrets, connections |
| Supabase, Database Backups | https://supabase.com/docs/guides/platform/backups | Daily backups, PITR, exclusions, restore |
| Supabase, Deploy database migrations | https://supabase.com/docs/guides/deployment/database-migrations | Migration workflow, history, team rules |
| Supabase, Generating TypeScript types | https://supabase.com/docs/guides/api/rest/generating-types | `gen types`, client typing |
| Supabase CLI on npm | https://registry.npmjs.org/supabase/latest | Current CLI release, read as 3.5.0 at check time |

## Version caveats

- CLI: the npm registry reported `supabase@3.5.0`. The CLI docs describe v3 behavior and v4 deprecations (for example moving from `--project-ref` to `--remote`). Always run `supabase --version` in the project.
- Postgres: the major version differs by project. Extension availability and backup type depend on it; check the project dashboard.
- `supabase-js` and `@supabase/ssr`: check `package.json` and the package changelog. The SSR package is documented as beta, with breaking changes not separately labeled.
- No service limit, price, default or region list is asserted here. Confirm those in the dashboard or the current official page.
