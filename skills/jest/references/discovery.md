# Discovery: Jest version, config, transform and environment

Establish these before advising. Each changes the answer.

## 1. Versions

- Jest: `package.json`, lockfile, then `npx jest --version`. Current is 30.x (30.5.2 checked 2026-12-08). Jest 29 and 30 differ in defaults, snapshot format and ESM behaviour.
- Node: `node --version`. Authoring environment is 26.14.0 LTS. Jest's engine range is printed in its `package.json`; an old Node can be the real cause of a modern-syntax failure.

## 2. Which config loads

Candidates, in rough precedence:

1. `--config <path>` on the CLI.
2. `jest.config.{js,ts,mjs,mts,cjs,cts,json}` at the root.
3. `package.json#jest`.
4. A `preset` that supplies defaults, project or framework config.

`npx jest --showConfig` prints the resolved configuration and the files it came from. Always run it before editing. A second config file or a preset is a common reason a change "does nothing".

TypeScript config files need a loader (`ts-node` or `esbuild-register`) unless a `@jest-config-loader` docblock selects one.

## 3. Transform chain

Look at `transform`, `transformIgnorePatterns` and the tool config (`babel.config.*`, `.swcrc`, `tsconfig.json`).

- `babel-jest` uses Babel config.
- `ts-jest` compiles TypeScript, optionally type-checking.
- `@swc/jest` and `esbuild-jest` are fast, non-type-checking alternatives.
- `transformIgnorePatterns` defaults exclude `node_modules`; an ESM-only dependency that ships untranspiled needs an exception.

## 4. Module system

- CommonJS by default.
- ESM if `package.json` has `"type": "module"`, for `.mjs`, or for extensions in `extensionsToTreatAsEsm`.
- ESM in Jest is experimental and needs `NODE_OPTIONS=--experimental-vm-modules` plus `transform: {}` or an ESM-emitting transformer.

Record whether the *test file*, the *source*, and each *dependency* is CJS or ESM. The failure is usually at the boundary between them.

## 5. Environment

`testEnvironment` defaults to `node`. `jsdom` requires the separate `jest-environment-jsdom` package (since Jest 28) and is chosen per project or per file docblock. Read `testEnvironmentOptions` too.

## 6. Resolution and layout

`moduleNameMapper`, `moduleDirectories`, `moduleFileExtensions`, `roots`, `testMatch`/`testRegex`, `projects` (monorepo), and any path aliases. Confirm that an alias that works in the IDE is mapped in Jest.

## 7. Suite inventory

`npx jest --listTests` shows what is collected. Record test count, runtime, flake rate, `--detectOpenHandles` output, coverage config and the exact focused and full commands.

## 8. Report template

> Jest 30.5.2 on Node 26.14.0; config from `jest.config.ts` (a preset also sets `ts-jest`); CJS source, ESM dependency `x` untransformed; environment `jsdom`; 214 tests, ~90 s. Focused command: `npx jest src/foo.test.ts`.

If a fact is unknown, say so rather than guessing.
