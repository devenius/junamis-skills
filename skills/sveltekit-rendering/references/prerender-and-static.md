# Prerender and static output

## When to load this reference

Load when deciding whether routes can be static, debugging a prerender build, or configuring `adapter-static`.

## The core test

A route is prerenderable when two users hitting it directly get the same content from the server.

Ask:

1. Does any `load` read cookies, headers, session or a database row keyed by the user?
2. Does the page depend on the current time, request host, locale from headers or a random value?
3. Does it link only to other prerenderable routes, or can it be reached by crawling?
4. Does the adapter support static output (for example `adapter-static`)?

If any answer makes the output per-user or per-request, do not prerender.

## Enabling

```js
// root layout: prerender everything ...
export const prerender = true;

// ... except where it cannot:
// src/routes/account/+page.server.js
export const prerender = false;
```

```js
// one route
// src/routes/blog/[slug]/+page.js
export const prerender = true;
export function entries() {
  return [{ slug: 'hello-world' }, { slug: 'release-notes' }];
}
```

- The prerenderer starts at `/` and follows `<a>` links to candidate pages.
- `config.prerender.entries` (in the SvelteKit plugin options) or an `entries` function enumerates dynamic routes.
- `'auto'` keeps the route in the manifest so it can also be server-rendered for the long tail.

## Prerendering server routes

`prerender` also applies to `+server.js`. A server route is treated as prerenderable if a page that fetches it is prerenderable and the route does not export `prerender = false`.

## Static adapter

```js
// vite.config.js (SvelteKit 3)
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter({ fallback: '200.html' }) })]
});
```

- All routes must be prerenderable, or a fallback/SPA mode must be configured.
- Deep links need the fallback page or a host rewrite.
- No server `load`, no cookies, no runtime environment in the prerendered output.
- Environment values are inlined at build time; do not bake secrets into a public bundle.

## Debugging a prerender build

| Error | Cause | Fix |
|---|---|---|
| `Cannot prerender a route that uses cookies` | Cookie read during prerender | `prerender = false` or remove the cookie read |
| Dynamic route not generated | Not linked and no `entries` | Add links or an `entries` function |
| `404` while crawling | Link to a non-prerenderable route | Mark the target dynamic or remove the link from static pages |
| Build-time fetch fails | Network/API unavailable at build | Provide data at build or make the route dynamic |
| One user's data in HTML | Per-user read during build | Move to server load and disable prerender |
| Redirect loop | Host and `trailingSlash` disagree | Align canonical policy |

## Evidence to record

- Build output: which HTML files were produced and for which routes.
- Two-request comparison: same HTML for two sessions on a prerendered route.
- A grep of prerendered routes for cookie/session/database reads.
- Adapter and fallback configuration.
- What was not tested (for example, a platform CDN rewrite).

## Cautions

- Prerendered content is frozen at build. A price, stock level or permission captured at build is stale and public.
- Prerendering does not mean cacheable forever; the host still serves the file.
- Do not use `ssr = false` as a shortcut for a prerender failure; it changes who renders, not whether the data is safe.
- `trailingSlash` changes the generated file layout; keep host rewrites consistent.
