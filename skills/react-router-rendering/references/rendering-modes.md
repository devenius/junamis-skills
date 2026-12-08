# Rendering modes

React Router framework mode has three primary rendering strategies plus an unstable fourth. They are configured in `react-router.config.ts` and can be mixed per path.

## Decision table

| Need | Setting | Output | Runtime server |
|---|---|---|---|
| Per-request HTML and data | `ssr: true` (default) | Server-rendered document plus hydration data | Required |
| Static marketing or docs pages with fast TTFB | `ssr: true` + `prerender` | Prebuilt `.html` and `.data` for listed paths, SSR for the rest | Required for the rest |
| No server at all | `ssr: false` | `index.html` from the root route, hydrated for any path | None |
| Static subset plus SPA fallback | `ssr: false` + `prerender` | Prebuilt paths plus `index.html` or `__spa-fallback.html` | None |
| Static HTML with a runtime data API | `ssr: "unstable_api-only"` (experimental) | HTML shell or prerendered pages; server loaders/actions over HTTP | Required for data |

## SSR

```ts
export default { ssr: true } satisfies Config;
```

- `loader` runs on the server for the document and is fetched for client navigations.
- Routes can still use `clientLoader` for browser-only data.
- Individual routes can be prerendered while the rest stays dynamic.
- Requires a deployment that runs the React Router request handler (an adapter such as Node, Express, Cloudflare or Architect).

## SPA

```ts
export default { ssr: false } satisfies Config;
```

- No runtime server rendering and no server build.
- The root route is still rendered at build time into `index.html`; it must be SSR-safe.
- Only the root route may have a `loader` (its data is baked into the HTML) unless paths are prerendered.
- `action` and `headers` exports are prohibited; use `clientAction`.
- The host must route all paths to the HTML file (`/* /index.html 200` or equivalent).
- `HydrateFallback` in the root route becomes the initial loading screen in `index.html`.

## Prerender

```ts
export default {
  async prerender({ getStaticPaths }) {
    return [...getStaticPaths(), ...(await getPostSlugs()).map((s) => `/blog/${s}`)];
  },
} satisfies Config;
```

- `true` prerenders all static paths from `routes.ts`; an array or function handles dynamic paths.
- Loaders run at build time. Frozen data is a correctness risk for time-sensitive content.
- Output includes `[url].html` for documents and `[url].data` for client navigation payloads.
- With `ssr: false`, matched routes for prerendered paths may have loaders; non-prerendered paths use the SPA fallback.
- Concurrency is configurable under `prerender.paths` + `prerender.concurrency`.

## API-only (unstable)

- `ssr: "unstable_api-only"` keeps a runtime server for loaders, actions, revalidation and route discovery without runtime document rendering.
- Not supported in RSC framework mode and may change in minor or patch releases.
- Requires routing `.data` and manifest requests to the handler while serving HTML and assets from the client build.
- Do not adopt it for production without explicitly accepting the unstable status.

## Rendering and the route module

- A `loader` runs on the server when server rendering or prerendering, and is removed from client bundles.
- A `clientLoader` runs in the browser. With `clientLoader.hydrate = true` it also runs during hydration.
- `headers` applies when server rendering; `meta` and `links` aggregate into the document.
- In SPA mode the root loader is the only loader allowed without prerender.

## Verification per mode

| Mode | Evidence |
|---|---|
| SSR | Direct URL returns rendered HTML with loader data; a client navigation fetches `.data` |
| SPA | Direct URL returns the shell; hydration succeeds; deep links serve the same file |
| Prerender | Build lists the expected `.html`/`.data`; a direct URL returns the prebuilt file |
| API-only | Document request behavior matches config; loader/action requests reach the runtime server |
