# Environment delivery and runtime config

## When to load this reference

Load when preparing environment variables for a deploy, when a value works in `nuxt dev` but not in production, or when deciding which configuration is baked into the artifact.

## Build time versus run time

| Read at | Mechanism | Consequence |
|---|---|---|
| Build | `process.env` in `nuxt.config`, `appConfig`, public keys inlined into the bundle | Value is frozen into `.output`; a change needs a rebuild |
| Run | `runtimeConfig` overridden by `NUXT_*` environment variables | Value can change per environment without rebuilding |

`.env` is loaded by the Nuxt CLI during dev, build and generate only. The built server does not read it. Production values come from the process, container, systemd unit or hosting dashboard. `nuxt preview` loads `.env` for convenience and does not represent production.

## Naming

For a declared key, the environment variable is the path uppercased with `_` separators and a `NUXT_` prefix:

| runtimeConfig path | Environment variable |
|---|---|
| `apiSecret` | `NUXT_API_SECRET` |
| `public.apiBase` | `NUXT_PUBLIC_API_BASE` |
| `public.siteUrl` | `NUXT_PUBLIC_SITE_URL` |
| `session.maxAge` | `NUXT_SESSION_MAX_AGE` |
| `app.baseURL` | `NUXT_APP_BASE_URL` |

The key must exist in `nuxt.config`. Undeclared variables are not exposed.

## Type casting

- By default Nitro casts values with `destr`: `4848e0` may become a number, `false` becomes a boolean, JSON becomes an object.
- To force a string, include literal quotes in the value itself: `NUXT_MY_VAR='"4848e0"'`. In a shell, keep the quotes as part of the value.
- Declaring a Standard Schema in `runtimeConfig` sets the type and can make a value required. The server refuses to start if a required value is missing.
- With `future.compatibilityVersion: 5`, values convert to the type of the default they replace, and nested object keys can be set individually.
- An empty variable is ignored for a key that cannot be empty.

Test the parsed type at startup; a silent cast is a common production bug.

## Secrets

- Private keys are top-level `runtimeConfig` entries. `public` entries ship to every browser in the payload.
- Leave private defaults empty in `nuxt.config`. A value written there is embedded in the server build.
- `runtimeConfig.app` and `runtimeConfig.appSecret` are reserved. `appSecret` is Nuxt's root secret: sessions and `deriveSecret` outputs depend on it. Set `NUXT_APP_SECRET` per environment, at least 32 random bytes, stable across instances and deploys within an environment. Changing it invalidates sessions and signatures.
- Generate with `openssl rand -base64 32`. Store it in the platform secret store, never in the repository, a Docker layer or a public build log.
- Rotate a leaked secret and invalidate what it protected.

## Environment manifest

Record one row per key before deploying:

| Key | `NUXT_*` name | Secret? | Dev | Staging | Production | Required |
|---|---|---|---|---|---|---|
| `apiSecret` | `NUXT_API_SECRET` | yes | from `.env` | secret store | secret store | yes |
| `public.apiBase` | `NUXT_PUBLIC_API_BASE` | no | `/api` | staging URL | production URL | yes |
| `databaseUrl` | `NUXT_DATABASE_URL` | yes | local | secret store | secret store | yes |
| `appSecret` | `NUXT_APP_SECRET` | yes | generated in dev | secret store | secret store | if sessions are used |

Also record non-`runtimeConfig` variables the process needs: `PORT`/`NITRO_PORT`, `HOST`/`NITRO_HOST`, `NODE_ENV`, `NITRO_PRESET`, shutdown settings and any database variables read directly by a driver.

## Delivery by target

- **Container:** pass secrets at run time (`docker run -e`, orchestration secrets), not in `ENV` layers or the image. `ENV` for non-secrets such as `PORT` is fine.
- **Serverless/edge:** set variables in the platform dashboard or infrastructure config. Some platforms require a redeploy to pick them up; check before assuming a live change.
- **Node/PM2:** use the process manager's environment, a systemd unit or a sourced secret file with restrictive permissions.
- **Static hosting:** runtime config cannot change after prerender. Anything needed by a static build must be present at build time, and public values are visible.

## Subpath deployments

Set `app.baseURL` or `NUXT_APP_BASE_URL` when the app is served under a subpath. Verify assets, API routes and canonical URLs all use it. If a reverse proxy exposes the same page at several public paths, Nuxt may rewrite the browser URL during hydration; the documented workaround deletes `nuxtApp.payload.path` in a server plugin, and it is only safe when the proxy handles assets and routing.

## Verification

- Print key names and parsed types at startup; never print secret values.
- Search the client payload and HTML for each private value: `curl -s http://localhost:3000/ | grep -i '<value>'` (use a fake marker, not the real secret).
- Start the built server with only production variables and confirm it refuses to start when a required one is missing.
- Change one variable and confirm the behavior changes without a rebuild.
- Confirm `.env` is not required at run time.

## Checklist

- [ ] Every key is declared and typed.
- [ ] Secrets are private, empty by default in config, and delivered at run time.
- [ ] `NUXT_APP_SECRET` is stable per environment, or the app does not use sessions.
- [ ] Casting behavior is verified, not assumed.
- [ ] No secret appears in the image, repository, payload or logs.
- [ ] The manifest covers all environments and non-`NUXT_` variables.
- [ ] Static targets have their values at build time.
