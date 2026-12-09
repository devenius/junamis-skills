# Frameworks and Oxygen deployment

Checked 2026-12-09. Hydrogen `2026.10.x`.

## Framework roles

Hydrogen is a library, not a framework. Your framework owns routing, data loading, rendering and UI; Hydrogen owns Shopify primitives and a small set of request handlers.

| Starter | Stack | Host | Notes |
|---|---|---|---|
| React Router template | React Router 7 in framework mode | Oxygen | Shopify's starter; deploy from the Shopify admin |
| Vercel Shop | Next.js 16 App Router | Vercel | Maintained by Vercel, built on Hydrogen |

The same primitives also fit Nuxt, Astro, SvelteKit and SolidStart; the Hydrogen repository has development examples for them, but they are not starter templates. UI examples in the docs come in vanilla JavaScript, React and Vue. React examples are client components; in Next.js add `'use client'` at the top of the file.

## Request-handler wiring

Call `handleShopifyRoutes()` in the request entry point before your router:

- It owns Shopify's standard paths: product and collection redirects, cart and checkout routes, cart permalinks, and `/account/*` when the account handlers are registered.
- Pass the same request context, storefront client, route templates and handler groups (`cartHandlers`, `customerAccountHandlers`) that the rest of the request uses.
- Apply `requestContext.applyResponseHeaders()` at the final response boundary. Customer Account API reads mark the response personalized.
- Commit the session after the router runs, copying the response first if headers are immutable.

Where the entry point lives differs by framework:

- **React Router:** `server.ts` Worker entry, root middleware and loaders receive the full `Request`.
- **Next.js:** `proxy.ts` for the handlers; Server Components receive headers, not a `Request`, so build one from `SITE_ORIGIN` and `headers()`.

## Oxygen runtime

Oxygen is Shopify's hosting platform for Hydrogen storefronts. It runs a module Web Worker, not a Node server, and expects:

- an entry point at `server.ts` exporting a `fetch(request, env, executionContext)` handler;
- one bundled server module (`dist/server/index.js`) with no server code splitting;
- one directory of client assets (`dist/client`).

The Worker opens the cache and binds `waitUntil` per request, then passes them to the framework's request handler:

```ts
const routerContext = new RouterContextProvider();
routerContext.cache = await caches.open('hydrogen');
routerContext.waitUntil = executionContext.waitUntil.bind(executionContext);
```

Environment variables come from the storefront configuration, not `.env`. The Hydrogen channel injects the Storefront and Customer Account values; locally, link and pull them:

```bash
npx shopify hydrogen link
npx shopify hydrogen env pull
```

## Runtime differences from Node

Replace Node-only code with Web APIs:

- `Buffer`, `node:*` modules, Node streams and the filesystem are unavailable.
- React Router: render with `renderToReadableStream`, not `renderToPipeableStream`, and remove `@react-router/node` and `@react-router/serve`.
- Pass the Cache API directly; do not wrap it in an adapter or use a process-local LRU, because a Worker may run many isolates.

## MiniOxygen

MiniOxygen is the local Oxygen runtime and Vite plugin. Use version 4.2.0 or later with the Oxygen Worker types.

```bash
npm install -D @shopify/mini-oxygen @shopify/oxygen-workers-types @shopify/cli
```

```ts
// vite.config.ts
import {reactRouter} from '@react-router/dev/vite';
import {oxygen} from '@shopify/mini-oxygen/vite';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [oxygen(), reactRouter()],
  build: {assetsInlineLimit: 0},
  ssr: {
    optimizeDeps: {
      include: ['react', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'react-dom', 'react-dom/server', 'react-router'],
    },
  },
});
```

`ssr.optimizeDeps` avoids CommonJS errors such as `module is not defined`; `assetsInlineLimit: 0` supports a strict Content Security Policy. MiniOxygen loads `.env` files and passes them as the Worker `env`.

## Build and deploy

```json
{
  "scripts": {
    "build": "react-router build",
    "preview": "react-router build && vite preview",
    "deploy": "shopify hydrogen deploy --assets-dir dist/client --worker-dir dist/server"
  }
}
```

- `--worker-dir` must contain `index.js` or `index.mjs`.
- Run the production checklist and preview real pages (product, collection, `/search`, `/cart`, `/account`) before deploying. A server that starts is not evidence that the Worker handles requests.
- Oxygen supports continuous deployment from GitHub or your own CI/CD. Environments can be per branch; environment values are managed in the storefront, not the repository.
- Deploying elsewhere (for example Vercel) uses the Headless channel and that platform's runtime; the Oxygen Worker specifics do not apply.

## What Hydrogen does not provide

- A component library or design system; that is `frontend-*`.
- Checkout UI; checkout stays on Shopify.
- An Admin API client; that is `shopify-admin-api`.
- An app framework; that is `shopify-apps`.
