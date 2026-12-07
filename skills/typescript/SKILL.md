---
name: typescript
description: "Use when a TypeScript task is broad or mixed, or when it is unclear whether a defect is a type-modelling problem, a lying runtime boundary, or a compiler, module-resolution or publishing problem. Also use for incremental JavaScript-to-TypeScript migration and for reviewing a typed codebase's soundness claims. Acts as the family entry point, selects the narrowest TypeScript capability, and states the cross-cutting rules that keep compile-time types honest about runtime data."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: typescript
  category: languages
  kind: language
---

# TypeScript

## Purpose and activation

Use TypeScript to make JavaScript behaviour safer to change without pretending that types exist at runtime. This family owns the connection between three concerns that are usually taught separately: compile-time modelling, runtime validation at untrusted boundaries, and the compiler configuration that decides what is checked, emitted and resolved.

The outcome is a scoped decision or change that names the failure class, selects the matching capability, is reproduced with the project's own compiler, and is verified at the runtime or consumer edge. Residual unsoundness is documented rather than hidden.

Activate when:

- the task names TypeScript but not a specific concern ("our types are a mess", "make this type-safe");
- several concerns are entangled (a cast hides bad JSON and the package's declarations also fail for consumers);
- a JavaScript project is moving to TypeScript and the strictness, file and build boundaries must be chosen;
- a review must distinguish a compiler guarantee from a runtime assumption;
- the same diagnostic appears differently in the editor, CI and a consuming package.

Deactivate once the task resolves to one narrow concern; load that capability directly instead of carrying the whole family.

## When not to use

- JavaScript runtime semantics (promises, closures, modules, coercion) are the cause: use `javascript` or `javascript-language`.
- The defect is purely compile-time modelling, inference, narrowing or utility types: use `typescript-type-system`.
- Untrusted input, DTOs, serialization or generated clients are the subject: use `typescript-contracts`.
- Strictness flags, module resolution, declaration emit, project references or consumer type tests are the subject: use `typescript-configuration`.
- Framework component, routing or rendering behaviour is central: use the detected framework skill and add TypeScript guidance only for the typed seam.
- Product API design, status codes or versioning policy are being chosen: use `api-design`; this family only types the chosen contract.
- A measured Node.js memory, event-loop or throughput problem is the subject: use `nodejs-performance`.
- General review, refactoring or delivery discipline is the missing input: use `software-engineering` or `software-engineering-code-review`.

## Project discovery

Establish these before recommending anything. Record unknowns instead of assuming a modern default.

| Area | Evidence to collect |
|---|---|
| Compiler | `pnpm exec tsc --version` (or the project's package manager equivalent), plus `node -p "require('typescript/package.json').version"` to confirm the resolved compiler. Note editor and CI compiler versions separately. |
| Config | Every `tsconfig*.json`; `tsc --showConfig` for the effective merged options of the project being changed. Identify which config checks, which emits and which only builds references. |
| Outputs | `target`, `lib`, `module`, `moduleResolution`, `declaration`, `declarationMap`, `rootDir`, `outDir`, `noEmit`, `composite`. |
| Strictness | `strict` plus explicit flags: `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `useUnknownInCatchVariables`. |
| Module edge | `package.json` `type`, `main`, `types`, `exports`, `files`; whether source, generated and vendored files are mixed. |
| Runtime edge | Node/browser/edge runtime version, framework code generation, schema or validation library and its version. |
| Checks | Exact type-check, build, test, lint and pack commands; which ones CI enforces; the current result on an unmodified tree. |
| Acceptance | The observable guarantee: a rejected payload, a consumer fixture that compiles, a declaration file that matches runtime, a strictness stage that passes. |

TypeScript 6.0 changed several defaults, including `strict: true`, `module: "esnext"`, a floating `target`, `types: []` and `rootDir` defaulting to the config directory. It also deprecated or removed legacy options such as `target: "es5"`, `moduleResolution: "node10"`/`"classic"`, `baseUrl`, AMD/UMD/SystemJS output and `outFile`; the same release notes state that 7.0 does not support the deprecated options. Always read the effective config and installed compiler rather than applying 5.x defaults from memory.

## Workflow

1. **Restate the guarantee.** One or two sentences: what must be true, for whom, and how it will be observed. "The API may omit `email`; the UI must not crash" is a boundary guarantee, not a type annotation request.
2. **Discover the compiler and edges.** Complete the table above. Capture a baseline type-check with the exact command before editing.
3. **Classify the failure.** Choose modelling, boundary, build/publishing or runtime semantics using the table below. A mixed request is normal at family level; name each class.
4. **Select the narrowest capability.** Load one child unless the evidence genuinely spans two. Do not load all three because the codebase is typed.
5. **Reproduce with the project compiler.** Use the pinned version and effective config. An editor diagnostic from a different compiler build is a clue, not proof.
6. **Choose the least-powerful fix.** Prefer a union, a discriminated result, a constraint or a runtime guard over conditional-type machinery or a cast. Keep type changes separate from behaviour changes where possible.
7. **Verify at the real edge.** Run the project's type-check, the schema or contract test, a declaration build, and a consumer fixture when the package is published.
8. **Report.** Name the compiler and configs used, the failure class, the diagnostics or runtime failures resolved, the validation added, and any unsoundness that remains.

### Failure-class selection

| Class | Evidence | Capability | Typical deliverable |
|---|---|---|---|
| Modelling | Assignability or inference errors; a new union member is silently ignored; callers need casts | `typescript-type-system` | Simpler representation, inference design, exhaustiveness check, type test |
| Boundary | External JSON, env, storage or messages are asserted into domain types; runtime values violate the declared shape | `typescript-contracts` | `unknown` input, schema or guard, derived type, failure policy, rejection test |
| Build/publishing | Local check passes but a consumer cannot resolve types; declarations point at the wrong paths; module mode disagrees with runtime | `typescript-configuration` | Correct config split, declaration output, exports conditions, consumer fixture |
| Runtime semantics | Types are correct but promises, `this`, coercion, mutation or module caching cause the defect | `javascript` / `javascript-language` | Runtime-level fix plus a regression test; no type-only patch |

If a child is unavailable, apply this family's rules and the closest reference, state which specialist guidance is missing, and do not present the fallback as equivalent.

## Correctness, security and operations

- **Compile-time is not runtime.** Erased types cannot validate JSON, environment variables, database rows or message payloads. Treat every external value as `unknown` until a runtime check proves its shape.
- **`unknown` before `any`.** `any` disables checking through a call chain and can hide a security assumption. Replace it with `unknown` plus narrowing, a precise generic, or a validated boundary type.
- **Casts are assertions, not proofs.** `value as T` and `@ts-ignore` silence the compiler without changing the value. A cast is acceptable only after a guard has established the shape, at one documented boundary, as narrow as possible.
- **Model optional and nullable separately.** `field?: string`, `field: string | null` and `field: string | undefined` are different contracts for JSON, forms and databases. Choose deliberately and test serialization.
- **Declarations follow source.** Published `.d.ts` files must be generated from the same source and checked against a consumer fixture. Hand-maintained declarations drift.
- **Do not edit generated files.** Change the schema, generator or source of truth and regenerate; mark generated paths so the next contributor does not patch them.
- **Strictness is a project decision.** New projects should start strict. Existing projects need a staged, measured migration rather than a flag flip that buries real defects in a thousand diagnostics.
- **Performance is part of correctness.** Deep conditional types, huge unions and recursive template literals slow the editor and CI even though they erase at runtime. Measure before adding complexity.
- **Security assumptions need runtime proof.** A type predicate, cast or branded ID that gates authorization must be backed by a server-side check and a negative test.

Version-dependent advice: `satisfies`, `const` type parameters, `NoInfer`, `erasableSyntaxOnly`, module-resolution modes and 6.0/7.0 defaults differ by compiler version. Confirm the feature and the flag in the installed version before relying on either.

## Decision points

- **Model or validate?** If the value crosses a trust boundary, validate at runtime; a type-only fix is unsound. If the value is already proven inside the program, improve the model.
- **Annotate or infer?** Annotate exported and public boundaries so errors surface at the definition; let local implementation types infer to avoid stale or overly broad annotations.
- **Cast, guard or redesign?** Redesign when the type admits an invalid state; guard when runtime proof is missing; cast only when the invariant is already guaranteed and the cast is isolated.
- **One child or two?** Two is justified when, for example, a validated payload also needs a stricter union model. Justify each child by evidence.
- **Staged strictness or one change?** Prefer per-directory or per-flag stages with a passing baseline; a big-bang migration hides regressions.
- **Config change or code change?** If the compiler cannot see the runtime truth, change the config or module layout; do not weaken types to compensate for a build mismatch.
- **Single source of truth?** Prefer schema-derived types or generated API types when a runtime schema exists; two hand-maintained shapes drift.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| `as User` on parsed JSON | Treat input as `unknown`, add a schema or guard, derive the type from it, and test a missing and a wrong-typed field |
| `any` contagion through a helper | Replace with `unknown` plus narrowing or a constrained generic; check callers for silently disabled errors |
| `field?: string` used for data that can be `null` | Model each state explicitly; align serialization and database nullability; add a round-trip test |
| Published declarations describe a different shape than the emitted JavaScript | Generate declarations from source, build the package, compile a consumer fixture against `dist`, and compare exports |
| `moduleResolution: "bundler"` used by a package consumed directly in Node | Test with the consumer's real resolution mode; fix `exports`/`types` and module settings; route packaging detail to `nodejs-packaging` |
| A new union member falls through silently | Add a discriminated union and a `never` check in the default branch; add a compile-time test that fails when a member is added |
| Over-engineered conditional types slow the editor | Extract named intermediates, simplify to a union or lookup table, and compare `tsc --extendedDiagnostics` before and after |
| Generated types edited by hand | Revert the hand edit, change the schema or generator, regenerate, and record the generated-file policy |
| Editor passes, CI fails | Compare compiler versions and effective configs; make CI the authority and pin the compiler |

Report blocked work explicitly: state the missing compiler, config, credential, schema or consumer fixture, the exact command attempted, and the smallest decision needed. Never claim a type-check, build or consumer test passed when it was not run.

## Verification and completion criteria

Use the project's commands, not substitutes. Record exact commands and distinguish passed, failed and not run.

```bash
pnpm exec tsc -p tsconfig.json --noEmit     # type-check the project config
pnpm exec tsc -b                            # when the repo uses project references
pnpm exec tsc -p tsconfig.build.json        # when declaration/runtime emit is in scope
npm pack --dry-run                          # inspect the published file set
```

Complete when:

- the compiler version and effective configs are recorded;
- the failure class is named and the selected child (or fallback) is justified;
- the project's own type-check passes with the pinned compiler;
- a runtime, contract or consumer test covers the changed guarantee;
- the diff introduces no new `any`, `@ts-ignore` or unjustified cast;
- remaining unsoundness is documented at the exact boundary, with a next check;
- no unrun check is reported as passed.

## Related first-party skills

Marked `(planned)` skills were planned at authoring time. If a child is present in the installed set, load it directly; if it is absent, use the fallback and record the gap. None is mandatory.

- `typescript-type-system`: compile-time modelling, inference, narrowing, generics and utility types.
- `typescript-contracts`: `unknown` input, schema validation, DTOs and type-safe API boundaries.
- `typescript-configuration`: strictness, module resolution, declaration output and project references.
- `javascript` and `javascript-language`: runtime semantics that types cannot enforce.
- `software-engineering`: implementation, review and staged-migration discipline around the type decision.
- `testing` / `testing-contract` (planned): test strategy when contract or consumer verification needs more than a one-off fixture.
- `security` / `security-secure-design` (planned): when a cast, predicate or type assumption protects authorization or tenant isolation.
- `api-design` / `backend-validation` (planned): when the product contract or server validation policy must be chosen, not just typed.
- `package-managers-javascript` (planned) / `nodejs-packaging`: when resolution depends on workspaces, exports or published package shape.
- `monorepo-builds` (planned): when project references and build orchestration are the real problem.

## External recommendations

None. The TypeScript handbook, `tsconfig` reference and release notes are the authorities, together with the installed compiler and the project's own tests. Community type-challenge repositories are optional practice material, not project evidence; they must not be bundled, copied or treated as guidance for production types.

## Sources

- TypeScript Handbook, including Everyday Types, Narrowing, Generics, Type Manipulation, Utility Types and Modules. Site last updated 2026-12-04; accessed 2026-12-07.
- TypeScript `tsconfig` reference and `tsc` CLI options. Accessed 2026-12-07.
- TypeScript module theory, reference and choosing compiler options. Accessed 2026-12-07.
- TypeScript declaration files: introduction, publishing and consumption. Accessed 2026-12-07.
- TypeScript project references. Accessed 2026-12-07.
- TypeScript 6.0 release notes: default changes, deprecations and the 7.0 transition. Accessed 2026-12-07.
- npm registry `typescript` package metadata: `latest` reported 7.0.2 on 2026-12-07. This is a distribution tag, not evidence of a project's installed version.
- ECMAScript Language Specification, living standard at `tc39.es/ecma262`, and MDN Web Docs for runtime semantics behind a type. Accessed 2026-12-07.
- Repository research note `.build/research/typescript-legacy.md` (v1.2.0): preserved strictness, module, declaration and consumer-fixture principles only; package-specific paths and release commands were not reused. Read 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Triaging modelling versus boundary versus build, planning a JS-to-TS migration, or checking declaration and consumer output |
| [Failure modes](references/failure-modes.md) | A diagnostic, unsound cast, resolution mismatch or declaration drift needs a cause and a recovery path |
| [Sources](references/sources.md) | Verifying which page, version or command supports a claim, or recording discovery evidence |
