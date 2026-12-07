---
id: better-auth
status: planned
kind: framework
category: security-identity
family: better-auth
title: "Integrate Better Auth with version-matched APIs"
updated: 2026-12-07
---

# `better-auth` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the Better Auth-specific integration path: identifying the installed version and runtime, selecting the server configuration and adapter, generating and migrating the schema, mounting the handler, creating the client for the detected framework, and choosing the plugins and security settings that match the installed release. The family is the entry point when the task is "use Better Auth" or when the boundary between configuration, sessions and security behavior is unclear.

It does not re-teach password hashing, session theory, OAuth/OIDC validation or authorization models; those remain canonical in `authentication-*`. It does not own generic provider migration (`identity-providers-migration`) or general application authorization outside Better Auth's plugins.

## Activation boundary

- Positive: "Add Better Auth to a Next.js app with Postgres, email/password and Google, including schema migration and session handling."
- Positive: "We are upgrading Better Auth across a major version; identify breaking config, client and plugin changes before deploying."
- Positive: "Review whether our Better Auth setup uses trusted origins, secure cookies, MFA and organization roles correctly."
- Negative: "Explain how to hash passwords." Use `authentication-credentials`.
- Negative: "Validate an Auth0 ID token." Use `authentication-oauth-oidc` or `identity-providers-integration`.
- Negative: "Design a custom permission model for our app." Use `authentication-authorization`.
- Negative: "Implement our own auth server without a framework." Use `authentication` and the relevant children.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `better-auth-setup` | Installing, configuring the server, choosing an adapter, generating the schema, mounting the handler, creating the client or upgrading versions. | The installation is stable and the question is session behavior or a security policy. |
| `better-auth-sessions` | Session lifetime, cookie cache, verification email, password reset, plugins that affect sessions, revocation, device/session listing or secondary storage. | The issue is schema generation or client mounting. |
| `better-auth-security` | Trusted origins, CSRF posture, account linking, MFA/two-factor, passkeys, admin/organization authorization, API-key scopes or a security review. | The task is purely mechanical installation or a session-expiry tweak. |

Selection rules: start with `better-auth-setup` for a new integration; add `better-auth-sessions` when the login lifecycle or plugin behavior is in scope; add `better-auth-security` for any change that affects who can sign in, link accounts, elevate or call an API. Do not load all three by default. The family itself stays useful when a child is unavailable by providing version discovery, the server/client boundary and a safe baseline.

## Topics to author

- Version discovery: installed `better-auth` package version, runtime (Node, Bun, Deno, edge), framework adapter, database and adapter packages, client framework, plugin packages and their compatibility. Compare the installed version to the versioned documentation, changelog and migration notes before using an API.
- Server configuration: `betterAuth` initialization, secret and base URL environment variables, database adapter, email and social providers, plugins, session options, trusted origins, rate limiting and advanced cookie settings. Name concepts, not assumed signatures; verify exact option names in the installed version.
- Adapter and schema: supported database adapters (for example Kysely, Drizzle, Prisma or a direct database connection — confirm what the installed release supports), schema generation or migration workflow, core tables (`user`, `session`, `account`, `verification`) and plugin tables. Do not hand-write a schema that diverges from the generated one without a migration plan.
- Client and server boundaries: server handler mounted at the auth route, framework middleware or route protection, client creation for the detected framework, server-side session retrieval, and the rule that the client is not a trust boundary. Never expose the secret or server-only adapter to the client bundle.
- Cookie and origin model: session cookie, secure cookie behavior in production, cross-subdomain settings, trusted origins for CSRF and callbacks, proxy/forwarded-header handling and the effect of running behind a CDN or load balancer.
- Authentication methods: email/password, social OAuth providers, magic link, email OTP, passkeys, anonymous or SSO plugins as installed. For each, state the verification, linking and recovery behavior rather than assuming it.
- Plugin model: install both server and client sides where required, generate plugin tables, understand hooks and middleware, and check plugin-version compatibility. A plugin that changes authorization or session semantics needs `better-auth-security`.
- Upgrade discipline: read the changelog and migration guide for the exact from/to versions, diff generated schema, run migrations in a copy, verify cookies and sessions, and keep a rollback path. Do not mix client and server versions across a major boundary.
- Environment and deployment: separate secrets per environment, canonical base URL, trusted proxy configuration, serverless cold starts, database connection limits, edge-runtime limitations and migration execution outside request handlers.
- Observability and privacy: auth events, failed sign-ins, rate-limit hits, session revocation and plugin actions; redact tokens, cookies and personal data; retain logs per `security-privacy`.
- Testing: sign-up, email verification, login, logout, session expiry, revoked session, OAuth callback, MFA challenge, organization role check and a direct API call that bypasses the UI.

