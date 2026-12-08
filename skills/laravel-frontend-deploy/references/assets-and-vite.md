# Assets and Vite

## When to load this reference

Load when a page cannot find its assets, the production build differs from dev, hashed filenames break, or a `VITE_` value must be understood before it ships.

## How the integration works

- `laravel-vite-plugin` reads the input entries from `vite.config.js` and writes a manifest to `public/build/manifest.json`.
- Blade's `@vite(['resources/css/app.css', 'resources/js/app.js'])` resolves entries through the manifest in production.
- In development the plugin writes `public/hot` with the dev-server URL; `@vite` then points at the dev server. If `public/hot` exists in production, assets point at localhost and break.
- `Vite::asset('resources/images/logo.png')` resolves a hashed file; use it instead of hand-written paths.

## vite.config.js shape

```js
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';

export default defineConfig({
    plugins: [laravel({ input: ['resources/css/app.css', 'resources/js/app.js'], refresh: true })],
});
```

Verify the plugin options for the installed version; option names have changed across majors.

## Build discipline

- Commit `package-lock.json`/`pnpm-lock.yaml`/`yarn.lock` and use the matching install command (`npm ci`, `pnpm install --frozen-lockfile`).
- Build in CI or on a build host, not on the production web host.
- Ship `public/build` with the release. Keep the previous release's build for rollback.
- Node floor is set by the Vite major (Vite 8: Node 20.19+ or 22.12+); check `package.json` engines and the CI image.
- Native dependencies must be built for the deploy platform.

## Environment variables

- Only variables prefixed `VITE_` are exposed to client code, via `import.meta.env`.
- Values are inlined at build time. A change requires a rebuild; restarting PHP does nothing.
- Treat every `VITE_` value as public: never put API keys, tokens or private URLs there.
- Runtime configuration for the browser belongs in an endpoint or server-rendered props, not in the bundle.

## Common failures

| Symptom | Cause | Fix |
|---|---|---|
| `Vite manifest not found` | No build in the release, wrong path | Run `npm run build`; check `public/build/manifest.json` |
| 404 on hashed file | Old HTML, new assets (or reverse) | Deploy code and assets together; keep the old release for rollback |
| Dev server in production | `public/hot` shipped | Remove it; rebuild |
| Env change ignored in the browser | Build-time inlining | Rebuild assets |
| Secret visible in JS | Value under `VITE_` | Remove, rotate the secret, rebuild |
| Mixed content / wrong host | `ASSET_URL` or proxy scheme | Configure trusted proxies and the asset URL |
| Slow first paint | Huge entry bundle | Split entries, lazy-load routes, inspect the bundle |

## CDN and caching

- Hashed filenames are immutable: serve them with a long cache lifetime.
- `index.html`-equivalent Blade responses are not immutable: they revalidate.
- When using a CDN, ensure the manifest and the served files come from the same release.
- Set `ASSET_URL` only when assets are served from a different origin, and verify CORS for fonts.

## Verification

- `npm ci && npm run build` from a clean checkout.
- A production-mode page render with the manifest present and no `public/hot`.
- A network check that hashed assets return 200 and the expected cache headers.
- A grep of the built bundle for a known secret name to prove it is absent.
