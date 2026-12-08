# Better Auth sources and version notes

## When to load this reference

Load when you need the exact Better Auth page, release tag or standard behind a claim, when recording review evidence, or when deciding whether a statement is documented, observed in the project, or assumed. This register does not replace the installed package's types; it records what was checked and when.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Installation](https://www.better-auth.com/docs/installation) | Package install, environment variables, instance, database, schema CLI, handler, client | Living docs; use the version selector | 2026-12-08 |
| [Options reference](https://www.better-auth.com/docs/reference/options) | `baseURL`, `basePath`, `secret`, `secrets`, `trustedOrigins`, `session`, `advanced`, `rateLimit`, `logger` | Living docs | 2026-12-08 |
| [Database](https://www.better-auth.com/docs/concepts/database) | Adapters, CLI, core schema, secondary storage, hooks, schema validation | Living docs | 2026-12-08 |
| [CLI](https://www.better-auth.com/docs/concepts/cli) | `generate`, `migrate`, `check schema`, `create-admin`, `info`, `secret`, `upgrade` | Living docs | 2026-12-08 |
| [Plugins](https://www.better-auth.com/docs/concepts/plugins) | Server/client plugin model, schema, hooks, middleware | Living docs | 2026-12-08 |
| [Security reference](https://www.better-auth.com/docs/reference/security) | Secret rotation, revocation, CSRF, cookies, trusted origins, rate limiting | Living docs | 2026-12-08 |
| [Session management](https://www.better-auth.com/docs/concepts/session-management) | Session table, expiry, freshness, cookie cache, secondary storage | Living docs | 2026-12-08 |
| [Cookies](https://www.better-auth.com/docs/concepts/cookies) | Cookie names, prefix, attributes, cross-subdomain behaviour | Living docs | 2026-12-08 |
| [Releases](https://github.com/better-auth/better-auth/releases) | Exact tags, dates, breaking changes and "action required" notes | v1.7.30 stable and v1.8.0-beta.13 prerelease, both 2026-12-07 | 2026-12-08 |
| [Repository](https://github.com/better-auth/better-auth) | Source, types and per-package changelogs for the installed tag | Tag matching the install | 2026-12-08 |
| [OWASP Session Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) | Session and cookie baseline | Living document | 2026-12-08 |
| [OWASP CSRF Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) | Origin and token defences around cookie auth | Living document | 2026-12-08 |
| [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265) | Cookie attributes, scope and expiry | April 2011 | 2026-12-08 |

## Claims and their evidence

| Claim | Source | Caveat |
|---|---|---|
| `basePath` defaults to `/api/auth` | Options reference | Defaults can change; confirm in the installed types. |
| `session.expiresIn` defaults to 604800 seconds and `updateAge` to 86400 | Session management; Options reference | Confirm for the installed version; do not quote from another major. |
| `session.freshAge` defaults to one day | Session management | Verify before relying on freshness for sensitive operations. |
| Cookie cache is disabled by default and can delay revocation until `maxAge` | Session management | The documented trade-off is explicit; state the window. |
| Auth cookies are `HttpOnly` and `Secure` in production | Cookies; Security reference | Observe the deployed `Set-Cookie`; proxies and frameworks can alter it. |
| `SameSite=Lax` is the default | Security reference | Overridable via cookie attributes; verify cross-site flows. |
| The secret resolves from `BETTER_AUTH_SECRET` then `AUTH_SECRET` | Options reference; Installation | Production throws if unset; development fallback must never ship. |
| Versioned `secrets` allows non-destructive rotation | Options reference; Security reference | Pending OAuth/SAML state may still need restart; read the release note. |
| `generate` supports Prisma, Drizzle and Kysely; `migrate` is Kysely-only | CLI; Database | Confirm the installed CLI and adapter. |
| Runtime schema validation runs on first use | Database | Drizzle/Prisma check schema definitions, not applied migrations. |
| `trustedOrigins` supports exact, wildcard, dynamic and custom-scheme entries | Options reference; Security reference | A wildcard is still a broad trust decision; prefer exact origins. |
| Disabling origin checks also disables CSRF protection | Security reference | Treat both disable flags as unacceptable in production. |
| Two-factor challenges credential sign-in endpoints by default | 2FA plugin | Passwordless flows need custom handling; verify the installed plugin. |
| Impersonation adds a session marker | Admin plugin | Application authorization and audit are still required. |

## Status notes

- **Better Auth documentation is living.** It describes the current release, not necessarily the installed one. Use the version selector or the repository tag, and prefer the installed types on conflict.
- **Releases are frequent.** v1.7.30 and v1.8.0-beta.13 both shipped on 2026-12-07. Patch releases can add schema and behaviour; "latest" moves.
- **1.8.0 is a beta line.** Beta release notes list explicit action-required schema and config changes. Do not present beta behaviour as the stable default.
- **Plugins version independently.** A plugin changelog can require a newer core or runtime than the server package. Check both.
- **OWASP cheat sheets are living documents,** not standards. Record the access date and do not present a recommendation as a certification.
- **RFC 6265 is stable but incomplete for modern browser behaviour.** Cookie prefixes, `SameSite` and partitioning are browser-enforced; the observed response and the deployed browser outrank the text.

## Discovery order

1. Resolved package versions and the installed TypeScript types.
2. The changelog for the exact installed range.
3. The versioned documentation page for the option or flow.
4. The repository source at the installed tag when docs and types disagree.
5. The OWASP or RFC baseline for session and cookie claims.
6. A blog, tutorial or starter only as an unreviewed lead, never as evidence.

## Verification log

For each claim used in a report, record: source, page or tag, access date, and whether it was **documented**, **observed in this project**, or **assumed**. A documentation link without a version is weak evidence for a fast-moving library. If a page cannot be opened, keep the claim unverified and say so.

## What this skill does not source

- Password hashing, reset-token and MFA credential mechanics: `authentication-credentials`.
- Protocol-neutral session theory: `authentication-sessions`.
- OAuth/OIDC flow and token validation: `authentication-oauth-oidc`.
- Application authorization: `authentication-authorization`.
- Secret custody and rotation tooling: `security-secrets`.
- Database and ORM internals: `database`, `database-migrations` and the detected engine or ORM skill.
- Framework routing and caching: the installed framework documentation.

Version note: every Better Auth claim in this register is tied to the documentation as read on 2026-12-08 and to the release tags listed. Re-verify before citing a default, a flag or a schema change for a different install.

## Sources

- Better Auth documentation: installation, options, database, CLI, plugins, security, session management and cookies — living pages, accessed 2026-12-08.
- Better Auth GitHub releases: v1.7.30 stable and v1.8.0-beta.13 pre-release, both released 2026-12-07, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- Better Auth GitHub repository and per-package changelogs, https://github.com/better-auth/better-auth — accessed 2026-12-08.
- OWASP, *Session Management Cheat Sheet* and *Cross-Site Request Forgery Prevention Cheat Sheet*, living documents — accessed 2026-12-08.
- IETF, *RFC 6265, HTTP State Management Mechanism*, April 2011 — accessed 2026-12-08.