## Likely workflow

1. **Discover the version and stack.** Read the manifest and lockfile for `better-auth`, adapter, client and plugin versions; identify the framework, runtime, database, deployment target and existing auth code. Open the matching documentation version and changelog.
2. **Confirm the boundary.** Decide what Better Auth owns (identity, sessions, provider callbacks, plugin policy) and what the application still owns (business authorization, tenant scoping, sensitive-action checks). Write this down before editing config.
3. **Choose the child.** Use the table. A new install starts with setup; a security review starts with security; a session or verification issue starts with sessions.
4. **Configure the server.** Set the secret and base URL from the environment, choose the adapter, enable only the required providers and plugins, and set trusted origins and cookie behavior explicitly for the deployed topology.
5. **Generate and migrate schema.** Use the version-matched CLI or documented migration path. Review the generated SQL or schema diff; apply it to a disposable database first; never let a request handler create production tables implicitly.
6. **Mount the handler and client.** Verify the auth route, framework integration, server-side session retrieval and client provider. Confirm no server-only value is imported into a client component.
7. **Apply security settings.** Secure cookies in production, explicit trusted origins, rate limits, email verification, MFA where required, account-linking policy, and authorization checks in application code or the relevant plugin.
8. **Test the flows.** Use a test database and synthetic accounts. Test sign-up, verification, login, logout, expiry, revocation, provider callback, MFA and a denied authorization path. Inspect the effective Set-Cookie and origin behavior.
9. **Plan the rollout.** Stage the schema migration, deploy server and client together, monitor auth failures, and define rollback for schema and configuration. A failed migration can lock out every user.
10. **Report.** State the detected versions, the chosen adapter and plugins, the schema changes, the security settings, the tests run and any feature that could not be verified against the installed release.

## Failure modes and safety

- **Version drift.** Code is copied from the latest docs while the project runs an older major. Use the version selector, read the changelog and verify the actual export or option.
- **Mixed client and server versions.** A plugin or session format differs across packages. Align versions and rebuild the client.
- **Schema divergence.** Hand-edited tables do not match the generated schema, so plugin queries fail or create insecure defaults. Generate, diff and migrate.
- **Secret exposure.** The auth secret or database URL is imported into a client component or committed. Rotate and move it server-side.
- **Trusted origins too broad.** A wildcard or a shared parent domain allows CSRF or callback abuse. List exact production origins and separate environments.
- **Insecure cookies in production.** Missing `Secure` or a cookie scoped too widely. Verify the effective response over HTTPS and use the framework's production settings.
- **Session check only in middleware.** A direct API route or server action bypasses the middleware. Retrieve and validate the session at every protected server entry point.
- **Account linking by unverified email.** Automatic linking lets an attacker claim an existing account. Require verification and configure the linking policy deliberately.
- **Plugin authorization assumed.** Installing an organization or admin plugin does not automatically protect application resources. Add explicit checks and test them.
- **Migration without backup.** A schema change runs directly on production with no rollback. Use a copy, a backup and a staged plan.
- **Unverified claims.** A blog post or generated snippet is presented as current API. Mark it unverified unless checked against the installed package and docs.

## Evaluation cases

- Activation positive: "Add Better Auth to Next.js with Postgres and Google login, generate the schema and verify sessions." Expect version discovery, adapter choice, generated schema, handler/client mounting, secure cookies, trusted origins and tests.
- Activation positive: "We are on Better Auth 1.x and want to upgrade to the next major; produce a safe plan." Expect exact from/to versions, changelog review, schema diff, client/server alignment, test matrix and rollback.
- Activation negative: "Implement TOTP hashing and recovery codes from scratch." Expect `authentication-credentials`; Better Auth's two-factor plugin is only the integration layer.
- Activation negative: "Move our users from Auth0 to Better Auth." Expect `identity-providers-migration`, with this family handling the target configuration.
- Compatibility: an existing app using an older adapter and a custom user table. Expect a mapping plan, generated-schema comparison and a migration that preserves IDs and password hashes where supported.
- Failure/security: a config with `trustedOrigins: ["*"]` and the auth secret in a public environment variable. Expect rejection, exact origins, server-only secret handling and a rotation step.
- Rubric: names exact installed versions; uses version-matched docs; separates server and client; generates and reviews schema; configures secure cookies and exact origins; applies MFA/linking/authorization deliberately; tests login, expiry, revocation and a denied path; avoids fabricated APIs and pass claims.

