# Mocking and coverage

Deep notes for `vite-testing`. Load when module mocks, spies or fake timers behave unexpectedly, or when coverage must be scoped and trusted.

## Mocking model

Vitest exposes `vi` for mocks.

| API | Use |
|---|---|
| `vi.fn(impl?)` | Standalone mock function with call tracking |
| `vi.spyOn(obj, 'method')` | Wrap an existing method, keep or replace implementation |
| `vi.mock(path, factory?)` | Replace a whole module; hoisted above imports |
| `vi.hoisted(fn)` | Create values that the hoisted `vi.mock` factory can reference |
| `vi.importActual(path)` | Import the real module inside a factory |
| `vi.mocked(fn)` | Type a mock as its original signature |
| `vi.stubGlobal(name, value)` | Replace a global for the current file |
| `vi.useFakeTimers()` / `vi.setSystemTime()` | Control time |
| `vi.waitFor(fn)` | Retry until an async condition holds |

### Hoisting

`vi.mock` calls are hoisted to the top of the file, above imports. A factory therefore cannot close over ordinary top-level variables that are initialized later. Use `vi.hoisted`:

```ts
const mocks = vi.hoisted(() => ({ send: vi.fn() }))

vi.mock('./mailer', () => ({ send: mocks.send }))

import { send } from './mailer'
```

Without `vi.hoisted` the factory sees `undefined`.

### Mock scope and cleanup

Mocks are file-scoped, but a spy on a shared object or a stubbed global can leak into later tests in the same file. Configure cleanup deliberately:

- `clearMocks` clears calls and results.
- `mockReset` also removes implementations.
- `restoreMocks` restores the original implementations (best for spies).

Or handle it in `afterEach`:

```ts
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})
```

A test that passes only because a previous test left a mock in place is a false positive.

### What to mock

Mock at the boundary you do not control: network, clock, random, filesystem, third-party SDKs. Do not mock the module under test, or the test proves nothing. Prefer a fake server (MSW or a real test server) over mocking `fetch` in many places.

## Fake timers

- Enable with `vi.useFakeTimers()`, restore with `vi.useRealTimers()`.
- Advance with `vi.advanceTimersByTime` / `vi.runAllTimers` (confirm exact API in the installed version).
- `vi.setSystemTime` fixes `Date.now` for deterministic dates.
- Fake timers and real async code interact badly: flush promises with `await` and `vi.waitFor` rather than mixing sleeps.

## Coverage

Vitest supports two providers:

| Provider | Package | Strengths | Limits |
|---|---|---|---|
| `v8` (default) | `@vitest/coverage-v8` | Fast, no instrumentation step, low memory; AST-based remapping since v3.2 | Needs a V8 runtime; some minor V8 limitations |
| `istanbul` | `@vitest/coverage-istanbul` | Works on any JS runtime; can scope instrumentation | Slower, instrumented code, higher memory |

```ts
test: {
  coverage: {
    provider: 'v8',
    include: ['src/**/*.{ts,tsx}'],
    exclude: ['**/*.test.ts', '**/types.ts'],
    thresholds: { lines: 80, functions: 80, branches: 70 },
  },
}
```

Key facts:

- By default only imported files appear. Set `coverage.include` to source globs to see uncovered files.
- `--coverage` or `coverage.enabled: true` turns it on.
- Ignore hints (`/* v8 ignore ... */`, `/* istanbul ignore ... */`) may need `-- @preserve` because TypeScript transpilation strips comments.
- Custom providers are possible with `provider: 'custom'` and `customProviderModule`.
- Thresholds fail the run; a threshold without a scoped `include` measures the wrong set.

### Reading coverage honestly

- Line coverage hides untested branches; look at branch and function coverage.
- 100% coverage with weak assertions proves execution, not correctness.
- Generated code, types and config inflate or deflate the number; scope them out.
- Coverage of a file imported only by another test can appear without any direct test. Add the direct test.

## Verification

- Confirm a mock is applied by asserting the real implementation did **not** run.
- Run a file twice in one process (or reorder) to catch leaked mocks or timers.
- Compare the coverage report before and after a change for the changed module only.
- Record the provider and threshold values in the report; never claim a coverage number without the command output.
