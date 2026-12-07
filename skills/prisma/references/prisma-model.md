# Prisma architecture and version model

## When to load this reference

Load when you need to establish what a Prisma project actually runs: installed major, schema/config layout, generator output, engine type, driver adapter, and the behavior differences that make version-specific advice safe. Also load before recommending a command, config key or import path.

## 1. The four moving parts

| Part | What it owns | Typical location | Common mistake |
|---|---|---|---|
| Schema | Models, relations, indexes, datasource provider, generator | `prisma/schema.prisma`, a schema folder, or a multi-file `.prisma` set | Treating schema defaults as reviewed domain decisions |
| CLI config | Schema/migrations paths, datasource URL, seed, shadow DB | `prisma.config.ts`; some 7.10+ projects use `prisma7.config.ts` | Assuming `.env` is loaded automatically |
| Generated client | TypeScript query API and model types | Explicit generator `output`, e.g. `src/generated/prisma` | Importing a stale or second copy |
| Runtime adapter | Connections and SQL execution | `@prisma/adapter-*` passed to `new PrismaClient({ adapter })` | Sizing the adapter pool from v6 URL math |

The database remains the system of record. Prisma does not create indexes beyond what the schema declares, does not enforce authorization, and does not decide isolation for you.

## 2. Discover before advising

Run from the package that owns the Prisma dependency, not from a guessed repository root.

```bash
node -p "require('prisma/package.json').version"
node -p "require('@prisma/client/package.json').version"
pnpm list prisma @prisma/client @prisma/adapter-pg @prisma/adapter-mariadb --depth 0
rg -n "generator |datasource |relationMode|previewFeatures|engineType|output" --glob '*.prisma'
rg -n "prisma.config|PrismaClient|adapter" --glob '!node_modules'
npx prisma validate
npx prisma migrate status
```

Record the provider and server version separately from the ORM version. A PostgreSQL 19 server with Prisma 7 is a different support matrix from a Prisma 6 project on PostgreSQL 14.

## 3. Major-version matrix

| Area | 6.x | 7.x (stable line at 7.10.1) | 8.0 RC (pre-release) |
|---|---|---|---|
| Query execution | Rust query engine default | Driver adapters default for relational databases; query compiler path | Contract-based client and runtime |
| Generator | `prisma-client-js` into `node_modules` | `prisma-client` default; explicit `output` required | Different generated contract artifacts |
| Datasource URL | `url = env("DATABASE_URL")` in schema | `datasource.url` in `prisma.config.ts` | Contract/config model differs |
| `.env` | CLI loads it | Not loaded implicitly; use `dotenv/config` or env injection | Verify upgrade guide |
| Config keys | `directUrl`, config `engine`, `adapter` supported | `directUrl`, config `engine`, `adapter` removed | Verify upgrade guide |
| CLI | `migrate dev`, `migrate deploy`, `db push` | Same command family | Renamed commands (`db migrate`, `contract emit`, and others); 7-era commands fail with `CLI.V7_COMMAND` |
| Stability | Supported line | Stable line | Release candidate; not a production default |

Do not infer the major from a lockfile alone if the generated client lives in another workspace package. Check both `prisma` and the package that constructed the client.

## 4. Generator and output

A v7 generator usually looks like this:

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
  runtime  = "nodejs"
  // moduleFormat = "esm"
  // previewFeatures = ["relationJoins"]
}
```

- `output` is required for `prisma-client`; there is no magic `node_modules` generation.
- `runtime` values include `nodejs`, `deno`, `bun`, `workerd`/`cloudflare`, `vercel-edge`/`edge-light`, and `react-native`. The runtime must match the deployment target.
- `moduleFormat` and `importFileExtension` matter for ESM/CJS and for runners such as `tsx`. A `Cannot find module './internal/class.js'` error is a resolver/extension mismatch, not a database error.
- Import server code from `generated/prisma/client`, shared types from `browser` or `models`, and enums from `enums`. Never import from `internal/*`.

The old `prisma-client-js` generator still exists but is deprecated in v7; it requires `@prisma/client` and generates into `node_modules`. Treat its presence as a compatibility fact and an upgrade candidate, not as the default for new work.

## 5. Engine and driver adapters

In v7, a relational client is normally constructed with an adapter:

```ts
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 300_000,
});

export const prisma = new PrismaClient({ adapter });
```

The adapter owns the pool. v7 `pg` defaults documented by Prisma are `max: 10`, `connectionTimeoutMillis: 0` (no acquire/connect timeout), `idleTimeoutMillis: 10s`, `maxLifetimeSeconds: 0`. Those defaults are not a capacity plan; see [deployment and pooling](deployment-and-pooling.md).

`engineType = "client"` denotes the TypeScript query compiler path in v7-era generators. Do not claim a Rust binary is present or absent without checking the installed generator output and package docs for that exact version.

## 6. CLI and config layout

A v7 config commonly looks like:

```ts
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: env("DATABASE_URL") },
});
```

- Paths resolve relative to the config file, not the shell's working directory.
- `env()` throws when the variable is absent. `prisma generate` loads the config too, so CI that only generates types may need `process.env.DATABASE_URL ?? ""` or a different config.
- `migrations.initShadowDb` and `externalTables` are advanced options; confirm they exist in the installed version before recommending them.
- Prisma Studio and migration commands may need `--config` when run from a subdirectory with `npx`.

## 7. Architecture review checklist

- [ ] Installed `prisma`, `@prisma/client`, generator and adapter versions recorded.
- [ ] Database provider, server version and connection limit recorded.
- [ ] Schema location and single/multi-file layout confirmed.
- [ ] Config file found and its schema/migrations/datasource paths verified.
- [ ] Generated output location, import path and build step confirmed.
- [ ] Runtime target matches generator `runtime`.
- [ ] Migration mode per environment named (reviewed migrations vs `db push`).
- [ ] Preview features listed, with the version that supports them.
- [ ] Version-specific claims tied to the installed major, not to `latest`.

## Sources

- Prisma, *Overview of Prisma Schema* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview
- Prisma, *Generators* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-schema/overview/generators
- Prisma, *Config API* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/reference/prisma-config-reference
- Prisma, *Connection pool* (v7; accessed 2026-12-07): https://www.prisma.io/docs/orm/v7/prisma-client/setup-and-configuration/databases-connections/connection-pool
- Prisma, *Releases and upgrade guides* (accessed 2026-12-07): https://github.com/prisma/prisma/releases
- npm registry, `prisma` dist-tags (observed 2026-12-07): `latest: 8.0.0-rc.40`, `prev: 7.10.1`
