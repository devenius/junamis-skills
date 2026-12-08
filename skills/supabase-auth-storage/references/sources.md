# Sources

Opened 2026-12-08. Auth and Storage behavior changes with client and server versions; re-check before relying on a specific default.

| Source | URL | Used for |
|---|---|---|
| Supabase, Server-Side Rendering | https://supabase.com/docs/guides/auth/server-side/overview | `@supabase/ssr` beta status, cookie storage, PKCE, framework quickstarts |
| Supabase, Migrating to the SSR package | https://supabase.com/docs/guides/auth/auth-helpers/nextjs | `createBrowserClient`, `createServerClient`, migration from auth helpers |
| Supabase, User sessions | https://supabase.com/docs/guides/auth/sessions | JWT/refresh model, reuse interval, session limits, claims, HTTP-only cookie limits |
| Supabase, Row Level Security | https://supabase.com/docs/guides/database/postgres/row-level-security | `auth.uid()`, `auth.jwt()`, metadata trust, policy tests |
| Supabase, Storage access control | https://supabase.com/docs/guides/storage/security/access-control | Object and bucket policy operations, signed URLs, bypass rules |
| Supabase, Storage buckets | https://supabase.com/docs/guides/storage/buckets/fundamentals | Public versus private access model, upload restrictions |

## Version caveats

- `@supabase/ssr` is documented as beta. Its API may change; read the changelog for every version between the installed one and the target.
- `supabase-js` behavior differs by major version. Check `package.json` before quoting an option name.
- Session-limit features are documented as Pro plan and above. Confirm in the project's Auth settings.
- JWT expiry, reuse interval and cookie limits are documented defaults or recommendations; confirm the project's configured values in the dashboard rather than assuming them.
- No Storage quota, file-size limit or price is asserted here. Check the dashboard and current official pages.
