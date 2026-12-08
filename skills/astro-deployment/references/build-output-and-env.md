# Build output and environment

## When to load this reference

Load when configuring environment variables, separating build-time from runtime values, inspecting build output, or debugging a deployment that reads the wrong value.

## Build output

| Output mode | Directories | Contents |
|---|---|---|
| `static` (default) | `dist/` | Prerendered HTML, endpoints, hashed `_astro/` assets, copied `public/` files |
| `server` | `dist/client/`, `dist/server/` | Client assets and prerendered pages in `client`; the server entry and on-demand code in `server` |
| Node standalone | `dist/server/entry.mjs` | The runnable server; serves `dist/client/` itself |
| Node middleware | `dist/server/entry.mjs` exports `handler` | Your server must serve `dist/client/` |

Configure with `build.client` and `build.server` if the defaults do not fit. `outDir` changes the top-level directory.

Hashed assets under `_astro/` are content-addressed and safe to cache forever. HTML is not; it references the current hashes and should be revalidated.

## Environment values in Astro

Astro uses Vite's environment support.

```env
# .env
DB_PASSWORD=server-only
PUBLIC_API_URL=https://api.example.com
```

- `import.meta.env.PUBLIC_API_URL` is available in client and server code.
- `import.meta.env.DB_PASSWORD` is server-only.
- Only `PUBLIC_`-prefixed variables reach the client. Never put a secret there.
- Built-ins: `MODE`, `PROD`, `DEV`, `BASE_URL`, `SITE`, `SSR`.
- Values are statically replaced at build time.

File precedence (highest first among files): `.env.[mode].local`, `.env.[mode]`, `.env.local`, `.env`. Existing process variables win over files.

`astro dev` runs in `development`; `astro build` runs in `production`. Use `--mode` to select another file:

```bash
astro build --mode staging
```

`.env` files are not loaded in `astro.config.mjs`; read `process.env` or call Vite's `loadEnv()` there.

## Type-safe variables with astro:env

```ts
// astro.config.mjs
import { defineConfig, envField } from 'astro/config';

export default defineConfig({
  env: {
    schema: {
      API_URL: envField.string({ context: 'client', access: 'public' }),
      PORT: envField.number({ context: 'server', access: 'public', default: 4321 }),
      API_SECRET: envField.string({ context: 'server', access: 'secret' }),
    },
  },
});
```

```ts
import { API_URL } from 'astro:env/client';
import { API_SECRET } from 'astro:env/server';
```

Rules:

- `context` is `client` or `server`; `access` is `public` or `secret`.
- `client` + `secret` is impossible and rejected.
- Secret server variables are validated when `astro:env/server` is imported, so a build may need dummy values.
- `validateSecrets: true` validates on start instead.
- `getSecret('NAME')` reads a raw secret not in the schema.
- `astro:env` is a virtual module: unavailable in `astro.config.mjs` and standalone scripts.

## Runtime versus build time

- Client values are frozen into the bundle at build time. Changing one requires a rebuild.
- Server values may be read at runtime, depending on the adapter and route. A prerendered route captures them during the build.
- The Node adapter does not load `.env` at runtime. Inject variables through the process or container.
- Most adapters expose `process.env`; Deno uses `Deno.env.get()`; Cloudflare uses runtime bindings.
- One artifact can be promoted across environments only if all environment-specific values are read at runtime.

## Secret handling

- Keep `.env*` files out of version control (except committed defaults with no secrets).
- Do not bake secrets into container layers or client bundles.
- Rotate a secret if it was ever exposed, even if you also remove it.
- Audit what a third-party adapter or loader reads.

## Verification

```bash
rg -n "PUBLIC_|import.meta.env|astro:env|process.env" src astro.config.*
astro build
rg -n "<a known secret value>" dist/client   # expect no matches
```

- Confirm the built client bundle contains no secret.
- Confirm the runtime has each server variable.
- Confirm the prerendered HTML did not capture a value that should be dynamic.
