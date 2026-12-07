# TypeScript failure modes and recovery

## When to load this reference

Load this when a TypeScript symptom needs a cause and a safe recovery path: an unsound cast, an `any` leak, optional/nullable confusion, declaration drift, module-resolution mismatch, a silent union fallthrough, or compiler slowdown.

## Reading a TypeScript failure

Separate three facts before changing code:

1. **What the compiler checked** — the effective config, compiler version and exact diagnostic.
2. **What the runtime can do** — the value's actual source and shape, independent of the annotation.
3. **What the consumer sees** — the emitted JavaScript, declaration file, export map or module mode.

Most "TypeScript is wrong" reports collapse once these three are separated. Do not start from the proposed fix.

## Symptom → cause → recovery

### 1. Invalid data passes because of a cast

**Symptom:** `JSON.parse` output is assigned to a domain type with `as User`; missing fields surface far from the boundary.

**Cause:** a type assertion is a compile-time claim. It does not inspect the value and is erased from the output.

**Recovery:** change the source to `unknown`, validate with a schema or a hand-written guard, construct the domain value from checked fields, and return a typed failure. Add rejection tests for a missing field and a wrong type. Keep any unavoidable cast inside the parser, immediately after a guard.

**Verify:** a test that passes malformed payloads through the real parser and asserts that no domain object is produced.

### 2. `any` spreads through a helper

**Symptom:** a generic helper returns `any`, or a callback parameter is implicitly `any`, and unrelated call sites stop being checked.

**Cause:** `any` is assignable both ways and poisons inference through the call chain.

**Recovery:** replace it with `unknown` at the input and narrow, or add a constrained generic that relates input and output. If the value is genuinely dynamic, keep `unknown` and require a guard at each use. Search the call sites; fixing only the declaration may leave previously hidden errors.

**Verify:** the type-check now reports real errors at call sites, and the diff contains no new `any`.

### 3. Optional is confused with nullable

**Symptom:** `field?: string` is used for an API that sends `"field": null`; code checks `!== undefined` and still crashes or serializes the wrong shape.

**Cause:** an optional property may be absent; a nullable property is present with a null value. JSON, databases and forms distinguish these.

**Recovery:** model the real states, for example `field: string | null` versus `field?: string`, and keep the wire type separate from the internal type when they differ. Update serialization and database nullability together.

**Verify:** a round-trip test covers absent, null and present values.

### 4. Declarations drift from runtime

**Symptom:** the package's `.d.ts` exposes a function or field that the emitted JavaScript does not have, or omits one it does.

**Cause:** declarations were hand-written, generated from a stale build, or produced by a different config than the runtime.

**Recovery:** generate declarations from the same source and config, rebuild, and compile a consumer fixture against the packed artifact. Inspect `npm pack --dry-run` and the export map. Delete hand-maintained duplicates.

**Verify:** the fixture compiles and runs against the packed output, not against `src/`.

### 5. Module resolution disagrees with the runtime

**Symptom:** the repo's check passes, but consumers under `NodeNext` cannot find types, or a bundler resolves a path that Node does not.

**Cause:** `module`/`moduleResolution` describe a different environment than the consumer's; `exports` lacks a `types` condition; `baseUrl` or path aliases are compile-only.

**Recovery:** reproduce in a clean fixture with the consumer's module mode. Prefer explicit `exports` conditions and Node-compatible specifiers. Route package layout and dual-format strategy to `nodejs-packaging`; do not weaken types to hide the mismatch.

**Verify:** the fixture uses the consumer's real `moduleResolution`, installs the packed tarball, and resolves every public entry point.

### 6. A new union member falls through

**Symptom:** a reducer or renderer handles the current members, a new member is added, and the code silently does nothing.

**Cause:** the switch has no exhaustiveness check, or the function lacks an annotated return type that would expose a missing path.

**Recovery:** use a discriminated union, annotate the result, and add a `never` check in the default branch. A compile-time test that adds a member should fail before the runtime test does.

**Verify:** temporarily add a member in a type-only fixture and confirm the compiler rejects the handler.

### 7. Type complexity slows the editor or CI

**Symptom:** completion and diagnostics lag, or `tsc` time grows after a type-only change.

**Cause:** deep conditional recursion, huge unions, distributive types over large object unions, or template-literal types over unbounded strings.

**Recovery:** name intermediate types, cap the input domain, replace recursion with a lookup table, or move derivation to code generation. Compare `tsc --extendedDiagnostics` before and after; do not claim a speedup without both measurements.

**Verify:** the same checks pass, the measured check time is recorded, and the simplified type still rejects the original bad input.

### 8. Generated code is edited by hand

**Symptom:** the fix works until the next generation run overwrites it.

**Cause:** the source of truth is a schema, OpenAPI document, database or framework route tree, not the generated file.

**Recovery:** revert the hand edit, change the source, regenerate, and add or update the generated-file marker and CI drift check. If the generator cannot express the needed type, wrap the generated type rather than editing it.

**Verify:** regeneration produces no diff, and the custom wrapper is covered by a type or runtime test.

### 9. Editor and CI disagree

**Symptom:** the editor shows no error; CI fails, or the reverse.

**Cause:** different compiler versions, different config selection, stale build info, or a language-service plugin using its own TypeScript.

**Recovery:** run the CI command locally, compare `tsc --version` and `--showConfig`, and clear incremental build metadata only when its staleness is demonstrated. Pin the compiler used by CI and the editor workspace.

**Verify:** both environments report the same version and config for the changed project.

### 10. Legacy defaults are assumed

**Symptom:** advice based on TypeScript 5.x defaults fails on a 6.x/7.x project, or a new project silently enables stricter defaults than expected.

**Cause:** TypeScript 6.0 changed defaults (`strict`, `module`, `target`, `types`, `rootDir`) and deprecated legacy options; 7.0 removes those options. Projects can also set any of these explicitly.

**Recovery:** read the effective config and compiler version. State which default belongs to which major. Do not "fix" a 6.x project by re-adding a removed option; migrate the configuration instead.

**Verify:** `tsc --showConfig` shows the intended values and the check passes on the pinned compiler.

## Blocked work

Report `blocked` when the compiler, config, schema, consumer fixture, runtime version or credential needed to reproduce is unavailable. Include the exact command, its output, the smallest missing input, and the decision required. Never fill the gap with an invented diagnostic, a benchmark number or a claim that a check passed.
