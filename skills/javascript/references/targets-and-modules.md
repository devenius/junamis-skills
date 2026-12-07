# Targets and modules

## When to load this reference

Load when choosing a module format, reading a project's target configuration, or deciding what a transpiler, bundler or runtime must preserve. Load before proposing a new build setup or an ESM conversion.

## Record the target before choosing syntax

Separate four facts that are often conflated:

| Fact | Where to find it | Why it matters |
|---|---|---|
| Language edition the source uses | Syntax present in source, linter/parser config, `tsconfig` `target` | Determines whether syntax must be transformed. |
| Runtime engines that must execute the output | `engines`, CI image, browser matrix, deployment manifest | Determines which built-ins and host APIs exist. |
| Build pipeline | Bundler and version, transpiler and version, polyfill entry | A transpiler changes syntax; it does not add missing APIs. |
| Module format at each boundary | `package.json` `type`, file extension, `exports` conditions, bundler output | Determines linking, loading and interop behaviour. |

Write the four facts down. A recommendation that says "modern JavaScript" without them is not actionable.

Useful checks, when the files exist:

```bash
node --version
node -e "const p=require('./package.json'); console.log({engines:p.engines, browserslist:p.browserslist, type:p.type})"
npx browserslist
git grep -n '"target"\|"lib"\|"module"\|"moduleResolution"' -- 'tsconfig*.json'
```

`npx browserslist` only works when `browserslist` is configured and the package is installed. If it is absent, say so; do not invent a matrix.

## Syntax support is not API support

A build can lower optional chaining or private fields while leaving `Array.prototype.at`, `Object.groupBy`, `structuredClone` or `Promise.try` undefined at runtime. Check both:

1. **Syntax**: can the parser and transpiler accept and lower it for the declared target?
2. **API**: does the target engine provide the built-in, or does the project ship a polyfill that is loaded before the code runs?

If either answer is no, choose one of: raise the target, add a tested polyfill with its loading order, feature-detect and fall back, or do not use the feature. "It works locally" is not a target check.

Record the support source and date. MDN compatibility tables, the engine's release notes and the transpiler's target documentation are acceptable; an undated blog post is not.

## Module strategy

Prefer one module system per graph. Mixing systems is sometimes unavoidable at a package boundary, but it should be explicit and tested.

| Situation | Safe default | Trade-off |
|---|---|---|
| New application, modern browser and Node targets | Native ESM source, bundled for the browser | Requires explicit extensions or a bundler resolver; top-level `await` affects graph timing. |
| Existing CommonJS server code | Keep CJS until a planned migration; use dynamic `import()` for ESM-only dependencies | `require` cannot load an ESM graph that uses top-level `await`. |
| Library consumed by both ESM and CJS | Publish an explicit `exports` map; test both consumer types | Dual packaging can create two module instances and split state. |
| Browser-only script with no build | Native ESM with import maps or relative URLs | Bare specifiers need an import map; MIME type must be a JavaScript type. |
| Bundle-size-sensitive browser entry | ESM source plus bundler tree shaking and dynamic `import()` | Dynamic specifiers that the bundler cannot analyse may miss chunks. |

Module facts to preserve:

- ESM imports are hoisted and linked before evaluation. A cyclic import can expose a binding before its initializer runs; do not rely on a partially initialized namespace.
- Imports are live read-only views. Reassigning an exported binding in the exporter is visible to importers; mutating an exported object is visible too.
- Top-level `await` makes a module graph asynchronous. Dependent modules wait; independent modules may still evaluate. `require()` of such a graph fails in Node with `ERR_REQUIRE_ASYNC_MODULE`.
- `import()` returns a promise for the namespace object and is the portable way to load an ESM-only dependency from CJS. Bundlers may rewrite the specifier and emit a chunk.
- `import.meta` is host-defined. `import.meta.url` is common; `import.meta.dirname`/`filename` and `resolve` are host- or version-specific.
- Import attributes such as `with { type: "json" }` are validated by the host. Do not assume every bundler or runtime treats an untyped import the same way.

Package `exports`, condition ordering and dual-package strategy belong to `nodejs-packaging` when it is available. This reference only states what the language and module graph require.

## Build-time substitution versus runtime branching

Use build-time substitution when one host's code must not ship to the other:

- separate entry modules per host;
- bundler `define`/`replace` for constants guarded by `import.meta.env`-style flags;
- conditional `exports` at the package boundary.

Use runtime capability detection when the same module genuinely runs in both hosts and the branch is small:

```js
const hasFetch = typeof globalThis.fetch === "function";
```

Prefer `globalThis` feature checks over `typeof window` as a proxy for "browser". A worker, an SSR runtime or a test environment may expose neither `window` nor `process` in the way you expect. If detection changes which module is imported, use a dynamic `import()` and handle its rejection.

## Bundler obligations

A bundler must preserve, not reinterpret, the module semantics above. When a build changes behaviour, check:

- the resolved conditions for each entry (browser, import, require, default);
- whether a dependency was duplicated or externalised;
- whether a dynamic import produced a chunk that is actually deployed;
- whether tree shaking removed a module whose top-level side effects were required;
- whether source maps point at the deployed source.

Bundler configuration itself belongs to the detected bundler skill.

## Verification checklist

- The four target facts are recorded with commands or file paths.
- Syntax and API support are checked separately.
- One module system per graph is stated, with any interop boundary named.
- The resolved entry for each host is known, not assumed.
- A production build was inspected, not only a dev server.
- A real consumer or target host executed the artifact.

## Sources

- MDN, *JavaScript modules*, last modified 2026-11-09.
- MDN, *Modules across platforms*, last modified 2026-11-09.
- MDN, *Promise*, last modified 2026-10-26, for top-level `await` context.
- TC39, `tc39/ecma262` current draft README, accessed 2026-12-07.
