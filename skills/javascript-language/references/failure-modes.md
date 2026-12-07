# Language failure modes

## When to load this reference

Load when you have a reproducible JavaScript symptom and need the mechanism, the smallest diagnostic and a safe fix. Stop at the first row that matches; do not bundle unrelated fixes.

## Diagnosis table

| Symptom | Mechanism | Minimal diagnostic | Fix and regression test |
|---|---|---|---|
| Callback logs the last loop value | `var` creates one function-scoped binding; closures capture the binding | Replace `var` with `let`, or copy the index; log inside and after the loop | Use `let` or an explicit copy; test all callback values. |
| `Cannot access 'x' before initialization` | Temporal dead zone | Move the access after the declaration or remove the cycle | Reorder initialization or extract a module; test the import graph. |
| Module import is `undefined` at startup | Circular import or evaluation order | Print the binding at the failing site and map the import cycle | Remove the cycle, extract shared values, or defer access behind a function. |
| Rejection never logged | Floating promise or a `catch` that returns `undefined` | Search for calls without `await`/`return`; add a temporary `unhandledrejection` listener | Return/await the promise, attach an owner, rethrow with `cause`; test the rejection. |
| Request returns before the write | Missing `await`/`return` in an async path | Add a delay or assertion after the caller resolves; trace the promise chain | Await or return the write; test that the write is complete when the handler resolves. |
| Slow loop over independent calls | Serial `await` | Count maximum in-flight operations | Bounded worker pool; test concurrency and per-item errors. |
| Timeout leaves work running | `Promise.race` used as cancellation | Assert whether the underlying operation still mutates state after the race | Pass an `AbortSignal`; test that the operation stops. |
| Generator leaves a file/handle open | Early `break`/`throw` without `finally` | Call `return()` manually and observe cleanup | Put cleanup in `finally`; test early exit and thrown errors. |
| `this` is `undefined` in a callback | Method passed unbound | Compare `obj.method` with `obj.method.bind(obj)` | Bind, wrap in an arrow, or change the API to avoid `this`. |
| `NaN` comparison never matches | `NaN !== NaN` | Check with `Number.isNaN` | Use `Number.isNaN` or a validated numeric path. |
| Two equal objects are not equal | Object identity, not structural equality | Compare with a deep-equality helper or explicit fields | Compare the fields that define identity; do not rely on `===` for value objects. |
| Nested update mutates the original | Shallow spread/`Object.assign` | Freeze the original in a test and attempt the update | Copy each changed level or use an immutable update helper; test original is untouched. |
| JSON clone loses data | JSON serialization limits | Compare input and output keys/types, including `Date`, `Map`, `undefined`, `BigInt` | Use an explicit serializer or `structuredClone` where supported; test the wire shape. |
| `instanceof` fails across iframe/worker | Different realm, different prototypes | Check `Array.isArray` or a structural brand | Use cross-realm-safe checks; test with a value from the other realm. |
| Authorization accepts an unexpected value | Loose equality or coercion | Enumerate coercions for `0`, `""`, `false`, `null`, arrays | Validate type and exact value; test rejected coercions. |
| Merge pollutes the prototype | Untrusted `__proto__`/`constructor` keys | Test with a payload containing `__proto__`; inspect the target prototype | Reject unexpected keys or use a null-prototype/schema-validated merge; test no pollution. |
| Memory grows after repeated requests | Closure/listener/timer retention | Take heap snapshots before and after a workload; count listeners | Remove listeners, clear timers, bound caches; measure again. |

## Safe recovery order

1. **Reproduce minimally.** One module, one promise chain, one loop, one generator, one coercion. Remove framework and host noise.
2. **Name the mechanism.** If you cannot say "microtask order", "cycle", "unclosed iterator" or "coercion", keep investigating.
3. **Fix at the owning layer.** Do not patch a symptom in a caller when the resource or promise is owned deeper.
4. **Add the failing test first.** It must fail for the reason you named, not for an unrelated setup error.
5. **Re-run the broader checks.** Lint, type check and the focused suite. Report anything not run.
6. **Separate cleanup.** A module migration or async-style rewrite is a different change.

## Reporting blocked work

State the exact runtime/version, command, error and missing evidence. If the target host is unavailable, say which host was not exercised. Do not present a Node result as proof of browser behaviour, or a jsdom result as proof of layout, storage or origin behaviour.

## Sources

- MDN, *Promise*, last modified 2026-10-26.
- MDN, *Iteration protocols*, last modified 2026-11-02.
- MDN, *JavaScript execution model*, last modified 2026-11-02.
- MDN, *Error: cause*, last modified 2026-10-26.
- MDN, *JavaScript resource management*, last modified 2026-09-11.
