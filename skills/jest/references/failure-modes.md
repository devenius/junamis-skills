# Jest family failure modes

Symptoms that span configuration and test behaviour. Narrow detail is in `jest-setup` and `jest-tests`.

## `SyntaxError: Cannot use import statement outside a module`

The file was loaded as CommonJS but contains ESM syntax. Decide which:
- Dependency ships ESM → add it to `transformIgnorePatterns` exceptions or transform it.
- Your source is ESM → configure ESM properly (or keep tests CJS and transform).
- Test file is ESM → `extensionsToTreatAsEsm` / `.mjs` / `--experimental-vm-modules`.

Do not rewrite the dependency. See `jest-setup`.

## `Cannot find module '@/foo'`

A path alias resolved by the IDE/bundler but not mapped in Jest. Add `moduleNameMapper` (`'^@/(.*)$': '<rootDir>/src/$1'`) or `moduleDirectories`. Check mapping order for shadowing.

## Two configs disagree

IDE green, CI red (or vice versa). Compare `npx jest --showConfig` in both contexts. Look for a preset, a `package.json#jest`, a `--config`, or an env-specific override.

## Odd DOM behaviour

- Test needs layout/visibility/paint → jsdom cannot do it; use a browser runner.
- `document` undefined → environment is `node`; set `jsdom` for that project.
- `act(...)` warnings → state updates outside React's act; fix the update, do not silence the warning. See `react-testing`.

## Test times out though the promise resolves

Usually an un-awaited promise, a fake timer that never advances, a `done` callback never called, or a leaked handle. Use `--detectOpenHandles`, `--runInBand`, and check the timer mode. See `jest-tests`.

## Passes alone, fails together

Shared mutable state: module singletons, a shared database row, a mock not restored, or `test.concurrent` sharing state. Use `resetModules`, per-test data, and `restoreMocks`. Prove with `--runInBand` and randomized order (`--randomize`).

## Slow suite

- `ts-jest` type-checking every file → use `isolatedModules` plus a separate `tsc --noEmit`, or SWC/esbuild.
- No transform cache between runs → check `cacheDirectory`.
- Too many workers on a small CI box → tune `maxWorkers`.
- Real I/O in unit tests → move to integration.

## Coverage mismatch local vs CI

Different file set (`collectCoverageFrom`, `roots`), different provider (V8 vs Babel), or a platform-specific path. Compare the resolved config and the coverage summary, not just the percentage.

## Retry-to-green

A rerun passes. That is a flake: log the first failure, read it, fix the race. Do not raise retries to close it.

## Reporting blocked or unverified work

When a Node flag, transform or environment package is missing, say exactly what is missing, what you verified, and what remains. Never claim a run passed when it was filtered, skipped or partial.
