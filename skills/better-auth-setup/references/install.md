# Installing Better Auth and mounting the handler

## When to load this reference

Load when adding Better Auth to a project for the first time, when the packages are installed but the handler or client is not wired, or when an existing mount has to move to another framework or route. Adapter and schema decisions are in `adapters-and-schema.md`; version alignment is in `upgrades.md`.

## Package plan

| Need | Package or entry point | Notes |
|---|---|---|
| Server | `better-auth` | `better-auth/minimal` with an adapter when bundle size matters. |
| Client | `better-auth/client` or the framework entry (`/react`, `/vue`, `/svelte`, `/solid`) | Only the client entry may enter a client bundle. |
| Adapter | Built into the server package for Kysely, Drizzle, Prisma and MongoDB | The ORM or driver package is separate. |
| Plugin | `better-auth/plugins` and the matching `*/client/plugins` | Server and client halves must be added together. |
| CLI | `auth` via `npx`, `pnpm dlx`, `yarn dlx` or `bun x` | Version-matched generation. |

Install the package in the server workspace and in the client workspace separately when they are split. A monorepo should resolve one copy; check with the package manager's tree command.

## Environment contract

| Variable | Required | Rule |
|---|---|---|
| `BETTER_AUTH_SECRET` | Yes in production | At least 32 high-entropy characters; `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | Strongly recommended | Canonical origin per environment; do not rely on request inference. |
| Database URL | Yes | Runtime role with least privilege; separate migration role. |
| Provider client ID/secret | Per provider | Server-side only; exact callback per environment. |

Production refuses to start without a secret. A development fallback is not a production value. Validate all of these at boot and fail closed.

## Server instance

```ts
// server-only module, for example src/lib/auth.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg" }),
  emailAndPassword: { enabled: true },
  // providers, plugins and trusted origins only where required
});
```

- Export the instance as `auth` or a default export so the CLI can find it.
- Keep it out of any module that a client component imports.
- The CLI searches common locations (`auth.ts` at the root, under `lib/`, `utils/`, `src/`, `app/` or `server/`); use `--config` when the layout differs.

## Handler mounting checklist

| Check | Why |
|---|---|
| Route path equals `basePath`, default `/api/auth` | The client and provider callbacks target that path. |
| Catch-all segment, not one route per endpoint | Better Auth serves the whole auth surface under one base. |
| `GET` and `POST` both exported | Different endpoints use different methods. |
| Body parsing not applied before the handler | A consumed stream yields empty bodies. |
| No caching, static generation or ISR on the route | Auth responses are per-request and set cookies. |
| Middleware does not redirect or rewrite the path | An auth redirect loop or 404 is the usual symptom. |
| Provider callback URL registered exactly | Mismatch fails the OAuth exchange. |

For Next.js Pages Router, disable the built-in body parser:

```ts
export const config = { api: { bodyParser: false } };
```

For Express 5, the wildcard syntax changed; use the named catch-all form and mount `express.json()` after the auth handler.

## Client creation checklist

- [ ] Import from the framework client entry, not the server package.
- [ ] Pass `baseURL` including any custom path when the client is on another origin.
- [ ] Add the client plugin for every server plugin the UI calls.
- [ ] Keep provider secrets and the auth secret out of the module.
- [ ] Use `useSession`/`getSession` for rendering; re-check identity and authorization on the server for mutations.
- [ ] Rebuild the client after any server plugin or version change.

## First-run verification

1. Start the app against a disposable database and confirm startup validation passes.
2. Request the auth base path directly; expect an auth response, not HTML.
3. Sign up with a synthetic account and inspect `Set-Cookie` on the deployed-like origin.
4. Call a server route that reads the session and confirm it resolves the new user.
5. Restart the process with the same secret and confirm the session still resolves.
6. Sign out and confirm the cookie is cleared with the same name, path and domain.
7. Remove the secret in a scratch environment and confirm startup fails rather than using a fallback.

## Report template

| Item | Value |
|---|---|
| Resolved versions | server / client / core / adapter / plugins |
| Adapter and ORM | factory, provider string, database version |
| Schema change | tables and columns added, migration command |
| Handler | framework, route file, observed response |
| Client | entry point, base URL, plugins |
| Environment | variables required per environment |
| Tests run | commands and results |
| Not verified | items the environment did not allow |

Never state that a migration or flow test passed unless it was executed. If the project environment is unavailable, provide the exact commands for the user and label them as not run.

Version note: framework route conventions and helper exports change by major. Verify the helper name against the installed framework adapter and the framework's own documentation.

## Sources

- Better Auth, *Installation* — package install, environment variables, instance, handler and client tabs, https://www.better-auth.com/docs/installation — accessed 2026-12-08.
- Better Auth, *CLI* — config discovery and `--config`, https://www.better-auth.com/docs/concepts/cli — accessed 2026-12-08.
- Better Auth, *Options reference* — `baseURL`, `basePath`, `secret`, https://www.better-auth.com/docs/reference/options — accessed 2026-12-08.
- Next.js, *Route Handlers* — route file conventions and caching, https://nextjs.org/docs/app/building-your-application/routing/route-handlers — accessed 2026-12-08.
- Express, *Migrating to Express 5* — path matching changes, https://expressjs.com/en/guide/migrating-5.html — accessed 2026-12-08.
