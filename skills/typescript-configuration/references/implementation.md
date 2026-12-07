# TypeScript configuration implementation

## When to load this reference

Load when planning a strictness rollout, choosing `module`/`moduleResolution`, laying out project references, or building the packed-artifact consumer fixture.

## 1. Strictness ladder

`strict` is a family flag. Enabling it also enables `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `noImplicitThis`, `alwaysStrict`, `useUnknownInCatchVariables` and `strictBuiltinIteratorReturn`. Turning off one member is a local decision that should be named and dated.

| Flag | Catches | Typical migration cost |
|---|---|---|
| `strict` | Null/undefined misuse, implicit `any`, unsound function parameters | High on legacy code; start at leaf modules |
| `noUncheckedIndexedAccess` | Reads from arrays, records and index signatures that may be absent | Medium; forces real absence handling |
| `exactOptionalPropertyTypes` | Assigning `undefined` to an optional property that means "absent" | Medium; requires explicit `\| undefined` where intended |
| `noImplicitOverride` | A base-class method renamed while a subclass silently stops overriding | Low; add `override` |
| `noFallthroughCasesInSwitch` | Accidental switch fallthrough | Low |
| `noPropertyAccessFromIndexSignature` | Dot access that bypasses an index signature | Low to medium; use bracket access deliberately |
| `noImplicitReturns` | A code path that falls off the end | Low |
| `noUnusedLocals` / `noUnusedParameters` | Dead bindings | Low, but noisy during refactors |
| `useUnknownInCatchVariables` | Treating a caught value as `Error` without checking | Low; narrow with `instanceof` |
| `isolatedModules` | Syntax that only works with whole-program type information | Low to medium; use `export type` |
| `verbatimModuleSyntax` | Import/export forms that change meaning under another emitter | Medium; explicit type-only imports |
| `isolatedDeclarations` | Declaration emit that needs inference across files | High; annotate exported APIs |

Rollout method:

1. Capture the baseline error count with the project's compiler.
2. Enable the flag for the leaf package or a bounded directory first; fix those errors.
3. Move the boundary outward only after the inner slice is clean.
4. Keep a ratchet: a CI check that the error count cannot increase, or a per-directory config that only grows.
5. Record every remaining exception with an owner; do not keep a permanent global exclude that hides new code.
6. Revert the flag if the slice cannot be made green; a half-enabled flag that everyone ignores is worse than a documented plan.

## 2. Flag migration notes

| Old setting | Modern replacement | Reason |
|---|---|---|
| `moduleResolution: "node"` / `"node10"` | `nodenext` for Node, `bundler` for bundled code | `node10` models Node 10 and is deprecated in TypeScript 6.0 |
| `module: "commonjs"` for Node output | `module: "nodenext"` | Emits per-file format based on extension and `package.json` `type` |
| `module: "amd"` / `"umd"` / `"system"` | ESM plus a bundler, or stay on 5.x until migrated | Deprecated in 6.0 |
| `target: "es5"` | Modern evergreen target, or an external compiler | Deprecated in 6.0 |
| `baseUrl` plus `paths` | `paths` with explicit `./src/...` prefixes, or package `imports` | `baseUrl` is deprecated and is a resolution root |
| `esModuleInterop: false` | Leave it enabled (default in modern modes) | Safer CJS/ESM interop; `false` is deprecated in 6.0 |
| `importsNotUsedAsValues` / `preserveValueImports` | `verbatimModuleSyntax` | Clearer per-file emit and explicit type imports |
| `paths` for monorepo packages | Workspace links plus real `exports` | `paths` does not affect emit and bypasses package resolution |
| `skipLibCheck: true` forever | Keep only with a measured reason and a periodic full check | It can hide a dependency's broken declarations |

`ignoreDeprecations: "6.0"` is a migration aid, not a destination. TypeScript 7 is documented as removing the deprecated options.

## 3. Resolution decision tree

1. **Does the output run directly in Node?**
   - Use `module: "nodenext"` and let it imply `moduleResolution: "nodenext"`.
   - Set `"type": "module"` for ESM emit, or use `.mts`/`.cts` deliberately.
   - `node18`/`node20` pin fixed Node behavior; `nodenext` follows current Node.
2. **Does a bundler own resolution and emit?**
   - Use `module: "preserve"` (or `esnext`) with `moduleResolution: "bundler"`.
   - Use `noEmit` or `emitDeclarationOnly`; the bundler emits JavaScript.
   - Do not set `"type": "module"` merely to make the editor happy; confirm the bundler's interop behavior.
3. **Is this a published library?**
   - Compile and test under `nodenext`, even if you also bundle. Node-compatible module code usually works in bundlers; the reverse is not true.
   - If you bundle declarations, test them under the consumer's mode; a single compilation cannot check two different emit formats.
4. **Browser, no bundler?**
   - Approximate with `nodenext`, `"type": "module"`, explicit extensions, and `paths` or import maps for bare specifiers. This is a documented approximation, not a dedicated browser mode.
5. **Anything else?**
   - Do not choose `classic`; it is removed/deprecated in modern versions. Do not choose `node10` for new work.

Key rules:

- Extension substitution means `import "./mod.js"` can resolve to `mod.ts` for checking while emitting `./mod.js`.
- `nodenext` requires explicit extensions on relative imports; `bundler` does not. A published package must satisfy the stricter host.
- `paths` changes type resolution only; it does not rewrite emitted specifiers. Prefer package `imports` (`#internal/*`) or workspace links.
- `typeRoots`/`types` control global declarations, not module resolution. Start with the narrow list the project actually needs.
- `resolveJsonModule` types the static JSON shape; it does not validate the file at runtime.

