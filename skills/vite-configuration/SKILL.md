---
name: vite-configuration
description: "Use for Vite configuration work: vite.config.* structure, defineConfig, conditional and async config, plugin selection and ordering, resolve aliases and conditions, server and preview settings (proxy, host, HMR, CORS, filesystem), define and import.meta.env exposure, modes and .env files, and TypeScript config integration. Activate when the dev server misbehaves, an alias or env variable is wrong, or a config must differ by command or mode. Defers build output to vite-builds and testing to vite-testing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vite
  category: web-frontend
  kind: capability
---

# Vite configuration

## Purpose and activation

Outcome: a configuration whose file form, plugin order, resolution rules, environment exposure and dev/preview server settings are each explicit, minimal and verified against the resolved config rather than assumed.

Activate this skill when:

- `vite.config.*` must be created, restructured or made conditional on command, mode, SSR or preview.
- A plugin does not run, runs in the wrong order, or conflicts with another plugin.
- An import alias resolves in the editor but not in Vite, or vice versa.
- The dev server needs a proxy, a host, HMR/WebSocket settings, CORS, or filesystem access changes.
- `import.meta.env` values are missing, leaked, or wrong per mode, or `.env.*` files are not taking effect.
- TypeScript does not understand `vite.config.ts`, `import.meta.env` or `define` constants.
- `vite preview` behaves differently from the dev server and you need to know why.

Do not activate for production chunking, library packaging or sourcemaps (`vite-builds`), or for Vitest setup (`vite-testing`).

## When not to use

- **Build targets, chunking, library mode, SSR output, sourcemaps, minification.** Use `vite-builds`.
- **Vitest config, environment selection, mocking, coverage, browser mode.** Use `vite-testing`.
- **Broad "which Vite capability do I need" decisions.** Use the `vite` family entry.
- **Framework-owned config** (Nuxt, Astro, SvelteKit, Vue/React plugin specifics). Use the framework skill; this skill owns the plain Vite layer.
- **Application code, UI or routing.** Use `frontend` and the framework skill.
- **Secret storage, TLS certificates or DNS.** Use `security-secrets` and `devops-deployment`.
- **Generic TypeScript mechanics** unrelated to Vite: use `typescript`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Vite version | `vite` in `package.json` and the lockfile. Vite 8 is Rolldown-powered. Plugins may pin a range. |
| Config file | Which `vite.config.*` exists, its form (object, function, async), `--config`, and whether a framework generates or wraps it. |
| Commands | `dev`, `build`, `preview` scripts, modes passed, and any `--mode`, `--host` or `--config` flags. |
| Plugins | Every plugin, its `enforce` and `apply`, and the framework preset that may expand into several plugins. |
| Resolution | `resolve.alias`, `dedupe`, `conditions`, `extensions`, `tsconfigPaths`, plus `tsconfig.json` `paths`. |
| Env | `.env*` files, `envPrefix`, `envDir`, `define`, and which variables reach client code. |
| Server | `server.host`, `port`, `proxy`, `cors`, `allowedHosts`, `hmr`/`ws`, `fs`, `middlewareMode`, and `preview` overrides. |
| Acceptance | The observable behavior: the proxied request, the resolved import, the exposed variable, the HMR reconnect, the typed config. |

If the Vite major or the framework that owns the config cannot be established, stop before quoting option names or defaults.

## Workflow

1. **State the outcome.** One sentence about the behavior that must change, and how it will be observed.
2. **Discover.** Fill the table. Run `vite config`-style introspection where available (`vite --debug`, or a temporary log in `configResolved`) to see the resolved config.
3. **Classify.** Dev server, resolution, env, plugin order, or typing. Name the single outcome that defines done.
4. **Bound.** Confirm this is configuration, not build output or tests. Name the sibling that owns anything else.
5. **Choose the smallest form.** Static object first; a function only when the value truly depends on `command`, `mode`, `isSsrBuild` or `isPreview`; async only when it must await.
6. **Change one thing.** Keep unrelated options out. Preserve existing plugins and aliases unless the task is exactly their ordering.
7. **Inspect the resolved result.** Confirm the merged value, the plugin order and the resolved alias actually match your intent.
8. **Verify behavior.** Make the request, resolve the import, read the variable in both dev and a build, reconnect HMR.
9. **Report.** State the change, the resolved evidence, what was not checked, and residual risk.

