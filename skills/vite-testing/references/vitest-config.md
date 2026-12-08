# Vitest configuration

Deep notes for `vite-testing`. Load when deciding where Vitest config lives, how projects and includes are scoped, or how TypeScript sees test globals.

## Where the config lives

Vitest resolves configuration in this order when `--config` is not given:

1. `vitest.config.{ts,mts,cts,js,mjs,cjs}`
2. `vite.config.{ts,mts,cts,js,mjs,cjs}`

A `vitest.config.*` **overrides** the Vite config; it does not merge automatically. That means Vite options such as `plugins` and `resolve.alias` from `vite.config.*` are ignored unless you merge them.

Three ways to keep them aligned:

```ts
// 1. test field inside the Vite config
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
export default defineConfig({ test: { environment: 'jsdom' } })

// 2. separate Vitest config that imports Vitest's defineConfig
import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { environment: 'jsdom' } })

// 3. explicit merge when both files exist
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'
export default mergeConfig(viteConfig, defineConfig({ test: { environment: 'jsdom' } }))
```

If `vite.config` is a function, call it with the config env before merging: `mergeConfig(viteConfig(configEnv), defineConfig(...))`.

`process.env.VITEST` is set while Vitest runs, and the mode defaults to `test`. Both can branch a shared Vite config. `VITEST` is also exposed through `import.meta.env` in tests.

## Core `test` options

| Option | Default | Notes |
|---|---|---|
| `environment` | `node` | `jsdom`, `happy-dom`, `edge-runtime` also built in |
| `globals` | off | Injects `describe`/`it`/`expect`; needs `vitest/globals` types |
| `include` / `exclude` | conventional test globs | Scope to real test files |
| `setupFiles` | none | Per-test-file setup; keep it small |
| `globalSetup` | none | Runs once around the whole run |
| `testTimeout` / `hookTimeout` | framework defaults | Raise only with a reason |
| `pool` | framework default | `forks`, `threads`, `vmForks`, `vmThreads` |
| `isolate` | `true` | Disabling speeds up but shares state between files |
| `retry` | `0` | Use sparingly; retries can hide flake |
| `passWithNoTests` | `false` | Set only when an empty suite is legitimate |

Do not copy defaults from memory. Read the installed version's config reference when a default matters.

## Globals versus imports

```ts
// explicit (preferred)
import { describe, it, expect, vi } from 'vitest'

// globals (requires test.globals = true)
describe('x', () => { it('y', () => { expect(1).toBe(1) }) })
```

Globals reduce imports but pollute the global scope, require `"types": ["vitest/globals"]` in `tsconfig`, and make a test's dependencies implicit. Explicit imports work without configuration and read better in reviews. Enable globals only for a codebase that already depends on Jest-style globals.

## Projects (multiple suites)

`test.projects` runs several configurations in one command, each with its own name, environment and include. This is the supported way to run unit tests and Browser Mode (or several browser instances) together. In Vitest 5, inline projects inherit the root config by default, including Vite options like plugins and `resolve.alias`; in Vitest 4 you had to set `extends: true` per project.

Use projects to:

- separate `node` and `jsdom` suites;
- run Browser Mode beside unit tests;
- split fast and slow suites while keeping one report.

Do not use projects to hide a genuinely broken suite.

## TypeScript

- Add `vitest/globals` to `compilerOptions.types` only if globals are enabled.
- Add `vitest/config` types (triple-slash or `types`) if the `test` field lives in a Vite config.
- Keep test files in the tsconfig used by the editor so types resolve during review.
- `vitest` ships its own types; do not hand-write `expect` declarations.

## Snapshot and setup policy

- Snapshots are committed artifacts. Review every change; an auto-updated snapshot can hide a regression.
- `setupFiles` should register cleanup (mock restore, timer restore, DOM reset), not business logic.
- `globalSetup` is for starting an external service or fixture server, with teardown.

## Config review checklist

- One obvious config source, and CI uses it.
- Environment is per suite or per file, not a blanket DOM.
- Globals decision is explicit and typed.
- Include/exclude do not pick up build output or `node_modules`.
- Mock and timer cleanup is configured.
- Coverage (if enabled) is scoped and thresholded.
