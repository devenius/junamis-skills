# Better Auth configuration, adapters and mounting

## When to load this reference

Load when choosing a database adapter or runtime, initialising the server, generating the schema, mounting the handler, creating the client, or drawing the server/client boundary. It names the decisions and the evidence to check; it does not repeat installation steps that belong to `better-auth-setup` or session policy that belongs to `better-auth-sessions`.

## Server initialisation

The shape is stable across recent releases: one `betterAuth` call returns an object with a `handler` and an `api` surface.

```ts
import { betterAuth } from "better-auth";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: /* adapter or connection */,
  emailAndPassword: { enabled: true },
  socialProviders: { /* only what the product needs */ },
  plugins: [ /* only what the product needs */ ],
});
```

| Value | Rule | Failure if wrong |
|---|---|---|
| `baseURL` | Set explicitly per environment; do not rely on request inference in production | Wrong cookie origin and callback URLs |
| `basePath` | Default `/api/auth`; change only with a matching client base URL | Client calls a path the handler does not serve |
| `secret` | At least 32 high-entropy characters from the environment | Startup error in production, or insecure development sessions |
| `secrets` | Versioned list or `BETTER_AUTH_SECRETS` for rotation | Rotation invalidates encrypted data |
| `trustedOrigins` | Exact origins, no shared wildcard | CSRF and redirect exposure |

The secret resolves from `BETTER_AUTH_SECRET`, then `AUTH_SECRET`, and production refuses to start without one. Generate with `openssl rand -base64 32`. Never place it in a public or client-exposed variable.

## Adapter selection

| Adapter | Initialise with | Best fit | Check before choosing |
|---|---|---|---|
| Built-in Kysely | A `pg` `Pool`, `mysql2` pool or `better-sqlite3` database | New projects, direct SQL control, CLI-managed migrations | `auth migrate` is the only adapter that can apply schema directly. |
| Drizzle | `drizzleAdapter(db, { provider: "pg" \| "mysql" \| "sqlite" })` | Existing Drizzle schema and migration pipeline | Provider string, relation definitions, migrations run by Drizzle Kit. |
| Prisma | `prismaAdapter(prisma, { provider: "postgresql" \| ... })` | Existing Prisma client and migrate workflow | Prisma major (including driver-adapter changes), relation names, migrations run by Prisma. |
| MongoDB | `mongodbAdapter(client.db(), { client })` | Document model already in MongoDB | Transaction availability, index creation, no relational joins. |
| Community adapter | Its documented factory | A database not covered above | Maintenance, version compatibility and security review. |

Do not assume a database URL is an adapter. The built-in adapter needs a driver instance; the ORM adapters need the ORM client.

## Runtime selection

| Runtime | Works when | Watch for |
|---|---|---|
| Node long-running | Adapter pool, background tasks, full crypto | Connection pool sizing and graceful shutdown. |
| Serverless functions | HTTP driver or a pooler; short-lived connections | Cold starts, connection exhaustion, per-invocation secret access. |
| Edge / Workers | Fetch-compatible driver and no Node-only dependency | Crypto APIs, adapter support, no filesystem or long-lived pool. |
| Bun / Deno | Supported runtime and adapter | Package resolution and native driver differences. |

If a plugin or adapter pulls a Node-only module into the handler graph, the build may pass and the runtime still fail. Check the deployed runtime, not only the local one.

## Schema generation and migration

| Adapter | Generate | Apply |
|---|---|---|
| Built-in Kysely | `npx auth@latest generate` produces SQL | `npx auth@latest migrate`, or run the SQL yourself |
| Drizzle | `npx auth@latest generate` produces Drizzle schema | Drizzle Kit migration and your normal deploy step |
| Prisma | `npx auth@latest generate` produces Prisma models | `prisma migrate` and your normal deploy step |
| MongoDB | Generate or create collections per the adapter guide | Index creation before first indexed write |

Review the generated change for:

- core tables `user`, `session`, `account`, `verification`;
- plugin tables and columns added by each registered plugin;
- unique constraints on identifiers and account/provider pairs;
- indexes used by session lookup and verification cleanup;
- foreign keys and delete behaviour;
- column types and nullability against the existing data.

Runtime schema validation compares the configured schema with what the code writes. Disabling it hides drift; do not disable it to silence a real mismatch.

## Handler mounting

| Framework | Route file | Export |
|---|---|---|
| Next.js App Router | `app/api/auth/[...all]/route.ts` | `export const { POST, GET } = toNextJsHandler(auth)` |
| Next.js Pages Router | `pages/api/auth/[...all].ts` | `toNodeHandler(auth.handler)` with `bodyParser: false` |
| Hono | Any `app.on(["POST","GET"], "/api/auth/*", ...)` | `auth.handler(c.req.raw)` |
| Express 5 | `app.all('/api/auth/{*any}', toNodeHandler(auth))` | Body parsing mounted after the handler |
| SvelteKit | `hooks.server.ts` | `svelteKitHandler({ event, resolve, auth, building })` |
| Astro | `pages/api/auth/[...all].ts` | `GET` and `POST` returning `auth.handler(ctx.request)` |
| Generic Fetch | Any router with a catch-all | `auth.handler(request)` |

Mounting checklist:

- [ ] The route matches `basePath` exactly, including any custom path in `baseURL`.
- [ ] The route is excluded from caching, static generation, rewrites and unrelated body parsing.
- [ ] Middleware does not redirect or rewrite the auth path before the handler sees it.
- [ ] A real unauthenticated request returns an auth response, not HTML and not a 404.
- [ ] Cookies are set on the deployed host and survive a second request.

## Client creation

| Framework | Import | Notes |
|---|---|---|
| React | `better-auth/react` | `createAuthClient({ baseURL })`; `useSession` for UI state only. |
| Vue / Svelte / Solid | `better-auth/vue`, `/svelte`, `/solid` | Framework entry points; Vue and Solid are planned in this catalog. |
| Vanilla | `better-auth/client` | Works without a framework binding. |

- Pass the full base URL including any custom path when the client is on another origin.
- Add the matching client plugin for every server plugin whose endpoints the UI calls.
- Keep the client module free of the server secret, adapter, database URL and provider client secrets.
- Treat `useSession` as rendering state. A protected mutation re-checks identity and authorization on the server.

## Module boundary checklist

- [ ] `auth.ts` lives in a server-only location and is not imported by a client component.
- [ ] Environment validation fails fast on a missing secret or base URL.
- [ ] The client file imports only `better-auth/*` client entry points and public configuration.
- [ ] The build output and client bundle contain no secret, database URL or server-only import.
- [ ] Server helpers that read the session accept request headers explicitly.
- [ ] Jobs, webhooks and scripts use the server API with an explicit identity, not a browser cookie assumption.

Version note: adapter factories, framework helpers and CLI flags change. Verify each import against the installed package before shipping a snippet.

## Sources

- Better Auth, *Installation* — server initialisation, environment variables, handler and client examples, https://www.better-auth.com/docs/installation — accessed 2026-12-08.
- Better Auth, *Database* — adapter list, CLI generate/migrate, core schema and validation, https://www.better-auth.com/docs/concepts/database — accessed 2026-12-08.
- Better Auth, *Options reference* — `baseURL`, `basePath`, `secret`, `advanced` and adapter options, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Better Auth, *CLI* — command and flag behaviour, https://www.better-auth.com/docs/concepts/cli — accessed 2026-12-08.
- Better Auth, *Repository* — adapter source and framework helpers for the installed tag, https://github.com/better-auth/better-auth — accessed 2026-12-08.
