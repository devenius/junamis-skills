---
name: supabase-auth-storage
description: "Design and review Supabase Auth and Storage: SSR cookie clients versus browser clients, PKCE and OAuth flows, JWT claims, session refresh and revocation, RLS interaction, bucket access models, signed URLs and storage.objects policies. Use when login loops, missing cookies, stale claims, upload denials or signed-URL exposure are the problem. Defers generic auth protocols to authentication and object design to object-storage."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: supabase
  category: data-persistence
  kind: capability
---

# Supabase Auth and Storage

Supabase Auth issues a short-lived JWT plus a single-use refresh token, and Supabase Storage authorizes file operations through Row Level Security on `storage.objects`. The two meet at the user's token: a client that stores or refreshes it wrongly loses the session, and a policy that trusts the wrong claim leaks data. This skill handles the Supabase-specific wiring, not the general theory of authentication or object storage.

## Purpose and activation

Outcome: an auth and storage design whose client type, token storage, refresh behavior, claim trust, bucket access model and object policies are explicit and testable.

Activate for:

- "Users are randomly logged out" or "the session is not available on the server."
- Setting up `@supabase/ssr` in Next.js, SvelteKit, Nuxt, Astro, Remix or a similar framework.
- Choosing between a browser client, a server client, or a server-only admin client.
- Deciding which JWT claims may drive RLS or application authorization.
- Designing private versus public Storage buckets, signed URLs, upload restrictions or per-user folders.
- "Upload returns 403", "download works for one user but not another", or "a signed URL is still live after the user lost access."
- Reviewing an Auth or Storage change that could affect existing sessions or objects.

## When not to use

- **The policy is a database table policy unrelated to auth or storage.** Use `supabase-database`.
- **The task is CLI, local stack, backups, pooling, secrets or rollback.** Use `supabase-operations`.
- **The task is the identity contract, tenancy model or MFA design across providers.** Use `authentication` and its children.
- **The task is an OAuth/OIDC message flow, PKCE internals or token validation outside Supabase.** Use `authentication-oauth-oidc`.
- **The task is session storage, rotation or revocation for a non-Supabase system.** Use `authentication-sessions`.
- **The task is bucket and object lifecycle design independent of Supabase Storage.** Use `object-storage`.
- **You are asked to put a secret key in a client, disable a security control, or change production auth settings without approval.** Stop and require explicit authorization.

## Project discovery

| Area | What to establish |
|---|---|
| Framework and client | Framework and version, `@supabase/supabase-js` and `@supabase/ssr` versions, whether rendering is SSR, SPA, native or mixed. |
| Client split | Where a browser client, server client, route-handler client and admin client are created; whether one is re-created per request. |
| Token storage | Cookies, local storage, secure native storage or a custom adapter; cookie attributes, domain, path and expiry. |
| Auth methods | Email/password, magic link, OAuth providers, passkeys, anonymous sign-in, and whether email confirmation is required. |
| Session settings | JWT expiry, inactivity timeout, time-box, single-session setting, refresh reuse interval, and the plan that enables limits. |
| Claims | Which claims the app and policies read: `sub`, `role`, `session_id`, `aal`, `app_metadata`, `user_metadata`, `is_anonymous`. |
| Keys | Which key the client uses; confirm no secret/service_role key is bundled client-side. Names only, never values. |
| Buckets | Each bucket, public or private, file size limit, allowed MIME types, and who may upload, read, list, move, copy and delete. |
| Object policies | Existing policies on `storage.objects` and, only where bucket methods are called, `storage.buckets`. |
| Verification | Existing auth tests, storage tests, pgTAP files under `supabase/tests`, and how a real signed-in request is exercised. |
| Change context | Environment, approval, rollback and what must not be invalidated.

## Workflow

1. **Establish the client topology.** Name every place a Supabase client is created and what token each one carries. A server client created once at module scope in a request-based framework will leak one user's session into another request.
2. **Choose the token transport.** For SSR, use the framework's `@supabase/ssr` pattern: `createBrowserClient` on the client and `createServerClient` per request on the server, reading and writing cookies through the framework's cookie API. Use PKCE where the docs distinguish it. For a server-only web app, HTTP-only cookies may be possible; for any rich client-side app they are not, because the browser cannot refresh the session.
3. **Record session behavior.** Note JWT expiry, auto refresh, the refresh-token reuse interval and any session limits. Treat a refresh token as single-use; concurrent reuse outside the interval can revoke the whole session.
4. **Define claim trust.** Use `sub` for identity and server-owned claims for authorization. Never authorize from `user_metadata`; it is user-writable. Remember a JWT can be stale until refresh after a role or metadata change.
5. **Align RLS with claims.** Confirm `auth.uid()` is the identity the policy expects, name the `to` role, and check that an `or auth.uid() is null` branch does not open the table to anonymous requests.
6. **Model each bucket.** Choose private unless the file is genuinely public. Private downloads need the user's JWT under policy or a signed URL. Public buckets skip policy only for download by URL; every other operation is still enforced.
7. **Write least-privilege object policies.** One policy per operation. Scope by `bucket_id`, folder or `owner_id`. An upsert needs `select` and `update` as well as `insert`.
8. **Handle signed URLs as credentials.** Short expiry, server-side creation, no logging of the URL, and an explicit statement that revocation of the user's access does not revoke an already-issued URL.
9. **Verify.** Exercise allowed and denied cases for each role and operation, then a real request through the client. A policy existing is not proof it is enforced.
10. **Report.** State the client topology, claims trusted, bucket models, policies changed, tests run, what was not verified and rollback.

## Correctness, security and operations

**Correctness**

