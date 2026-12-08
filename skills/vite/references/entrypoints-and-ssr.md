# Entry points and SSR

## When to load this reference

Load when the project is not a plain SPA: multi-page HTML, library packaging, an SSR bundle, middleware mode, a manifest, or a backend integration.

## `index.html` is the entry

- During development Vite is a server; `index.html` is the application entry and part of the module graph.
- Vite resolves `<script type="module" src>`, inline module scripts, and `<link href>` CSS.
- URLs in HTML are rebased automatically; there is no `%PUBLIC_URL%` placeholder.
- Absolute URLs resolve against the project root.
- Additional root HTML files are served by path (`about.html`, `blog/index.html`).
- The root can be changed with `vite serve some/sub/dir`; the config file moves with it.
- Multi-page apps use multiple `.html` entry points.

HTML asset handling covers `<script type="module" src>`, `<link href>`, `<img src/srcset>`, `<source>`, `<video>`, `<audio>`, `<use>`, `<input src>` and social meta images. Add `vite-ignore` to opt an element out.

## Multi-page build

```js
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        nested: resolve(import.meta.dirname, 'nested/index.html'),
      },
    },
  },
});
```

For HTML entries, Vite uses the resolved file id rather than the input key when naming the output. The top-level `input` option is preferred when the same entry is needed in dev and build.

## Library mode

```js
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(import.meta.dirname, 'lib/main.js'),
      name: 'MyLib',
      fileName: 'my-lib',
    },
    rolldownOptions: {
      external: ['vue'],
      output: { globals: { vue: 'Vue' } },
    },
  },
});
```

- `build.lib` requires `entry` (or top-level `input`) because HTML cannot be the entry.
- Default formats are `es` + `umd` for one entry, `es` + `cjs` for multiple entries.
- `name` is required for `umd`/`iife`.
- Externalize peer dependencies; otherwise consumers bundle duplicate copies.
- CSS is emitted as a separate file (`build.lib.cssFileName`).
- `import.meta.env.*` is statically replaced; `process.env.*` is not, so consumers can set it.
- In library mode, `assetsInlineLimit` is ignored and assets are always inlined; module-preload polyfills do not apply.

## SSR

SSR here means a framework app rendered on the server and hydrated on the client, not a traditional backend.

Typical structure:

```
index.html
server.js
src/
  main.js          # universal app
  entry-client.js  # mounts in the browser
  entry-server.js  # renders with the framework's SSR API
```

`index.html` references the client entry and contains a placeholder:

```html
<div id="app"><!--ssr-outlet--></div>
<script type="module" src="/src/entry-client.js"></script>
```

### Dev server in middleware mode

```js
import { createServer as createViteServer } from 'vite';

const vite = await createViteServer({
  server: { middlewareMode: true },
  appType: 'custom',
});
app.use(vite.middlewares);
```

- `appType: 'custom'` disables Vite's HTML middlewares so your server controls responses.
- `vite.transformIndexHtml(url, template)` injects HMR and plugin transforms.
- `vite.ssrLoadModule('/src/entry-server.js')` loads the server entry with efficient invalidation.
- `vite.ssrFixStacktrace(error)` maps errors back to source.
- Use a post hook to run SSR middleware after Vite's own.

### Production build

```json
{
  "scripts": {
    "build:client": "vite build --outDir dist/client",
    "build:server": "vite build --outDir dist/server --ssr src/entry-server.js"
  }
}
```

- Two builds: client and SSR.
- In production, import `dist/server/entry-server.js` directly instead of `ssrLoadModule`.
- Serve `dist/client/` with a static middleware and use `dist/client/index.html` as the template.
- Gate all dev-server code behind a development branch.

### SSR externals and target

- Dependencies are externalized during SSR by default for speed.
- Add a package to `ssr.noExternal` when it needs Vite transforms.
- Linked dependencies are not externalized by default so HMR works; use `ssr.external` to force it.
- `ssr.target: 'webworker'` changes environment assumptions.
- `ssr.noExternal: true` bundles everything and errors on Node built-ins.
- Resolve conditions for SSR can be tuned with `ssr.resolve.conditions` and `ssr.resolve.externalConditions`.
- Plugin hooks receive `options.ssr` in `resolveId`, `load` and `transform`.

### Manifests and preload

- `build.ssrManifest` (or `--ssrManifest`) writes a client manifest mapping module ids to chunks and assets.
- Use it to emit preload directives and 103 Early Hints.
- `build.manifest` maps source names to hashed outputs for backend-rendered HTML.

## Preview

```bash
vite preview
```

Preview serves the built output. It is not the production server: no reverse proxy, CDN, compression negotiation or platform runtime. Configure SSR middlewares in preview with `configurePreviewServer` if needed.

## Deployment

`vite build` output is static by default and deployable to any static host. Set `base` for a subpath. For SSR, you deploy your own server plus the client and server bundles.

## Version note

Vite 8 is Rolldown-based; `build.rolldownOptions` is the documented name and `build.rollupOptions` is a deprecated alias. Guides written for Vite 5 or earlier may use Rollup terminology or the older implicit SSR API. Read the installed major's docs.
