# Mocks

## Spies

```ts
import { vi } from 'vitest'
import * as api from './api'

const spy = vi.spyOn(api, 'fetchUser').mockResolvedValue({ id: '1' })
await loadUser('1')
expect(spy).toHaveBeenCalledWith('1')
```

- `vi.spyOn` wraps a property on an object. It works best on namespace imports (`import * as api`), not on destructured named imports, because a named import is a live binding captured by the calling module.
- The spy only records calls made **after** it was installed.
- Restore it when the test ends: `vi.restoreAllMocks()` in `afterEach`, or `restoreMocks: true`.

## Function doubles

```ts
const fn = vi.fn<(n: number) => number>()
  .mockReturnValue(1)
  .mockImplementationOnce((n) => n * 2)

fn.mockResolvedValue(data)
fn.mockRejectedValue(new Error('boom'))
expect(fn).toHaveBeenCalledTimes(1)
expect(fn).toHaveBeenNthCalledWith(1, 2)
const typed = vi.mocked(fn) // typed access in TypeScript
```

Match the real contract: same return shape, same error classes, same argument order.

## Module mocks and hoisting

`vi.mock` is hoisted above imports by the transform. The factory therefore cannot read a normal top-level variable:

```ts
// broken: `fake` is initialised after the hoisted factory runs
const fake = { charge: vi.fn() }
vi.mock('./payments', () => fake)

// fixed with vi.hoisted
const fake = vi.hoisted(() => ({ charge: vi.fn() }))
vi.mock('./payments', () => fake)
```

Other shapes:

```ts
vi.mock(import('./payments'), async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, charge: vi.fn(actual.charge) }
})

vi.mock('./payments')                 // automock (or adjacent __mocks__)
vi.mock('./payments', { spy: true })   // keep implementations, track calls
vi.unmock('./payments')               // undo for this file

const { charge } = await import('./payments') // with vi.doMock
vi.doMock('./payments', () => ({ charge: vi.fn() }))
```

The dynamic `import('./payments')` form inside `vi.mock` is stripped before execution but lets TypeScript validate the path and type `importOriginal`.

## ESM pitfalls

- `vi.mock` replaces **external access** to a module. Calls made inside the same module (one export calling another) are not intercepted. This is intentional; refactor for dependency injection if you need to control them.
- Named imports are live bindings, but a value already read into a local variable will not update. Replace the module before it is imported.
- With browser mode's native ESM, module namespace objects are sealed; `vi.spyOn` on exports does not work. Use `vi.mock(path, { spy: true })` instead.
- Externalized dependencies may be evaluated once per worker; a `spy: true` mock can therefore affect other code in that worker.

## Automocking

`vi.mock(path)` without a factory loads an adjacent `__mocks__` file if present; otherwise it deep-clones the module and replaces functions with no-ops (arrays empty, getters `undefined`). This hides real behaviour quickly. Prefer a factory that returns only the exports the test needs, or `{ spy: true }` when you want tracking without replacement.

## Cleanup

| Helper | Clears calls | Resets implementations | Removes the spy wrapper |
|---|---|---|---|
| `vi.clearAllMocks()` | yes | no | no |
| `vi.resetAllMocks()` | yes | yes, back to the original implementation | no; the spy stays installed |
| `vi.restoreAllMocks()` | yes | yes | yes, restores the original descriptor |

`mockReset()` on a spy keeps it installed and pointing at the original method; `mockRestore()` removes it. For a plain `vi.fn()`, restore and reset are equivalent. Config equivalents: `clearMocks`, `mockReset`, `restoreMocks`. Prefer explicit cleanup in the file when the config is shared or unknown. Also restore globals (`vi.unstubAllGlobals`) and env (`vi.unstubAllEnvs`).

## Rules

1. Keep the unit under test real.
2. Mock the boundary, not the internals.
3. Assert the outcome; assert calls only when the call is the contract.
4. One mock shape per collaborator, close to the real contract.
5. If a mock needs a comment to explain what it fakes, the boundary is probably wrong.
