# Setup sources and version notes

## When to load this reference

Load when you need the exact Better Auth installation, database or CLI page behind a setup claim, when recording what was reviewed, or when a framework integration detail must be confirmed for an installed major. Version discovery for the parent family is in `better-auth/references/versioning.md`.

## Source register

| Source | Supports | Version or date | Checked |
|---|---|---|---|
| [Installation](https://www.better-auth.com/docs/installation) | Packages, environment, instance, database, schema, handler, client | Living docs; version selector applies | 2026-12-08 |
| [Database](https://www.better-auth.com/docs/concepts/database) | Adapters, CLI, core schema, validation, ID generation | Living docs | 2026-12-08 |
| [CLI](https://www.better-auth.com/docs/concepts/cli) | `generate`, `migrate`, `check`, `info`, `upgrade` and flags | Living docs | 2026-12-08 |
| [Options reference](https://www.better-auth.com/docs/reference/options) | `baseURL`, `basePath`, `secret`, `database`, `advanced` | Living docs | 2026-12-08 |
| [Security reference](https://www.better-auth.com/docs/reference/security) | Secret, cookies, origins, proxy headers | Living docs | 2026-12-08 |
| [Releases](https://github.com/better-auth/better-auth/releases) | Exact tags, dates and action-required notes | v1.7.30 stable, v1.8.0-beta.13 pre-release, both 2026-12-07 | 2026-12-08 |
| [Repository](https://github.com/better-auth/better-auth) | Adapter and framework source for the installed tag | Tag matching the install | 2026-12-08 |
| [Next.js Route Handlers](https://nextjs.org/docs/app/building-your-application/routing/route-handlers) | App Router route file and caching conventions | Installed Next.js major | 2026-12-08 |
| [Express 5 migration](https://expressjs.com/en/guide/migrating-5.html) | Wildcard route syntax change | Express 5 | 2026-12-08 |
| [Drizzle migrations](https://orm.drizzle.team/docs/migrations) | Generating and applying Drizzle migrations | Installed Drizzle Kit | 2026-12-08 |
| [Prisma Migrate](https://www.prisma.io/docs/orm/prisma-migrate) | Prisma migration workflow | Installed Prisma major | 2026-12-08 |

## Claims and their evidence

| Claim | Source | Caveat |
|---|---|---|
| `migrate` applies schema only for the built-in Kysely adapter | CLI; Database | Other adapters use their ORM migration tool. |
| `generate` can produce Prisma, Drizzle or Kysely output | CLI | `--dialect` is required with the Drizzle adapter. |
| The CLI searches root, `lib/`, `utils/` and `src` variants for the config | CLI | Use `--config` when the layout differs. |
| The default base path is `/api/auth` | Options reference | A path in `baseURL` overrides it. |
| Production rejects a missing secret | Options reference | Development fallback must never be treated as production configuration. |
| Runtime schema validation compares code with the configured schema | Database | Drizzle and Prisma checks do not prove migrations were applied. |
| Next.js App Router uses a catch-all route with `GET` and `POST` | Installation | Helper name and caching behavior depend on the Next.js major. |
| Express 5 changed wildcard path syntax | Express migration guide | The exact catch-all form must match the installed Express version. |
| Prisma and Drizzle own their migration history | ORM docs | Better Auth generates schema, not the ORM's migration files. |

## Status notes

- **Documentation describes the current release.** Use the version selector or the tag; prefer installed types when they conflict.
- **Release dates are not support promises.** v1.7.30 and v1.8.0-beta.13 both shipped on 2026-12-07; the stable line and beta line move independently of adapters and plugins.
- **Framework pages move.** Next.js, Express and ORM documentation change by major; confirm the installed version before following a route or migration recipe.
- **Generated schema is not a contract with future plugins.** Adding a plugin later is a new schema change.
- **Tutorials and starters are unreviewed.** They frequently pin an older major or embed insecure defaults.

## Discovery order

1. Resolved package versions and installed types.
2. Release notes for the exact tag.
3. The versioned installation, database and CLI pages.
4. Repository adapter source at the tag.
5. The framework or ORM documentation for the installed major.
6. External guides only as leads, never as evidence.

## What this reference does not cover

- Session expiry, cookie cache and revocation: `better-auth-sessions`.
- Trusted origins, linking, MFA and plugin authorization: `better-auth-security`.
- Credential algorithms and reset-token policy: `authentication-credentials`.
- Generic database modelling and engine tuning: `database`, `database-migrations`, engine skills.
- Hosted identity provider setup: `identity-providers`.

Version note: all setup claims are tied to the documentation read on 2026-12-08 and the referenced release tags. Confirm the project's own versions before applying a command or option.

## Sources

- Better Auth documentation: installation, database, CLI, options and security — living pages, accessed 2026-12-08.
- Better Auth GitHub releases: v1.7.30 stable and v1.8.0-beta.13 pre-release, both released 2026-12-07, https://github.com/better-auth/better-auth/releases — accessed 2026-12-08.
- Better Auth GitHub repository, https://github.com/better-auth/better-auth — accessed 2026-12-08.
- Next.js documentation, route handlers, https://nextjs.org/docs/app/building-your-application/routing/route-handlers — accessed 2026-12-08.
- Express documentation, migrating to Express 5, https://expressjs.com/en/guide/migrating-5.html — accessed 2026-12-08.
- Drizzle documentation, migrations, https://orm.drizzle.team/docs/migrations — accessed 2026-12-08.
- Prisma documentation, Prisma Migrate, https://www.prisma.io/docs/orm/prisma-migrate — accessed 2026-12-08.