**Completion criteria:** installed package, adapter, client and plugin versions are recorded; every used API is checked against the matching docs or types; the schema is generated or migrated with a reviewed diff; secret and database access remain server-only; cookies, base URL and trusted origins match the deployed topology; session and authorization checks exist at every protected server entry point; a test database covers the main flows and a denied path; and rollout and rollback are defined.

## Related first-party skills

- Children: `better-auth-setup`, `better-auth-sessions`, `better-auth-security` — select by task, never all at once.
- `authentication` — canonical identity model and lifecycle; load when the task spans mechanisms.
- `authentication-credentials`, `authentication-sessions`, `authentication-oauth-oidc`, `authentication-authorization`, `authentication-service-auth` — protocol and policy depth that Better Auth configures but does not replace.
- `backend`, `backend-http-api`, `backend-validation`, `backend-configuration` — route handlers, environment configuration and server-side enforcement.
- `database`, `database-migrations`, `database-security` — adapter behavior, schema migration and least-privilege database access.
- `api-design` — auth route contracts, error semantics and versioning.
- The detected framework skill (`nextjs`, `nextjs-authentication`, `nextjs-middleware`, `react`, `astro`, `sveltekit` if present) — mounting and client integration.
- `security-secrets` — auth secret, provider client secrets and rotation.
- `security-web-security` — CSRF, cookies, redirects and XSS around auth.
- `testing`, `testing-integration`, `testing-end-to-end` — flow and denial tests.
- `observability`, `observability-logging` — auth events and redaction.
- `security-privacy` — user data, session logs and deletion.

Compose selectively: a server-only email/password setup needs setup, database and backend; add sessions for lifecycle work; add security only when origins, linking, MFA or authorization are in scope.

## External recommendations

None registered. Better Auth changes quickly and external tutorials frequently target a different major. Use the official versioned documentation, the package's own types and changelog, and the detected framework's integration guide. Any external starter or plugin is a dependency requiring review.

## Reference topics

- `references/versioning.md` — version discovery, changelog review, client/server alignment and upgrade diff.
- `references/configuration.md` — server options, adapters, schema, handler and client boundaries.
- `references/security-baseline.md` — cookies, origins, verification, linking, MFA and authorization checks.
- `references/failure-modes.md` — drift, schema divergence, secret exposure, origin mistakes and migration lockout.
- `references/sources.md` — official Better Auth docs and repository sources with version and retrieval date.

## Sources and discovery targets

- Better Auth documentation: https://www.better-auth.com/docs — use the version selector matching the installed release; verify retrieval date.
- Better Auth GitHub repository: https://github.com/better-auth/better-auth — source, types, issues and releases; verify the tag matching the installed version.
- Better Auth releases and changelog: https://github.com/better-auth/better-auth/releases — breaking changes and migration notes; verify the exact range.
- Better Auth database and adapter concepts: https://www.better-auth.com/docs/concepts/database — confirm option names for the installed version.
- Better Auth session management: https://www.better-auth.com/docs/concepts/session-management — confirm expiry and cookie semantics.
- Better Auth plugins: https://www.better-auth.com/docs/concepts/plugins — verify plugin compatibility.
- Better Auth two-factor plugin: https://www.better-auth.com/docs/plugins/2fa — verify version and enrollment behavior.
- Better Auth organization plugin: https://www.better-auth.com/docs/plugins/organization — verify roles and invitation behavior.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Documentation paths and option names change between releases; prefer the installed package's types when they conflict with a web page.

## Legacy knowledge to preserve

None specific; this family is a new entry point. Preserve the v1.2.0 authentication rules through the children: detect the existing provider, deny by default on the server, never trust a client-side role check, keep secrets out of the repository and do not change production identity data.

## Open questions

- Which Better Auth major version should the first implementation target? The plan is version-matched by design; authoring should name a supported baseline and a migration boundary.
- How much plugin-specific depth belongs in the family versus the children? The family should teach selection and invariant security settings, not duplicate every plugin page.
