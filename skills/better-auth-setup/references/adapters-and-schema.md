# Adapters, schema generation and migration

## When to load this reference

Load when selecting or changing the database adapter, generating the Better Auth schema, reviewing a generated diff, planning the first migration or adding a plugin that contributes tables. It covers schema ownership and migration safety; credential and session policy are elsewhere.

## Adapter decision table

| Signal | Choose | Reason |
|---|---|---|
| New project, no ORM preference | Built-in Kysely adapter with a driver | The CLI can generate SQL and apply it. |
| Existing Drizzle schema and Drizzle Kit pipeline | `drizzleAdapter(db, { provider })` | The project already owns typed schema and migrations. |
| Existing Prisma schema and Prisma Migrate | `prismaAdapter(prisma, { provider })` | Relations and migration history stay in Prisma. |
| MongoDB application | `mongodbAdapter(client.db(), { client })` | Document model, no SQL schema. |
| A database not covered by the above | A reviewed community adapter | Only with maintenance and compatibility evidence. |
| Serverless with strict connection limits | Adapter plus a pooler or HTTP driver | Direct pools per instance exhaust connections. |

The provider string is not cosmetic: `pg` versus `mysql` versus `sqlite` changes generated types and dialect behaviour. Match the database actually deployed.

## Schema ownership

| Adapter | Generate | Apply | Who reviews the diff |
|---|---|---|---|
| Kysely | `npx auth@latest generate` (SQL) | `npx auth@latest migrate`, or run the SQL | The engineer, before apply |
| Drizzle | `npx auth@latest generate` (Drizzle schema) | Drizzle Kit | The engineer, with the ORM migration |
| Prisma | `npx auth@latest generate` (Prisma models) | Prisma Migrate | The engineer, with the Prisma migration |
| MongoDB | Adapter guidance or manual collections | Index creation | The engineer, before the first indexed write |

`migrate` is limited to the built-in Kysely adapter. Using it elsewhere is a category error, not a shortcut.

## Core schema to review

| Table | Purpose | Review focus |
|---|---|---|
| `user` | Identity record | Unique email or identifier, required profile fields, additional fields and their input/returned flags. |
| `session` | Server-side session | Token uniqueness, `userId` foreign key, expiry index, IP/user-agent fields and plugin-added columns. |
| `account` | Linked authentication method | Unique `(providerId, accountId)`, credential account linkage, token columns and encryption choice. |
| `verification` | Short-lived verification values | Identifier uniqueness and expiry, cleanup behaviour, hashed storage where supported. |
| Plugin tables | Feature state (two-factor, organization, API keys, etc.) | Presence, foreign keys, indexes and delete behaviour. |

Also review:

- [ ] ID type matches existing data (`text`, UUID or serial) and `advanced.database.generateId`.
- [ ] Custom `modelName` and column `fields` mappings match the real tables.
- [ ] Unique constraints are not silently dropped by an existing index.
- [ ] Foreign keys have the intended `onDelete` behaviour.
- [ ] Timestamps and defaults are compatible with existing rows.
- [ ] Indexes cover session token lookup and verification expiry cleanup.

## Migration safety sequence

1. **Generate on a branch.** Commit the generated artifact so the diff is reviewable.
2. **Read the diff.** Classify additions, widenings, narrowings, renames and drops. A drop in an auth table is a stop signal.
3. **Back up.** Take a restorable backup of the target database before any production apply.
4. **Apply to a disposable copy.** Use a restored snapshot or a seeded test database.
5. **Verify structure.** Tables, columns, constraints and indexes exist; the runtime schema check passes.
6. **Verify data.** An existing user resolves, an existing session resolves, and a new sign-up succeeds.
7. **Rehearse the application.** Run the main flows against the migrated copy, including one plugin path.
8. **Schedule production.** Run outside request handlers, in a controlled window, with the old artifact still deployable.
9. **Verify after apply.** Auth route health, sign-in, session lookup and error rate.
10. **Keep rollback.** A tested restore or a reviewed forward fix; a schema downgrade may lose data.

## Changing adapters

Moving from one adapter to another is a data migration, not a config edit.

| Step | Action |
|---|---|
| Inventory | Tables, columns, ID types, password hash format, provider account rows and live sessions. |
| Map | Every source column to the target schema; note dropped or derived fields. |
| Preserve IDs | Keep the canonical user ID stable so application foreign keys and sessions survive. |
| Credentials | Confirm the hash format is supported; if not, plan re-authentication rather than silent reset. |
| Dual-run | If both systems must serve during cutover, define which one writes and how sessions map. |
| Cut over | Stop writes, run the final delta, switch reads, verify, then retire the old path. |
| Roll back | Keep the old database and artifact until the new path is proven. |

Do not run a "big bang" adapter swap on production identities without a rehearsed rollback.

## Plugin schema additions

Adding a plugin after the first migration is a schema change:

1. Read the plugin's schema section for the installed version.
2. Add the plugin to the server config.
3. Re-run generate and diff; expect new tables or columns, not changes to existing core columns.
4. Apply through the same migration path as the initial schema.
5. Re-run the runtime schema check and one plugin flow.

A plugin that changes authorization or session semantics also needs `better-auth-security` or `better-auth-sessions`; the table alone does not implement the policy.

Version note: adapter support, generated schema and CLI behaviour are release-specific. Confirm against the installed package and the ORM major before applying a generated change.

## Sources

- Better Auth, *Database* — adapters, CLI, core schema, validation, ID generation and joins, https://www.better-auth.com/docs/concepts/database — accessed 2026-12-08.
- Better Auth, *CLI* — `generate`, `migrate` and `check schema` semantics, https://www.better-auth.com/docs/concepts/cli — accessed 2026-12-08.
- Better Auth, *Options reference* — `database`, `advanced.database`, custom model and field names, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Drizzle, *Drizzle Kit migrations*, https://orm.drizzle.team/docs/migrations — accessed 2026-12-08.
- Prisma, *Prisma Migrate*, https://www.prisma.io/docs/orm/prisma-migrate — accessed 2026-12-08.
