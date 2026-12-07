# Modules, iteration and resources

## When to load this reference

Load for ESM/CommonJS linking questions, live bindings, cycles, top-level `await`, dynamic `import()`, iterator or async-iterator behaviour, generator cleanup, or `using`/`DisposableStack` decisions.

## Module linking

ESM is static: the module graph is built and linked before evaluation. Imports are hoisted, so their side effects run before the rest of the importing module executes, regardless of where the `import` declaration appears in the source.

Facts that cause defects:

- **Live bindings.** An imported binding reflects the exporter's current value. You cannot reassign the import, but you can mutate the exported object. Do not treat a destructured copy as live.
- **Cycles.** With a circular graph, one module may evaluate while its dependency's binding is still uninitialized. Access can throw a temporal-dead-zone `ReferenceError` or observe a partially initialized namespace. Remove the cycle, extract shared values into a third module, or defer access behind a function.
- **Top-level `await`.** A module with top-level `await` evaluates asynchronously. Modules that depend on it wait; independent modules may still run. `require()` cannot load an ESM graph containing top-level `await`; use `import()`.
- **Dynamic import.** `import(specifier)` returns a promise for the module namespace and can be called from both ESM and CJS. A bundler may rewrite it and emit a separate chunk; an unanalysable dynamic specifier may not be bundled.
- **`import.meta`.** Host-defined. `import.meta.url` is portable; other properties such as `dirname`, `filename` or `resolve` are host- or version-specific.
- **Import attributes.** `with { type: "json" }` asks the host to validate the module type. Do not assume every runtime or bundler treats an untyped import identically.

## ESM versus CommonJS

| Topic | ESM | CommonJS |
|---|---|---|
| Analysis | Static, linked before evaluation | Runtime `require`, evaluated when called |
| Exports | Named and default live bindings | One `module.exports` value |
| Module-scoped names | None of `require`, `module`, `exports`, `__dirname`, `__filename` | All are injected |
| Specifier resolution | Host-defined; browsers use URLs, Node uses its ESM algorithm | Node-style resolution with `node_modules` |
| Top-level `await` | Supported in modules | Not applicable; `require` cannot load an async graph |
| Interop | Can import CJS default; named detection is heuristic | `import()` can load ESM; `require()` of ESM is limited |

For a language-level conversion:

1. Make the module format explicit (`type`, extension or entry configuration).
2. Replace `require`/`module.exports` with `import`/`export`; do not mix them in one file without a documented interop reason.
3. Replace `__dirname`/`__filename` with `import.meta.url`-based resolution.
4. Preserve named exports; avoid default-only exports when CJS consumers need named access.
5. Add a consumer test that imports the module the same way the consumer will.
6. Do not combine the conversion with behavioural changes.

Package `exports` maps and publishing strategy belong to `nodejs-packaging`.

## Iteration protocols

An object is iterable when it has `[Symbol.iterator]()` returning an iterator. An iterator has `next()` returning `{ value, done }` and may implement `return()` and `throw()`.

- `for...of`, spread, destructuring, `yield*` and many constructors consume sync iterables.
- `for await...of`, async generators, `yield*` in async generators and `Array.fromAsync` (where available) consume async iterables.
- `[Symbol.asyncIterator]()` methods return promises of iterator results. If `[Symbol.asyncIterator]` is `null`/`undefined`, async iteration can fall back to the sync protocol and wrap it.
- A `break`, `throw` or early consumer exit can call `return()`. The language does not call `return()` after `next()` already returned `done: true`.
- If `next()` throws, the language assumes the iterator cleaned up and does not call `return()`. Put cleanup in `finally` so it runs on normal completion and on early return.
- `yield*` forwards `return()` and `throw()` to the inner iterator; ordinary wrappers may not.

A safe resource-holding generator:

```js
// handle is a project-defined resource with lines() and close()
function* readLines(handle) {
  try {
    for (const line of handle.lines()) yield line;
  } finally {
    handle.close();
  }
}
```

Test early exit explicitly:

```js
const iterator = readLines(handle);
iterator.next();
iterator.return();
// assert handle.close() ran
```

## Generators or arrays?

| Situation | Prefer | Reason |
|---|---|---|
| Small, finite data and a clear transformation | Array methods | Readable and easy to debug. |
| Large or infinite sequence | Generator or iterator | Lazy; avoids materialising the whole sequence. |
| Resource lifetime tied to consumption | Generator with `try/finally` | Cleanup on early exit, if the iterator is closed. |
| Async source with backpressure | Async generator or host stream | Natural pause/resume; host stream owns buffering policy. |
| Repeated iteration over the same data | Array or re-iterable collection | A generator object is usually single-use. |

Do not use a generator merely to look modern. If the consumer immediately spreads it into an array, the laziness is lost and the overhead remains.

## Explicit resource management

Where the target supports it, `using` and `await using` call `[Symbol.dispose]()` or `[Symbol.asyncDispose]()` when the binding leaves scope, in reverse declaration order.

```js
async function writeData(handle) {
  using resource = handle;
  await resource.write("data");
} // resource[Symbol.dispose]() runs when the function returns or throws
```

- `using` cannot appear at the top level of a classic script; it can appear at module top level.
- A disposal error while another error is propagating produces a `SuppressedError` chain.
- `DisposableStack`/`AsyncDisposableStack` handle conditional acquisition, `adopt()` for resources without the protocol, `defer()` for free cleanup, and `move()` to transfer ownership.
- `using` is not ownership. An alias, closure or global can still retain the resource. Do not use a disposed resource.
- On targets without `using`, use nested `try/finally` in reverse acquisition order. Do not polyfill syntax with a runtime helper that changes scoping.

On 2026-12-07, Node.js 26.14.0 accepted `using` and exposed `DisposableStack`; other targets must be checked individually.

## Verification

- A module-cycle test imports the graph and asserts the binding is initialized, not merely that the import resolves.
- An iterator-cleanup test breaks early and asserts the `finally` side effect.
- A resource test throws inside the `using` scope and asserts disposal plus the propagated error.
- A module-format test runs the actual consumer path, not only the source test runner.
- A dynamic-import test confirms the chunk is deployed and loadable.

## Sources

- MDN, *JavaScript modules*, last modified 2026-11-09.
- MDN, *Modules across platforms*, last modified 2026-11-09.
- MDN, *Iteration protocols*, last modified 2026-11-02.
- MDN, *JavaScript resource management*, last modified 2026-09-11.
- Local probe on Node.js 26.14.0, 2026-12-07, for `using` and generator `finally` on `return()`.
