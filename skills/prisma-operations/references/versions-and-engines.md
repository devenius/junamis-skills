# Prisma versions, engines and adapters

## When to load this reference

Load before upgrading `prisma` or `@prisma/client`, changing engine type or driver adapter, moving to a new Node major, or deciding whether a preview feature can be relied on. Load [lifecycle-and-serverless](lifecycle-and-serverless.md) when the change affects bundling or cold starts, and [sources](sources.md) when confirming a version claim.

## What moves independently

| Component | Versioned by | Can break |
|---|---|---|
| `prisma` CLI | Its own package | Generate, migrate, format, engine download |
| `@prisma/client` | Its own package | Runtime query API and generated client |
| Driver adapter (`@prisma/adapter-pg`, etc.) | Its own package | Pool defaults, types, transaction behavior |
| Database driver (`pg`, `mariadb`, ...) | Its own package | Connection and type behavior |
| Node.js | Runtime | Engine support, ESM/CJS, built-ins |
| Database engine | Provider | DDL, locks, features |

`prisma` and `@prisma/client` must be upgraded together to the same version. Adapters and drivers follow their own compatibility ranges; read their peer dependencies rather than assuming lockstep.

## Engine and adapter history

| Line | Default relational engine | Datasource URL location |
|---|---|---|
| Prisma 6 | Rust query engine; driver adapters optional/preview | `schema.prisma` `datasource.url` |
| Prisma 7 | Driver adapters by default for relational datasources | `prisma.config.ts` / `prisma7.config.ts` |
| Prisma 8 RC | Verify the RC upgrade guide and release notes | Verify |

"Engine type" is not a cosmetic setting. It changes binary artifacts, platform targets, bundling, cold-start behavior, pool ownership and which connection URL parameters apply. Do not carry a 6.x `connection_limit` recipe into a 7.x adapter project, or a binary-target workaround into a library-engine build, without checking.

## Upgrade procedure

1. **Record the current matrix.** CLI, client, adapter, driver, Node, package manager, database and runtime platform.
2. **Read the upgrade guide for every major crossed.** Do not skip an intermediate major's breaking changes because the target version installs.
3. **Check Node and TypeScript requirements.** A new major may raise the minimum Node version or change module resolution.
4. **Inventory preview features.** A feature that became stable changes configuration; a removed preview flag fails validation.
5. **Upgrade both Prisma packages to the same target.** Update the lockfile and confirm one version resolves.
6. **Review adapter and driver changes.** Pool defaults, timeout names and prepared-statement behavior can change.
7. **Regenerate the client in a clean build.** Confirm the output path and that the artifact is shipped.
8. **Run migration checks on a copy.** `prisma validate`, `migrate status`, a diff and an apply against a disposable database.
9. **Run the application test suite and a smoke test** against a real database, including a transaction, a relation query and an error path.
10. **Roll back if needed.** Keep the previous lockfile and generated client; a code rollback must work with the schema as deployed.

## Compatibility matrix template

Fill this in before approving an upgrade:

| Item | Before | After | Evidence |
|---|---|---|---|
| `prisma` | 6.x.y | 7.x.y | `prisma -v` |
| `@prisma/client` | 6.x.y | 7.x.y | `node -p` |
| Adapter | `@prisma/adapter-pg` x | y | `package.json` |
| Driver | `pg` x | y | `package.json` |
| Node | 20.x | 22.x | `node -v` |
| TypeScript | 5.x | 5.y | `tsc -v` |
| Engine | Rust query engine | Driver adapter | `prisma -v`, generator |
| Preview features | list | list | `schema.prisma` |
| Database | PostgreSQL 15 | PostgreSQL 16 | `SHOW server_version` |
| Runtime | Containers | Serverless | Deployment config |

## Engine and binary targets

| Concern | What to check |
|---|---|
| Platform target | The engine or adapter must support the deploy platform and CPU architecture |
| Bundler | Serverless bundlers must include the generated client and any binary or native dependency |
| Read-only filesystem | The client must not need to write at runtime; generate at build time |
| Cold start | Binary size and initialization cost differ by engine |
| Image size | Engines and native drivers affect layer size; generic image optimization belongs to `devops-deployment` |
| Multiple platforms | A build for Linux must not ship a macOS binary target |

Prisma 7's adapter default removes the Rust query engine for relational databases, replacing it with the Node driver. That usually simplifies bundling but changes pool and timeout behavior. A project that still uses a classic engine must keep its binary targets and engine files consistent with the runtime.

## Preview features

- Treat a preview feature as unavailable until the installed version and the project's risk tolerance allow it.
- Removing a preview flag after stabilization can change defaults; test the behavior, not only the schema validation.
- A preview feature used in production needs a fallback plan and a note in the upgrade record.
- Do not present an RC line's preview behavior as stable. Prisma 8 was an RC (`8.0.0-rc.40`) on 2026-12-07.

## Read replicas

Read-replica routing is not automatic. Options include an official extension, a driver-level routing layer or explicit separate clients. Whatever the mechanism:

- route only reads that tolerate lag;
- send read-after-write traffic to the primary;
- monitor replication lag and fail over deliberately;
- account for replica connections separately in the pool budget;
- test the lag window, not only the happy path.

Do not describe a replica as a scaling fix without measuring the read/write ratio and the consistency requirement.

## Rollback

| Change | Rollback |
|---|---|
| Package upgrade | Restore the previous lockfile and generated client; redeploy |
| Engine/adapter switch | Restore the previous client construction and dependency set |
| Node major | Revert the runtime image or platform setting |
| Schema migration | Forward-fix or restore; a code rollback does not undo data |
| Config location (6→7) | Restore the old schema/config pair only if the CLI version matches |

Rollback must be tested with the schema currently deployed. A client downgrade against a migrated schema can fail even when the code is otherwise identical.

## Sources

- Prisma, *Prisma Config reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- Prisma, *Connection pool* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Database features* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/database-features
- Prisma, *CLI reference* (ORM v7, accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-cli-reference
- Prisma releases, accessed 2026-12-07: https://github.com/prisma/prisma/releases
