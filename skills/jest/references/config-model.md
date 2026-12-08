# The Jest configuration model

Jest resolves configuration as a layered object, then runs each test file inside a sandbox built from it. Understanding the layers prevents most "why is this ignored" confusion.

## Layers

1. **CLI flags** (`--config`, `--testMatch`, `--coverage`, `--runInBand`, `--ci`, …) override file config for that run.
2. **Preset** (`preset`): an npm package exporting a config (for example a framework preset or `ts-jest`). It provides defaults the project config can override.
3. **Project config file** (`jest.config.*` or `package.json#jest`).
4. **Environment variables** consumed by Jest and by transforms.

`npx jest --showConfig` prints the merged result. When the IDE and CI disagree, compare their `--showConfig`.

## Common keys and defaults

Confirm against the installed major; these are from the 30.x documentation.

| Key | Default | Effect |
|---|---|---|
| `testEnvironment` | `node` | Sandbox per test file |
| `testMatch` | `**/__tests__/**/*.[jt]s?(x)`, `**/?(*.)+(spec\|test).[jt]s?(x)` | Which files are tests |
| `transform` | `{"\\.[jt]sx?$": "babel-jest"}` | How source is compiled |
| `transformIgnorePatterns` | `["/node_modules/", "\\.pnp\\.[^\\/]+$"]` | What is not transformed |
| `moduleFileExtensions` | js, mjs, cjs, jsx, ts, mts, cts, tsx, json, node | Resolution order |
| `moduleNameMapper` | `null` | Specifier to module mapping |
| `moduleDirectories` | `["node_modules"]` | Where to look up modules |
| `setupFiles` | `[]` | Run before the framework |
| `setupFilesAfterEnv` | `[]` | Run after the framework is installed |
| `automock` | `false` | Auto-mock every import |
| `clearMocks` / `resetMocks` / `restoreMocks` | `false` | Per-test mock cleanup |
| `resetModules` | `false` | New module registry per test |
| `coverageProvider` | `babel` | `babel` or `v8` |
| `fakeTimers` | `{}` | Global fake-timer defaults |

## Resolution order

When `require('./x')` or `import x from 'x'` runs:

1. `moduleNameMapper` patterns, in definition order (most specific first).
2. Core modules and `moduleDirectories`/`node_modules` lookup.
3. `moduleFileExtensions` for extensionless paths.
4. `roots`/`modulePaths` for extra roots.

A broad mapping (`relay`) shadows a specific one (`^react-relay$`). Order matters.

## Transform resolution

`transform` maps a file regex to a transformer. Jest applies the first matching pattern. `transformIgnorePatterns` is then checked: if the path matches, it is loaded raw. An ESM-only dependency in `node_modules` therefore throws unless excluded from the ignore list.

## Setup layering

- `setupFiles`: before the test framework is installed; good for polyfills and environment variables.
- `setupFilesAfterEnv`: after the framework; good for custom matchers and global hooks.
- `globalSetup`/`globalTeardown`: once per run, in a separate process; cannot share globals with tests. Use for provisioning, and always close what you open.

## Projects (monorepos)

`projects: ['<rootDir>/packages/*']` or an array of inline configs runs several configs at once. Add `displayName` to each. Some options (`maxWorkers`, `coverageThreshold`, `reporters`, `bail`, …) only take effect at the root level.

## Inspecting instead of guessing

```
npx jest --showConfig | less
npx jest --listTests
npx jest --debug          # prints config and timings
```

Prefer evidence from these over memory of a default.