## 4. Declaration output

- `declaration: true` emits `.d.ts`; `declarationMap` lets editors jump to source; `emitDeclarationOnly` is for bundler-owned JavaScript.
- `rootDir` determines the path inside `outDir`. Set it explicitly; TypeScript 6.0 defaults it to the config directory, so omitting it can produce `dist/src/...`.
- The package `types` or `exports["."].types` must point at the emitted entry that actually exists after packing.
- `stripInternal` removes `@internal` declarations but does not remove the runtime code; do not use it as a security boundary.
- `removeComments` reduces size but removes documentation from declarations; decide deliberately.
- `declarationMap` plus shipped sources improves navigation but increases artifact size and may expose internal source. Treat it as a publishing decision.

## 5. Project references

Layout:

```text
tsconfig.json                 # solution: files [], references to packages
tsconfig.base.json            # shared compiler options
packages/core/tsconfig.json   # composite, declaration, rootDir src, outDir dist
packages/api/tsconfig.json    # composite, references ../core
```

Rules:

- A referenced project must be `composite` and emit declarations.
- `tsc -b` builds dependencies first and treats errors as fatal for the graph.
- `tsc -b --dry` shows the plan; `--clean` removes outputs; `--force` ignores timestamps.
- A referenced project is consumed through its declarations, not its source. Build after cloning or configure the editor's source redirect deliberately.
- `disableSourceOfProjectReferenceRedirect` can reduce editor cost in very large graphs, at the price of requiring built declarations.
- Avoid reference cycles; split shared types into a leaf package instead.

## 6. Consumer fixture recipe

1. Build the package with the build config.
2. Run `pnpm pack` and note the tarball path.
3. Create a clean directory outside the workspace; add a `package.json` with the consumer's `type`.
4. Install the tarball, not the workspace package.
5. Write `consumer.ts` that imports the root and each public subpath.
6. Compile with a config that uses the consumer's `module`/`moduleResolution`, `strict: true`, `noEmit: true` and `skipLibCheck: false`.
7. Repeat for the other module mode if the package claims dual support.
8. Inspect `npm pack --dry-run` output and assert no `src/`, tests, credentials or unexpected maps ship.

```ts
// consumer.ts
import { createClient } from "example-package";
import type { ClientOptions } from "example-package/contracts";

const options: ClientOptions = { timeoutMs: 1000 };
export const client = createClient(options);
```

A workspace-only type-check does not prove this fixture. The installed tarball can have different paths, missing subpaths or a declaration entry that resolves differently.

## 7. Performance checks

- `tsc --extendedDiagnostics` reports parse, bind, check and emit time plus file and type counts. Record it before and after a change.
- `incremental` / `tsBuildInfoFile` speed up repeat builds; cache the build info keyed to compiler version, config and lockfile.
- Narrow `include` and `types`; a broad `@types` load is a common avoidable cost.
- `skipLibCheck` trades dependency checking for speed. Measure a clean build, not only a warm one.
- `isolatedDeclarations` can make declaration emit cheaper and more parallel, but requires explicit exported types.

## Sources

- TypeScript TSConfig reference, checked 2026-12-07.
- TypeScript 6.0 release notes, checked 2026-12-07.
- TypeScript Modules Reference and “Choosing Compiler Options”, checked 2026-12-07.
- TypeScript “Project References”, checked 2026-12-07.
- Node.js v26.14.0 “Modules: Packages”, checked 2026-12-07.