### Config form decision

| Need | Form |
|---|---|
| Same options everywhere | Plain object |
| Different by `command`, `mode`, SSR or preview | `defineConfig(({ command, mode, isSsrBuild, isPreview }) => ...)` |
| Must read files or network | Async function inside `defineConfig` |
| Values from `.env*` needed in the config itself | `loadEnv(mode, process.cwd(), '')` |

Remember `command` is `'serve'` in dev (including `vite dev` and `vite serve`) and `'build'` for production. `isSsrBuild` and `isPreview` may be `undefined` in tools that load the config, so compare explicitly against `true`/`false`.

## Correctness, security and operations

**Correctness**

- `defineConfig` is a typing helper, not a transformer. It accepts an object, a function or an async function.
- Config evaluation happens **before** `.env*` files are loaded. `process.env` has only what the shell provided; use `loadEnv` to read `.env*` inside the config.
- Plugin order is resolved as: alias → user `enforce: 'pre'` → Vite core → user plugins without enforce → Vite build plugins → user `enforce: 'post'` → Vite post-build (minify, manifest, reporting). Hook `order` is a separate axis.
- `apply: 'serve' | 'build'` (or a function) limits a plugin to one command. A plugin that only makes sense at build time can also live under `build.rolldownOptions.plugins`.
- `resolve.alias` entries apply in order; when aliasing to filesystem paths use absolute paths, because relative values are used as-is.
- `resolve.tsconfigPaths` (default `false`) enables `tsconfig.json` `paths` resolution; only enable it deliberately, since Vite otherwise aligns with the TypeScript language server's per-file discovery.

**Security**

- `envPrefix` defaults to `VITE_`. Never set it to `''`: Vite throws, because it would expose every environment variable to the client. Expose a single unprefixed value through `define` instead.
- Anything in client code is public. Keep secrets server-side; see `security-secrets`.
- `server.allowedHosts: true` and `server.cors: true` are documented dangers: they enable DNS-rebinding and cross-origin source disclosure. Use explicit lists.
- `server.fs.strict` defaults to `true`; `server.fs.deny` already blocks `.env*`, keys and certificates. Do not widen `server.fs.allow` to an unrelated parent directory.
- The dev proxy does not validate WebSocket origins. The proxy target must check `Origin`, and `rewriteWsOrigin` bypasses that check. Treat a dev proxy as a trust boundary, not a convenience.
- Bind `server.host` to `localhost` unless LAN access is genuinely needed.

**Operations**

- Restart the dev server after `.env*` or config changes; they are read at startup.
- Keep one config file per concern where possible, but remember `vitest.config.*` **overrides** rather than merges `vite.config.*` (see `vite-testing`).
- Record the resolved config in bug reports, not the source config.
- Pin plugin versions; an unpinned plugin can change ordering or defaults without a diff.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Alias mismatch | Editor resolves, Vite does not (or the reverse) | Align `resolve.alias` with `tsconfig.paths`; prefer absolute replacement paths |
| Plugin order | Transform runs before/after the wrong plugin | Set `enforce`/`apply`, or reorder; inspect the resolved plugin list |
| Env not visible | `import.meta.env.X` is `undefined` | Check prefix, `.env` file/mode, restart, and whether it was statically replaced |
| Env leaked | Secret appears in the bundle | Remove the `VITE_` prefix, rotate the secret, move it server-side |
| Config ignores `.env` | `process.env.X` empty during config | Use `loadEnv`, since `.env*` loads after config evaluation |
| Proxy loops or 404 | Requests proxied to the wrong target | Check key matching, `rewrite`, `changeOrigin`, base path prefix |
| HMR cannot connect | WebSocket falls back or fails behind a proxy | Configure `server.ws`/`server.hmr`, proxy WebSocket, or align `clientPort` |
| CORS/host error | Blocked request from another origin | Add the explicit origin/host; never set `true` casually |
| Wrong mode | Production values in a staging build | `--mode`, `NODE_ENV` vs mode, and file precedence |
| Type errors | `test` or `import.meta.env` unknown | Add the right type reference or `vite-env.d.ts` augmentation |

