# Environment and configuration

Load when declaring environment variables, choosing between static and dynamic values, fixing origin/proxy behavior, or setting caching headers.

## Environment modules

### SvelteKit 3 (current)

Declare values in `src/env.ts`:

```ts
import { defineEnvVars } from '@sveltejs/kit/env';
import * as v from 'valibot';

export const variables = defineEnvVars({
  DATABASE_URL: { schema: v.pipe(v.string(), v.url()) },
  PUBLIC_ORIGIN: {
    public: true,
    schema: v.pipe(v.string(), v.url())
  },
  SHOW_DEBUG_OVERLAY: {
    public: true,
    static: true,
    schema: v.pipe(v.optional(v.string(), ''), v.transform((s) => s !== ''))
  }
});
```

- Import private values from `$app/env/private`; they cannot be imported into browser code.
- Import public values from `$app/env/public`, or use `%sveltekit.env.NAME%` in `src/app.html`.
- `defineEnvVars` returns its argument unchanged; it exists for typing and validation.
- `static: true` inlines the value at build time (dead-code elimination, but a rebuild is needed to change it). Dynamic is the default.
- `schema` accepts a Standard Schema validator or a function that returns the value or throws. Invalid values fail the build or startup.
- Use `building` from `$app/env` when a value is optional at build but required at runtime.

### SvelteKit 2 (legacy)

- `$env/static/private` and `$env/static/public` - inlined at build.
- `$env/dynamic/private` and `$env/dynamic/public` - read at runtime.
- Public values must start with the configured public prefix (`PUBLIC_` by default in SvelteKit 2).
- `.env` files are loaded by Vite in dev and build, not automatically in production.

Do not mix generations in new code. A migration should declare the same names in `src/env.ts` and replace imports deliberately.

## Secrets

- Never place a secret in a `public` variable, `app.html`, a client component or a URL.
- Do not commit `.env`; commit an `.env.example` with names and no values.
- Set values per environment in the platform's secret store.
- Add a release check that greps the client output for a sentinel secret.
- Rotate immediately if a secret reaches a bundle or log.

## Origin and proxy

- `paths.origin` (SvelteKit 3) pins the app origin for CSRF checks, URL construction and prerendering.
- `adapter-node` reads `ORIGIN` at runtime when `paths.origin` is unset, or derives the origin from `host` plus `PROTOCOL_HEADER`/`PORT_HEADER`.
- Only trust `PROTOCOL_HEADER`, `HOST_HEADER`, `PORT_HEADER`, `ADDRESS_HEADER` and `XFF_DEPTH` behind a proxy you control. Otherwise clients spoof them.
- `XFF_DEPTH` counts trusted proxies and makes `getClientAddress()` read from the right, avoiding spoofed left-most entries.
- A mismatch shows up as `Cross-site POST form submissions are forbidden` on form POST.

## Caching headers

Set headers in a server `load` with `setHeaders`, from `+server` in the `Response`, or in `handle`:

| Content | Suggested policy |
|---|---|
| Hashed `_app/immutable/*` assets | `public, max-age=31536000, immutable` |
| Static images/fonts with stable URLs | Long max-age, or versioned filenames |
| HTML for public, non-personalized pages | Short max-age with revalidation, or CDN rules |
| Authenticated HTML or JSON | `private, no-store` (or a deliberate `Vary`) |
| Responses that set cookies | Do not cache |
| API JSON | Explicit policy per endpoint; `Vary` on negotiated headers |

- `setHeaders` can set a given header only once and cannot set `set-cookie`.
- `GET` responses from `+server` include `Vary: Accept` when content negotiation applies.
- ISR/CDN caching must only apply to routes where every visitor sees the same content.
- Purge or bypass deliberately during incidents; stale HTML referencing new hashed assets is a common deploy failure.

## Configuration location

| Option | SvelteKit 3 | SvelteKit 2 |
|---|---|---|
| Adapter | `sveltekit({ adapter })` in `vite.config.js` | `svelte.config.js` |
| `paths` | `sveltekit({ paths })` | `svelte.config.js` `kit.paths` |
| `csrf` | `sveltekit({ csrf })` | `svelte.config.js` `kit.csrf` |
| Prerender defaults | `sveltekit({ prerender })` | `svelte.config.js` `kit.prerender` |
| Env declarations | `src/env.ts` + `$app/env/*` | `$env/*` modules |

Verify against the installed version instead of assuming.

## Verification

- Build, then search client assets for every private value's sentinel.
- Start the production artifact with the real environment and request a route that reads each variable.
- Send a same-origin and a cross-origin POST and observe the CSRF behavior.
- Inspect response headers for `Cache-Control`, `Vary` and `Set-Cookie`.
- Change a dynamic value without rebuilding and confirm the new value is used; change a static value and confirm a rebuild is required.
