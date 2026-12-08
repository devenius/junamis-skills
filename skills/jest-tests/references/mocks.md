# Mocking in Jest

## Function doubles

```
const fn = jest.fn().mockReturnValue(1)
fn.mockResolvedValue({ id: '1' })
fn.mockImplementationOnce(() => { throw new Error('boom') })

const spy = jest.spyOn(service, 'save').mockResolvedValue(undefined)
expect(spy).toHaveBeenCalledWith({ id: '1' })
spy.mockRestore()
```

- `jest.fn()` is a fresh double; `jest.spyOn(obj, name)` wraps a real method and can be restored.
- Prefer a faithful fake with real semantics over a recorder that only counts calls.
- `jest.mocked(fn)` (TypeScript) types a mock without losing the original signature.

## Module mocking

```
jest.mock('./pricing', () => ({
  quote: jest.fn(() => ({ total: 10 })),
}))

// partial mock
jest.mock('./utils', () => ({
  ...jest.requireActual('./utils'),
  now: jest.fn(() => 0),
}))
```

- In CommonJS, `jest.mock` calls are hoisted above imports by `babel-jest`/`ts-jest`, so the mock is in place before the module loads.
- The factory runs when the module is first required, and may not reference out-of-scope variables unless their names start with `mock` (or they are `jest`).
- `jest.doMock` / `jest.dontMock` are not hoisted; use them with `require`/`import()` when order matters.
- In ESM, hoisting does **not** apply. Use `jest.unstable_mockModule(path, factory)` and then `await import(path)`.

## Manual mocks

- For a user module: create `__mocks__/moduleName.js` adjacent to the module; `jest.mock('./moduleName')` uses it.
- For a `node_modules` package: put it in the root `__mocks__/`; it is used automatically (or with `jest.mock('pkg')`).
- `jest.unmock('pkg')` opts out.
- An automock (`automock: true` or `jest.createMockFromModule`) derives a mock from the real shape; it drifts as the real module changes. Prefer a hand-written fake for anything meaningful.

## Module registry and isolation

- Each test file gets its own registry by default. `jest.resetModules()` gives each test a fresh one, clearing singleton state.
- `jest.isolateModules(() => { ... })` loads a module graph in isolation for one callback.
- `jest.replaceProperty(obj, 'key', value)` swaps a property safely and restores it.

## Lifecycle

| Config | Equivalent | Keeps implementation? |
|---|---|---|
| `clearMocks` | `jest.clearAllMocks()` | yes |
| `resetMocks` | `jest.resetAllMocks()` | no |
| `restoreMocks` | `jest.restoreAllMocks()` | restores originals |

Choose deliberately. A shared mock leaking an implementation into another test is a classic false pass.

## Asserting

- Assert outcomes first; assert calls only when the call is the contract.
- `toHaveBeenCalledWith` checks arguments; `toHaveBeenLastCalledWith` the last call.
- Use `expect.objectContaining` for partial argument matching.
- Clear between assertions if you need per-phase call counts (`mockClear`).

## Anti-patterns

- Mocking the subject under test.
- Automocking an auth module to allow-all so the denial path is never exercised.
- A mock whose shape no longer matches the real module.
- Forgetting to restore a spy on a shared object.
- Asserting a call happened but never asserting the user-visible result.
