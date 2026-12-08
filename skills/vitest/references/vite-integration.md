# Vite integration

Vitest reuses Vite's module graph, transform pipeline and plugin container. This is the main difference from a standalone test runner, and the source of most resolution surprises.

## What is shared

- **Plugins.** Vite plugins that transform source also run in tests. A plugin that assumes a browser build target, injects HMR code or rewrites imports can change test behaviour. `apply` can restrict a plugin to serve/build; check whether it applies in test mode.
- **Resolution.** `resolve.alias`, `resolve.conditions`/`exports`, `resolve.mainFields`, tsconfig path plugins and package `exports` all participate. `test.alias` is merged on top for tests.
- **Environment variables.** `import.meta.env` comes through Vite's env handling; `VITE_`-prefixed variables are exposed by default. `process.env` is separate. Do not assume one sees the other.
- **CSS and assets.** jsdom/happy-dom follow Vite's rules for importing CSS and assets. An `unknown extension .css` error inside a dependency often means the whole import chain must be inlined.
- **Dependency handling.** Vitest externalizes dependencies by default and transforms inlined ones. `server.deps.inline` (and the optimizer settings) decide which packages get transformed.

## Alias layers

There can be up to four sources of truth:

1. `resolve.alias` in Vite.
2. `test.alias` in Vitest.
3. `paths` in `tsconfig.json`.
4. Package `exports`/`imports` maps.

They drift. A path can typecheck (tsconfig) yet fail at runtime (Vite), or work in the app (Vite) yet fail in tests (a different config file). Prefer one runtime source and make the type source agree with it. When a plugin generates aliases (for example a tsconfig-paths plugin), confirm it runs in the test config too.

## Dependency transformation

Symptoms and first checks:

- `SyntaxError: Unexpected token 'export'` from inside `node_modules` → the package ships ESM that was externalized. Inline that package (and its import chain) rather than changing the source.
- CSS or asset import fails from a dependency → inline the whole chain, not just the leaf.
- A package works in the app but not under test → compare the conditions and the dependency optimizer between the two configs.
- Default/named interop mismatch → check the interop setting before rewriting imports.

Inline narrowly. Inlining everything hides the real cause and slows the suite.

## Plugins that commonly change tests

- Framework plugins (React, Vue, Svelte) that add transforms or define values.
- Path-alias plugins.
- Mocking or auto-import plugins that rely on a build-only context.
- CSS-in-JS or CSS-module plugins that assume a browser target.

For each, ask: does it apply in test mode, and does it change resolution or just output? If the question is about the application build rather than test execution, hand it to `vite`.

## Boundary with the `vite` skill

This family owns what changes **test resolution or execution**: which config is loaded, which aliases apply under test, which dependencies are inlined, which environment runs the file. The `vite` skill owns the application build, dev server, plugin authoring and general resolution design. Do not restate Vite configuration here; link to it.
