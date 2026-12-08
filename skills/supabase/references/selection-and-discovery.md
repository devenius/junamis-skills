# Selection and discovery

Use this when a Supabase request is broad, when several capabilities seem involved, or when the project facts are not yet known. The goal is one owning skill with evidence, not a full family load.

## Discovery order

1. **Identity and environment.** Project ref, organization, local or hosted, branch or production. Confirm with `supabase projects list` or the dashboard URL, not with a saved connection string alone.
2. **Versions.** `supabase --version`, the Postgres major version, `supabase-js` and `@supabase/ssr` versions, and the framework adapter.
3. **Access paths.** Data API (REST/GraphQL), direct connection, shared pooler session or transaction mode, dedicated pooler, and which workload uses each.
4. **Security surface.** Exposed schemas, tables without RLS, broad grants, bucket access models, and any secret key used outside a server.
5. **Auth model.** Providers, JWT expiry, session limits, cookie versus local storage, and server/browser client split.
6. **Data services.** Realtime publication membership, Edge Functions, Storage buckets, and cron or queue extensions.
7. **Change context.** Environment, approval, freeze window, rollback target and data-loss boundary.

## Classification signals

| Signal | Likely owner |
|---|---|
| "Add a column / policy / trigger / migration" | `supabase-database` |
| "Users get logged out / cookies not set / signed URL expires / bucket upload denied" | `supabase-auth-storage` |
| "CLI fails / local stack / backup / pool exhaustion / secret missing / deploy rollback" | `supabase-operations` |
| "Query is slow / index / lock / vacuum" | `postgresql*` |
| "OAuth callback / PKCE / MFA / passkeys / non-Supabase IdP" | `authentication*` |
| "Browser rendering / form state / data fetching" | `frontend*` |
| "Pipeline / environment promotion / release" | `devops*` |

## Rules

- One primary capability. Add a second only when the evidence crosses the boundary, and state the order.
- A family link is advisory, not a transitive dependency. Do not load every child.
- If the task is a single endpoint's tenant check, prefer `authentication-authorization` over the Supabase family.
- If the task is generic SQL performance, prefer `postgresql` and bring Supabase specifics back only for RLS or the Data API.
- Record what was inferred. A repository file does not prove hosted state.
