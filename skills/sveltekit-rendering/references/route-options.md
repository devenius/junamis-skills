# Route options

## When to load this reference

Load when building or changing the effective `ssr`/`csr`/`prerender`/`trailingSlash`/`config` matrix for a route tree, or when an option seems not to apply.

## Where options live

```js
// src/routes/+layout.js  (root defaults for everything)
export const ssr = true;
export const csr = true;
export const prerender = false;
export const trailingSlash = 'never';
```

```js
// src/routes/(marketing)/+layout.js  (override for a group)
export const prerender = true;
```

```js
// src/routes/(app)/admin/+page.js  (override for one page)
export const ssr = false;
```

Options can also be exported from `+page.server.js`, `+layout.server.js` and, for `prerender` and `trailingSlash`, `+server.js`. A child overrides its parent.

## Inheritance

```text
+layout.js            ssr=true  csr=true  prerender=false
  (marketing)/+layout  prerender=true
    /pricing           -> ssr=true csr=true prerender=true
  (app)/+layout        ssr=true
    /admin/+page.js    ssr=false
      /admin/settings  -> ssr=false csr=true prerender=false
```

Build the matrix explicitly. Do not assume a value from the root applies everywhere.

## Option details

### `prerender`

- `true`: generate HTML at build time, exclude from the dynamic manifest.
- `false`: render per request (or client-side, depending on `ssr`).
- `'auto'`: generate at build time but keep it in the manifest so it can also be server-rendered.
- Applies to `+server.js` too; a server route inherits prerenderability from pages that fetch it.
- The prerenderer crawls `<a href>` links from the root; use `config.prerender.entries` or an `entries` function for dynamic routes not linked.
- Prerendered routes must not read cookies, per-user data or request state.

### `ssr`

- `true` (default): render to HTML on the server, then hydrate.
- `false`: send an empty shell; the browser renders. Useful only when the route genuinely cannot render on the server.
- Not recommended as a global default unless the app is intentionally an SPA.

### `csr`

- `true` (default): ship and run client JavaScript.
- `false`: ship no JavaScript. Scripts in components are removed, forms cannot be enhanced, links do full-page navigation, HMR is disabled.
- You can enable CSR only in development:

```js
import { dev } from '$app/env';
export const csr = dev;
```

(`$app/environment` is the older name.)

### `trailingSlash`

- `'never'` (default): redirect `/about/` to `/about`.
- `'always'`: keep the slash.
- `'ignore'`: serve both; discouraged because relative URLs differ and SEO treats them as distinct.
- Affects prerendered file names: `'always'` → `about/index.html`; otherwise `about.html`.
- Align with the host/CDN redirect policy so there is no loop.

### `config`

Adapter-specific runtime configuration, e.g. `{ runtime: 'edge' }` on a platform adapter. Import the adapter's `Config` type for safety. Consult the adapter documentation.

## Verification

```bash
rg -n "export const (ssr|csr|prerender|trailingSlash|config)" src/routes
curl -sI http://localhost:3000/about/   # expect a redirect for trailingSlash='never'
curl -s  http://localhost:3000/about    # expect full HTML unless ssr=false
```

Record the matrix in the task report. For every non-default value, write one sentence: the constraint that requires it and the fallback if it is unavailable.
