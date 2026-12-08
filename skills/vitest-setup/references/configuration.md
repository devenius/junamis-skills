# Configuration

## Precedence

Vitest resolves configuration in roughly this order:

1. CLI flags.
2. The config file passed with `--config`, or the discovered `vitest.config.*`, then `vite.config.*` with a `test` block.
3. Project configuration: inline `projects`, project config files, or a legacy workspace file.
4. Installed-version defaults.
5. Plugin hooks that modify the resolved config.

If both `vitest.config.ts` and a `test` block in `vite.config.ts` exist, only one is authoritative. Verify with `--config` and by printing the resolved values; do not assume.

## Config file shape

```ts
// vitest.config.ts
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'node',
      setupFiles: ['./test/setup.ts'],
      coverage: { provider: 'v8', include: ['src/**/*.ts'] },
    },
  }),
)
```

- Import `defineConfig` from `vitest/config`, not `vite`, so the `test` block is typed.
- `mergeConfig` lets tests inherit Vite plugins and aliases deliberately.
- `defineProject` types a project config, which does not support every root option (notably `coverage` and `reporters`).

## Projects

`test.projects` replaces the older `workspace` file (deprecated since Vitest 3.2):

```ts
export default defineConfig({
  test: {
    projects: [
      'packages/*',
      {
        test: {
          name: 'unit-node',
          include: ['**/*.node.test.ts'],
          environment: 'node',
        },
      },
    ],
  },
})
```

Rules observed in the v5 docs:

- Project names must be unique.
- Inline projects inherit root options by default (`extends: true` since Vitest 5); `extends: false` opts out; `extends` can also point to another config file.
- `setupFiles` arrays are concatenated when extending.
- `globalSetup` is not inherited from the root, because it already runs once per run.
- Inline `projects` is not supported inside a project config; only config files can declare nested projects.
- Run one with `--project <name>`, repeatable and wildcard-capable, with `!` exclusions.

Debug resolution with `DEBUG=vitest:projects npx vitest run`.

## Aliases and env

- `resolve.alias` comes from Vite; `test.alias` is merged for tests.
- tsconfig `paths` affect types only unless a plugin maps them at runtime.
- `import.meta.env` follows Vite's env loading (`VITE_` prefix by default); `process.env` is separate. Mode files (`.env.test`) follow Vite's mode; confirm which mode the test command uses.
- `server.deps.inline` transforms specific dependencies; inline narrowly.

## Setup files

| Mechanism | Runs | Good for | Avoid |
|---|---|---|---|
| `setupFiles` | Before each test file, in the worker | Matchers, DOM cleanup, polyfills | Global mutable state, network, per-file provisioning |
| `globalSetup` | Once per run, in the main thread | Servers, migrations, temp dirs | Test assertions or per-file state |

Setup files can export a teardown function for cleanup. Since they run in the same process as tests, a leak persists across files when isolation is disabled.

## TypeScript

- Include Vitest globals in `types` only if `globals: true`; otherwise import `describe`, `it`, `expect` explicitly.
- Keep `test` code inside the tsconfig that knows about test types.
- Type tests (`*.test-d.ts`) need `typecheck.enabled`; they do not replace runtime tests.
- Path aliases must agree between tsconfig and Vite, or types and runtime diverge.

## CI flags

```bash
npx vitest run                     # no watch mode
npx vitest run --coverage
npx vitest run --project unit --project integration
npx vitest run --shard=1/3
npx vitest run --changed origin/main
npx vitest run --reporter=junit --outputFile=reports/vitest.xml
```

Watch mode is the default locally; `run` (or CI detection) disables it. Use `--changed` and `--shard` as fast feedback, not as the only release gate.
