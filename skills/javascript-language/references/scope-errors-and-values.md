# Scope, errors and values

## When to load this reference

Load for closure capture, `this` binding, retention, error wrapping, unhandled failures, equality/coercion defects, shallow copies, shared mutation, JSON round-trips, or cross-realm identity.

## Scope and closures

| Construct | Scope | Hoisting | Notes |
|---|---|---|---|
| `var` | Function or global | Initialized as `undefined` | Re-declarable; no block scope; loop iterations share one binding. |
| `let` | Block | Temporal dead zone until declaration | Per-iteration binding in a `for` head. |
| `const` | Block | Temporal dead zone until declaration | Binding cannot be reassigned; object contents can mutate. |
| `function` declaration | Enclosing function/block | Callable before its textual position | Block behaviour differs in strict/module code; keep declarations top-level. |
| `class` | Block | Temporal dead zone | Must be declared before use. |

A closure captures bindings, not values. If a callback reads a variable that is later reassigned, it sees the new value:

```js
const callbacks = [];
for (var i = 0; i < 3; i++) callbacks.push(() => i);
callbacks.map((fn) => fn()); // [3, 3, 3]

const fixed = [];
for (let j = 0; j < 3; j++) fixed.push(() => j);
fixed.map((fn) => fn()); // [0, 1, 2]
```

If a callback needs a snapshot, copy the primitive or create a new object. Do not assume destructuring deep-copies nested objects.

`this` rules:

- A method call `obj.method()` sets `this` to `obj`.
- A plain call `fn()` sets `this` to `undefined` in strict/module code, or the global object in sloppy mode.
- An arrow function captures `this` lexically; it cannot be rebound.
- `fn.call(x)`, `fn.apply(x, args)` and `fn.bind(x)` set it explicitly.
- Passing `obj.method` as a callback loses `obj`; bind it or wrap it in an arrow.

Retention: a closure keeps every binding it references alive. A long-lived listener that captures a request body, a DOM node or a large buffer prevents collection. Remove listeners, clear timers, unsubscribe observers, and bound caches. Measure retained memory; do not infer a leak from heap growth alone.

## Error model

Use `Error` subclasses for categories the caller can act on, and add context with `cause`:

```js
class UpstreamError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "UpstreamError";
  }
}

try {
  await callUpstream();
} catch (error) {
  throw new UpstreamError("upstream call failed", { cause: error });
}
```

- `cause` may be any value, but keeping an `Error` preserves the stack and chaining tools.
- `AggregateError` represents several independent failures and carries an `errors` iterable.
- `SuppressedError` represents a cleanup failure that suppressed an earlier error; `using` can produce a chain.
- Do not throw strings, numbers or plain objects; they lack a stack and are easy to mishandle.
- Do not catch an error merely to rethrow `error.message`; that discards the type, stack and cause.
- An empty `catch {}` is acceptable only when the failure is genuinely irrelevant and that decision is documented; even then, prefer an explicit comment.
- Stack traces across `await` are engine-dependent. Preserve operation context and correlation IDs rather than relying on the stack alone.
- `Error.isError` can identify errors across realms where available; `instanceof Error` fails for values from another realm.

Global handlers:

- Browser: `window.onerror` and `unhandledrejection`.
- Node: `uncaughtException` and `unhandledRejection`.
- These report failures that escaped all owners. They do not make the operation successful, and continuing after an uncaught exception is usually unsafe.

## Value semantics

| Comparison | Use when |
|---|---|
| `===` / `!==` | Default for values of known type; no coercion. |
| `Object.is` | You need `NaN` equal to `NaN` and `-0` distinct from `+0`. |
| `==` / `!=` | Only with a documented reason and both operands controlled; never for authorization. |

Loose equality can equate values that look unrelated (`0 == ""`, `false == "0"`, `null == undefined`). Validate and normalise untrusted input before comparing.

Other traps:

- `NaN !== NaN`; use `Number.isNaN`.
- `-0 === 0` is true; `Object.is(-0, 0)` is false.
- Objects and arrays compare by identity. Two structurally equal objects are not `===`.
- Spread and `Object.assign` are shallow. Nested objects remain shared.
- `Object.freeze` is shallow; nested objects can still mutate.
- `JSON.parse(JSON.stringify(x))` drops `undefined`, functions and symbols, throws on `BigInt` and cycles, turns `Date` into a string, and loses `Map`/`Set` identity.
- `structuredClone` handles many built-ins and cycles but not functions, symbols or class prototypes. Check target support.
- Cross-realm arrays fail `instanceof Array`; use `Array.isArray`. Cross-realm errors fail `instanceof Error`; use `Error.isError` where available or a validated shape.
- Mutating an array while iterating can skip or repeat elements; copy before filtering/removing when the semantics matter.

## Security boundary

- Coercion is not validation. Accept only the expected type, range and shape before a privileged decision.
- Prototype pollution: merging untrusted objects can set `__proto__`, `constructor` or `prototype`. Use own-property checks, a null-prototype target, or a schema validator, and reject unexpected keys.
- Do not serialize `cause`, headers, cookies or request bodies into a client response or shared log without redaction.
- Do not use `eval`, `new Function` or string timers to interpret input. Remove the dynamic path.
- Bound recursion and input size; a cyclic object or deeply nested structure can exhaust the stack or memory.

## Checklist

- The closure reads a binding whose lifetime and mutation are understood.
- Every callback that needs `this` is bound or written as an arrow at the correct lexical site.
- Long-lived listeners and caches have an explicit removal or bound.
- Errors carry a type, message, `cause` and non-sensitive operation context.
- The failure path is tested, including the global boundary if one exists.
- Comparisons use the strictest operator that expresses the intent.
- Copies are deep enough for the data, or the sharing is intentional and documented.
- Cross-realm values are checked structurally, not with `instanceof`.

## Sources

- MDN, *JavaScript execution model*, last modified 2026-11-02, for closures and realms.
- MDN, *Error: cause*, last modified 2026-10-26.
- MDN, *JavaScript resource management*, last modified 2026-09-11, for `SuppressedError`.
- MDN, *JavaScript* landing page, last modified 2026-10-28.
