# Failure modes and recovery

Diagnostics for `vite-configuration`. Load when a config is ignored, a value leaks, or dev and preview disagree.

## Diagnose in order

1. **Which config file loaded.** `--config`, framework wrapping, and whether a `vitest.config.*` is shadowing `vite.config.*`.
2. **Resolved config.** Print it in `configResolved` or use `--debug`; the source file is not the truth.
3. **Plugin order.** The resolved list, including framework presets that expand into several plugins.
4. **Resolution.** Alias, conditions and dedupe for the failing import.
5. **Env precedence.** Process env → mode files → generic files; prefix and restart.
6. **Server options.** Proxy, host, CORS, HMR/WS, filesystem.
7. **Application code.** Only after the above are ruled out.

## Symptom table

### Alias works in the editor but not in Vite

- `tsconfig.json` `paths` and `resolve.alias` disagree.
- Alias replacement is relative; make it absolute.
- SSR externalized dependencies bypass Vite aliases.
- Fix: one source of truth (alias, or `resolve.tsconfigPaths: true`), then re-test dev, build and SSR.

### Plugin does not run

- It is falsy (a conditional returned `undefined`).
- `apply` excludes the current command.
- It is ordered before the plugin it depends on; use `enforce`.
- It was injected from inside a `config` hook, which has no effect.
- Check the resolved plugin list, not the config source.

### `import.meta.env.X` is undefined

- Missing `VITE_` prefix.
- Wrong mode or `.env` file.
- Server not restarted after editing `.env`.
- Property accessed dynamically (`import.meta.env[x]`) instead of statically.
- Value set only in `process.env` of the config; that does not expose it to client code.

### Secret appears in the client bundle

- A `VITE_`-prefixed variable, a `define` entry, or a hard-coded literal.
- Remove it, **rotate the secret**, and move the call to a server boundary.
- Add a check that fails the build if the pattern reappears (for example a small scan of `dist`).

### `process.env` empty inside `vite.config.ts`

- `.env*` files load after config evaluation.
- Use `loadEnv(mode, process.cwd(), '')` if the config needs those values.

### Proxy 404, loop or wrong target

- Key does not match the request path, or base path is not prefixed.
- `rewrite` strips too much or too little.
- `changeOrigin` and the target's own routing.
- Cookie domain or CORS on the target.
- The backend is not running; check it directly first.

### CORS or "Blocked request" host error

- The origin/host is not allowed. Add the explicit origin or hostname.
- Do not set `server.cors: true` or `server.allowedHosts: true` to make it go away; that exposes source to any website.

### HMR keeps reconnecting or cannot connect

- Reverse proxy does not forward WebSocket.
- Port/host mismatch between client and server.
- `server.ws.clientPort` or `server.hmr` misconfigured.
- Filesystem watcher misses edits (WSL2, Docker); try `usePolling` as a documented tradeoff, not a default.

### Files outside the project return 403

- `server.fs.strict` is working as intended.
- Add the specific directory to `server.fs.allow`, or move the file into the workspace. Do not disable strictness globally.

### Works in dev, fails in preview/build

- Preview serves the built output from `outDir`, not the source. A dev-only middleware, alias or env value may not exist there.
- `preview.proxy` defaults to `server.proxy`, but preview does not run `configureServer` middleware.
- Compare `vite dev` and `vite preview` resolved configs.

### Wrong mode values

- `NODE_ENV` and mode differ; remember `PROD`/`DEV` follow `NODE_ENV`, `MODE` follows the mode.
- Stale shell variables override `.env` files.
- A committed `.env.local` surprises a teammate; it should be git-ignored.

## Unsafe shortcuts to refuse

- `envPrefix: ''` or dumping all env into `define`.
- `cors: true` or `allowedHosts: true` on a shared dev server.
- Disabling `server.fs.strict` to fix one path.
- Rewriting WebSocket origins to silence a proxy error.
- Committing `.env` files with real credentials.

## Reporting blocked or unverified work

State `blocked` or `unverified`, include the resolved config excerpt and the exact failing request/import, and name the smallest next check (a curl, a resolved id, a mode print). Do not report a config change as working without exercising it.