Diagnose in order: config file actually loaded, resolved merged config, plugin order, env precedence, server options, then application code.

## Verification and completion criteria

Run the project's commands. Listing them does not mean they ran.

```bash
pnpm dev                       # dev server behavior
pnpm build && pnpm preview     # production-like behavior
pnpm exec tsc --noEmit          # config and env typing
```

Task-specific evidence: the proxied request in a terminal or browser, the resolved alias path logged once, `import.meta.env.X` printed in dev and in a built artifact, an HMR edit that reconnects, or a `configResolved` dump attached to the report.

Complete when:

1. Vite major, config file and command are recorded.
2. The config form is justified (static, function or async).
3. Each plugin has a reason and an order, or was left untouched deliberately.
4. Aliases, env prefixes and server exposure are explicit and safe.
5. The resolved config was inspected, not only the source.
6. Behavior was exercised in dev and, where relevant, in build/preview.
7. Unverified assumptions and residual risk are listed.

## Related first-party skills

Load only what the task needs.

- `vite` — family entry for broad or mixed Vite work.
- `vite-builds` — build target, chunking, library and SSR output, sourcemaps.
- `vite-testing` — Vitest config, environments, mocking, coverage.
- `javascript` / `typescript` — module resolution and typing mechanics behind aliases and `define`.
- `frontend` and `frontend-*` — UI method; not configuration.
- `security-secrets` — secret handling and rotation when a value leaked.
- `devops-deployment` — hosts, TLS and environment provisioning.
- `testing` / `testing-unit` / `testing-integration` / `frontend-testing` — test strategy, with the Vitest harness in `vite-testing`.

## External recommendations

None. `catalog/external-skills.yaml` has no Vite-specific external skill. Use the official Vite documentation and the project's conventions. Any future recommendation must be optional, disabled by default, license-checked and never bundled. First-party fallback: this skill, its references and vite.dev.

## Sources

- Vite 8.4 (vite.dev shows 8.4.2; npm snapshot showed 8.4.1), *Configuring Vite*: config forms, conditional/async config, `loadEnv`. https://vite.dev/config/ (opened 2026-12-08).
- Vite 8.4, *Shared Options*: `define`, `plugins`, `resolve.alias`, `envPrefix`, `envDir`, `tsconfig`. https://vite.dev/config/shared-options (opened 2026-12-08).
- Vite 8.4, *Server Options*: host, allowedHosts, proxy, CORS, HMR/WS, filesystem. https://vite.dev/config/server-options (opened 2026-12-08).
- Vite 8.4, *Preview Options*: preview port and inherited server settings. https://vite.dev/config/preview-options (opened 2026-12-08).
- Vite 8.4, *Env Variables and Modes*: prefixes, `.env` precedence, modes vs `NODE_ENV`, TypeScript augmentation. https://vite.dev/guide/env-and-mode (opened 2026-12-08).
- Vite 8.4, *Plugin API*: plugin ordering, `enforce`, `apply`, config hooks. https://vite.dev/guide/api-plugin (opened 2026-12-08).
- Exact versions and caveats: [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Config structure](references/config-structure.md) | Choosing the config form, loading env into config, or integrating TypeScript. |
| [Plugins and resolution](references/plugins-and-resolution.md) | Ordering plugins, debugging aliases or resolution conditions. |
| [Env and dev server](references/env-and-server.md) | `import.meta.env`, modes, `.env.*`, proxy, host, HMR or CORS. |
| [Failure modes](references/failure-modes.md) | A config is ignored, leaked or behaving differently in dev and preview. |
| [Sources](references/sources.md) | Checking which Vite version or page supports a claim. |