- The same email can map to one identity with several provider links; do not merge accounts on unverified email.
- Access tokens are short-lived and refresh tokens rotate. A client that stores only the access token will fail after expiry.
- `session_id` in the JWT corresponds to a row in `auth.sessions`; a present row does not prove the session is still valid after timeout.
- Storage policies apply to upload, download, list, move, copy, update, delete and signed-URL creation. Missing one operation looks like a random failure.
- Public bucket downloads by URL need no `select` policy. Adding a broad one enables listing.

**Security**

- The secret/service_role key bypasses RLS and must never reach a browser, mobile app, log or repository. If it has, treat it as disclosed and rotate.
- `user_metadata` is user-modifiable; `app_metadata` is not. Policies that read user metadata can be self-escalated.
- A signed URL is a bearer credential until it expires. Anyone who obtains it gets the object.
- Do not log JWTs, refresh tokens, cookies or signed URLs.
- Keep bucket upload restrictions (size, MIME) in addition to policies.
- Changing auth settings can sign users out or weaken protection. Require approval and a rollback.

**Operations**

- Auth and Storage changes affect live sessions and objects. Stage against a non-production project and name the blast radius.
- Object data is not restored by a database backup: a Storage backup is a separate concern.
- Record the JWT expiry and session settings so a later "random logout" report can be compared against them.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Per-request client not created | One user sees another user's session | Create the server client inside the request scope; audit for shared globals |
| Cookie not written | Server sees no session; login loops | Return cookies on the response; check domain, path, `SameSite` and expiry |
| Refresh race | Sudden logout across devices | Serialize refresh; keep the reuse interval; check for duplicate tab refreshes |
| Stale claims | Old role or team persists after a change | Refresh the session; force re-auth for high-risk changes |
| Trusting user metadata | A user grants themselves a role | Move the claim to `app_metadata` or a server table; rotate the affected policy |
| Missing storage grant | Upload or download denied | Add the matching `storage.objects` policy for that operation and role |
| Broad public policy | Public bucket lists all objects | Remove the broad `select`; scope to `owner_id` or folder |
| Signed URL leak | Access after the user should have lost it | Short expiry; rotate sensitive objects; treat as disclosed |
| Secret key client-side | Works but bypasses all policy | Rotate immediately, remove from bundle, audit access |

When blocked, report the framework and client versions, the operation that failed, the role and claim used, the policy checked, and what evidence is missing. Never claim a login or upload succeeded unless it was exercised.

## Verification and completion criteria

- A real sign-in, a server-side session read, a refresh and a sign-out in the target framework.
- A denied request for each protected operation, not only an allowed one.
- pgTAP or equivalent assertions for storage policies where possible, and a manual file operation per bucket.
- A bundle check confirming no secret key is shipped.
- `supabase gen types` diff if auth or storage schema types are consumed.

Complete when:

1. Client topology and token transport are recorded.
2. Claims trusted by app and policies are listed, with user metadata explicitly excluded from authorization.
3. Each bucket's access model, restrictions and per-operation policies are documented.
4. Signed-URL handling and expiry are stated.
5. Allowed and denied cases were exercised and the evidence recorded.
6. No secret key is present client-side.
7. What was not verified, and the rollback, are reported.

## Related first-party skills

- `supabase` — family discovery and selection when the task is broader.
- `supabase-database` — table grants, RLS policy bodies and migrations that auth and storage depend on.
- `supabase-operations` — deploying, secrets, backups and rollback.
- `authentication`, `authentication-sessions`, `authentication-oauth-oidc`, `authentication-authorization` — identity contract, session model, protocol flows and authorization beyond Supabase.
- `object-storage` (planned) — bucket, object and lifecycle design independent of the provider.
- `postgresql-security` — roles, grants and privilege inspection beneath RLS.
- `frontend-security` and `frontend-data-fetching` — client-side token exposure and data access patterns.
- `security-secrets` — secret handling and rotation.

Load only what the task needs. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. The catalog lists no external recommendation for this capability. Supabase's official Auth and Storage documentation for the installed client versions is authoritative; this skill and its references are the first-party fallback. Any external helper or template must be reviewed, pinned and license-checked before use.

## Sources

Opened 2026-12-08. Re-check against the installed client versions.

- Supabase, *Server-Side Rendering* and *Migrating to the SSR package* — `@supabase/ssr` (beta), `createBrowserClient`/`createServerClient`, cookie storage, PKCE. https://supabase.com/docs/guides/auth/server-side/overview and https://supabase.com/docs/guides/auth/auth-helpers/nextjs
- Supabase, *User sessions* — JWT/refresh token model, reuse interval, session limits, claims, HTTP-only cookie limits. https://supabase.com/docs/guides/auth/sessions
- Supabase, *Row Level Security* — `auth.uid()`, `auth.jwt()`, metadata trust, per-operation policies. https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase, *Storage access control* — object and bucket policy operations, signed URLs, bypass rules. https://supabase.com/docs/guides/storage/security/access-control
- Supabase, *Storage buckets* — public versus private access model and listing risk. https://supabase.com/docs/guides/storage/buckets/fundamentals

## Reference map

| File | Load when |
|---|---|
| [Auth flows](references/auth-flows.md) | You are choosing or reviewing the client topology, PKCE/OAuth flow or session lifecycle. |
| [JWT and RLS](references/jwt-and-rls.md) | You must decide which claims are trusted and how policies consume them. |
| [Storage policies](references/storage-policies.md) | You are designing buckets, signed URLs or per-operation object policies. |
| [Failure modes](references/failure-modes.md) | Auth or Storage behaves unexpectedly and you must separate client, token, claim and policy causes. |
| [Sources](references/sources.md) | You need the dated source register and version caveats. |
