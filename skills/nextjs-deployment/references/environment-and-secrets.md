# Environment and secrets for Next.js deployment

## When to load this reference

Load when a deployment behaves differently from the build environment, a `NEXT_PUBLIC_` value is wrong after promotion, a secret may have entered an image or client bundle, or a runtime value is being captured during prerendering.

## Build-time versus runtime

| Value kind | When evaluated | Where it can be read | Deployment consequence |
|---|---|---|---|
| `NEXT_PUBLIC_*` | `next build`, inlined into client JS | Client and server | Frozen in the artifact; requires rebuild per environment |
| Server `process.env` during prerender | Build time | Server render only | Captured value may be wrong at runtime; route can be static |
| Server `process.env` after `connection()` | Request time | Server render only | Runtime-configurable; route becomes dynamic |
| Secret in runtime environment | Request time | Server only | Must not be in the image, build args or client bundle |
| `serverRuntimeConfig` / `publicRuntimeConfig` | Removed in Next.js 16 | Not available in 16 | Replace with `process.env` / `NEXT_PUBLIC_` before upgrading |

The central rule: anything needed to build the HTML is a build input; anything that varies per environment at request time must be read at request time.

## `NEXT_PUBLIC_` rules

- Only variables prefixed `NEXT_PUBLIC_` are exposed to the browser. Next.js replaces direct references such as `process.env.NEXT_PUBLIC_API_URL` with the build-time value.
- Dynamic lookups are **not** inlined: `process.env[name]` and `const env = process.env; env.NEXT_PUBLIC_X` will not work as expected in client code.
- The value is embedded in the JavaScript bundle. It is not a secret, even if the name sounds private.
- Changing a `NEXT_PUBLIC_` value requires a new build. Promoting one image to another environment keeps the old value.
- Prefer a server endpoint or runtime configuration endpoint for values that differ by environment and are needed by the client.

A common leak is a build arg or CI variable named like a secret that is also referenced as `NEXT_PUBLIC_`. Review the client bundle for tokens, internal hostnames and credentials before shipping.

## Runtime reads on Next.js 16

`serverRuntimeConfig` and `publicRuntimeConfig` are removed in Next.js 16. Read server values from `process.env`, and force a request-time read when the route would otherwise prerender:

```tsx
import { connection } from 'next/server'

export default async function Page() {
  await connection()
  const value = process.env.RUNTIME_CONFIG
  return <p>{value}</p>
}
```

`connection()` waits for an incoming request and opts the render into dynamic behaviour. Use it only when the value truly must be request-time; it gives up static generation for that route. Cookies, headers and other request APIs also opt into dynamic rendering, but do not add them just to force a runtime read.

On Next.js 15 and earlier, `serverRuntimeConfig`/`publicRuntimeConfig` may still exist, but they are on the removal path. Do not introduce them in a project that will upgrade; use environment variables now.

## Environment file load order

Next.js loads, stopping at the first match:

1. `process.env`
2. `.env.$(NODE_ENV).local`
3. `.env.local` (not for `NODE_ENV=test`)
4. `.env.$(NODE_ENV)`
5. `.env`

`.env.local` is for local overrides and should be git-ignored. `.env.test` can be committed for deterministic tests. `.env` files are loaded from the project root, not from `src/`.

## Standalone output and `.env` copies

`output: "standalone"` copies `.env` and `.env.production` into `.next/standalone`. At runtime, values set when `server.js` starts take precedence, and unset variables fall back to the copied files.

This has two consequences:

- A secret in `.env`/`.env.production` ships inside the image. Keep only non-secret defaults there, or delete the copies after build.
- `.env.local` and `.env.production.local` are **not** copied. Their values apply at build time (prerendering and `NEXT_PUBLIC_` inlining) but not to request-time server code unless the runtime environment provides them.

To remove the copies:

```bash
rm -f .next/standalone/.env .next/standalone/.env.production
```

If you remove them, set every required runtime variable at startup. In a monorepo with `outputFileTracingRoot`, the copies may sit under a package subdirectory.

## Docker and build args

- Do not pass `DATABASE_URL`, API keys or tokens as Docker build args. Build args are recorded in image history and can be read from the image.
- Do not copy `.env*` into the build context. Add them to `.dockerignore`.
- If a build truly needs data to prerender, use a build-time secret store with scoped access, or move the data access to request time. Prefer the latter.
- Inject runtime secrets through the orchestrator's secret mechanism or a secret manager, not a committed env file.
- Use BuildKit secrets (`RUN --mount=type=secret`) only when a build step genuinely needs a credential, and ensure the secret is not persisted in a layer.
- Rotate any secret that was exposed in a build arg, layer, log or client bundle. Removing the line is not enough.

## One image across environments

A single image can be promoted only when environment-specific values are read at runtime. That means:

- no environment-specific `NEXT_PUBLIC_` values baked at build time;
- no prerendered page that captured an environment-specific server value;
- runtime secrets injected by the platform;
- the same build ID and deployment ID strategy across the promotion path.

If the app needs per-environment public configuration, serve it from a small runtime endpoint or inject it into the HTML at request time. Do not rebuild silently and call it a promotion.

## Tainting and client boundaries

Next.js supports the taint API to prevent sensitive objects or values from being passed to Client Components. Use it for server-only configuration and data objects, especially in a codebase where a client boundary may be added later.

Tainting is a safety net, not a substitute for reviewing what crosses the boundary. Serialized props still reach the browser; a tainted object should fail the render rather than leak.

## Rotation and verification

- Rotate `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` with a coordinated deploy. All instances must use the same key; rotating one replica breaks actions routed to it.
- Rotate API keys and database credentials independently of the application build where possible. Confirm the runtime reads the new value without a rebuild.
- After a configuration change, verify the rendered page and the client bundle, not only the process environment.
- Search the built client output for known secret prefixes and internal hostnames as a final check.
- Record which values are build-time and which are runtime in the deployment documentation.

## Verification checklist

- [ ] Every `NEXT_PUBLIC_` value is non-secret and correct for the built environment.
- [ ] No secret appears in the client bundle, image layers, build logs or repository.
- [ ] Runtime values are read after `connection()` or another request-time API where required.
- [ ] `.env`/`.env.production` copies in standalone output contain no secrets, or were removed.
- [ ] The runtime environment supplies every value removed from the image.
- [ ] A promoted image reads the new environment's values without a rebuild.
- [ ] The Server Function encryption key is identical across instances.
- [ ] A leaked value has been rotated, not only deleted.

## Sources

- Next.js, *Environment Variables* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/guides/environment-variables
- Next.js, *Self-hosting* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/guides/self-hosting
- Next.js, *output* (last updated 2026-12-01; checked 2026-12-07): https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- Next.js, *How to upgrade to version 16* (last updated 2026-12-04; checked 2026-12-07): https://nextjs.org/docs/app/guides/upgrading/version-16
- Next.js, *Caching* (last updated 2026-12-03; checked 2026-12-07): https://nextjs.org/docs/app/getting-started/caching
