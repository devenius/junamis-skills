# Adapters and build output

Load when choosing an adapter, reading what a build produced, or debugging a target-specific build failure.

## Two-stage build

`vite build` first creates the optimized server, browser and optional service-worker bundles, and runs prerendering where configured. Then the adapter converts that build for the target. A build that succeeds locally proves the Vite stage; it does not prove the adapter or platform stage.

On SvelteKit 3 the adapter is configured in `vite.config.js`:

```js
import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })]
});
```

SvelteKit 1.x/2.x used `svelte.config.js` instead. Read the project before editing.

## Adapter comparison

Versions below were observed on npm on 2026-12-08; options belong to those versions.

| Adapter | Version | Produces | Notes |
|---|---|---|---|
| `@sveltejs/adapter-node` | 6.0.7 | Standalone Node server in `build` | `node build`; needs `package.json` and production `node_modules`; `precompress` defaults to `true`. |
| `@sveltejs/adapter-static` | 4.0.1 | Static files in `build` | All routes prerendered or a `fallback`; `strict` defaults to `true`; `precompress` defaults to `false`. |
| `@sveltejs/adapter-vercel` | 7.0.5 | Vercel output | Per-route `config`: `runtime`, `regions`, `split`, `memory`, `maxDuration`, `isr`. |
| `@sveltejs/adapter-netlify` | 7.1.1 | Netlify functions/edge plus assets | `edge`, `nodeVersion` (`nodejs22.x`/`nodejs24.x`), `split`, `publish`. |
| `@sveltejs/adapter-cloudflare` | 9.1.0 | Cloudflare Worker plus static assets | Wrangler config, `platformProxy`, `worker`; no `fs`; worker size limits. |
| `@sveltejs/adapter-auto` | not pinned here | Detected platform output | Convenience default; switch to the concrete adapter for options and local emulation. |

Confirm the installed adapter's own README or docs page before using an option; adapter majors move independently of SvelteKit.

## Reading the output

For `adapter-node`:

- `build/index.js` starts the server; `build/handler.js` exports a handler for Express/Connect/Polka or `http.createServer`.
- Client assets and prerendered files are served from a file list recorded at build time.
- Dev dependencies are bundled by Rolldown; runtime `dependencies` are externalized. Getting this wrong yields "module not found" only in production.
- `.br` and `.gz` variants are generated when `precompress` is on; the server negotiates `Accept-Encoding`.

For `adapter-static`:

- `pages` and `assets` default to `build`; `fallback` creates an SPA shell.
- `trailingSlash` decides whether `/a` becomes `a.html` or `a/index.html`. Match the host.
- Do not set `ssr = false` on routes you expect to prerender as real content; you get an empty shell.
- Zero-config behavior exists for some hosts (for example Vercel); omit options there.

## Prerender versus server

`prerender` is exported from `+page(.server).js`, `+layout(.server).js` or `+server.js`:

- `true` - rendered at build time, excluded from the dynamic server manifest.
- `false` - rendered per request; required for sessions, search params and actions.
- `'auto'` - prerendered when reachable but kept in the server manifest for the long tail.

Crawling starts from `entries` (default `*`) and follows links. Dynamic routes need an `entries` generator or explicit config entries. A route marked prerenderable but never reached fails the build by default. Prerendered pages are shared by every visitor.

## Target capabilities to confirm

- Streaming responses (serverless functions often buffer).
- Long-running requests and WebSockets.
- Persistent filesystem; if absent, use `read` from `$app/server`.
- Memory, bundle size and cold-start limits.
- Node/Bun runtime version supported by the platform.
- Environment injection at build versus runtime.
- Edge versus serverless region and timeout.

## Pitfalls

- Deploying only the `build` directory without runtime dependencies.
- Testing with `vite dev` or `vite preview` and assuming platform parity; preview runs in Node unless the adapter provides its own preview.
- A static adapter silently serving a fallback shell for routes you thought were prerendered.
- Using `fs` on an edge runtime.
- Adapter and SvelteKit majors mismatched; check peer ranges.
- Assuming `adapter-auto` gives you platform options or local emulation.
