---
id: typescript-type-system
status: planned
kind: capability
category: languages
family: typescript
title: "Use sound TypeScript types and safe runtime boundaries: generics, unions, narrowing, inference and utility types"
updated: 2026-12-07
---

# `typescript-type-system` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own compile-time modelling in TypeScript: how values are inferred, how unions are narrowed, how generics and conditional/mapped types express relationships, how utility types transform shapes, and how to make illegal states unrepresentable without turning the codebase into a type-level puzzle.

The capability is about the type language and the compiler's analysis. It does not own runtime validation of untrusted data (`typescript-contracts`), `tsconfig`/emit/publishing (`typescript-configuration`), or API/product design. It may recommend a simpler runtime check, but it does not design the schema layer.

## Activation boundary

- Positive: "This function accepts a union but loses the discriminant inside the callback; make narrowing survive." Control-flow analysis.
- Positive: "Derive a type from a config object so adding a key is a compile error." `as const`, `keyof`, mapped/indexed access, `satisfies`.
- Positive: "Our generic helper has three overloads and still needs casts." Generic constraints and inference design.
- Positive: "A new union member compiles but is silently ignored at runtime." Exhaustiveness with `never`.
- Positive: "Replace this 80-line conditional type with something maintainable." Type-level simplification.
- Negative: "Validate this request body at runtime." Belongs to `typescript-contracts`.
- Negative: "Why does `tsc` emit declarations to the wrong folder?" Belongs to `typescript-configuration`.
- Negative: "The app crashes on `undefined` from the API." Belongs to `typescript-contracts` plus `javascript-language`.
- Negative: "Write a type challenge that reverses a tuple." Not a project task; this capability optimises for maintainable application types, not puzzles.

## Topics to author

- **Inference.** Contextual typing, return-type inference, literal widening, `const` assertions, generic inference from arguments, and the cost of annotating too early or too late.
- **Unions and narrowing.** Discriminated unions, `in`/`typeof`/`instanceof` guards, user-defined type predicates, assertion functions, `satisfies`, control-flow through callbacks and closures, and why narrowing is lost after an `await` or a mutation.
- **Generics.** Constraints (`extends`), defaults, inference sites, variance (covariant/contravariant positions), generic factories, and the choice between a generic and a union.
- **Conditional and mapped types.** `extends ? :`, `infer`, distributive behaviour over naked type parameters, key remapping (`as`), homomorphic mapped types, and recursion limits.
- **Template literal types.** Deriving string unions from routes/events, `Uppercase`/`Capitalize`, and the compiler-cost cliff on large unions.
- **Utility types.** Standard library utilities and their sharp edges: `Omit` over unions, `Partial` being shallow, `Record` requiring all keys, `Exclude` distribution, `ReturnType` on overloads, `Awaited` for nested promises.
- **Making states explicit.** Discriminated result types (`{ ok: true } | { ok: false }`), branded/nominal IDs, readonly shapes, and avoiding boolean-flag combinations that admit invalid states.
- **Type-level testing.** Compile-only assertions (`expect-type`, `tsd` or the project's equivalent), `@ts-expect-error` with a reason, and tests that fail when a type regresses.
- **Compiler performance.** Named intermediate types, avoiding deep recursion and huge unions, measuring `tsc --extendedDiagnostics`, and knowing when to stop.

## Likely workflow

1. **Discover the compiler and conventions.** Record the TypeScript version, `strict` flags, lint rules, and whether the project uses a type-testing tool. Read nearby types before inventing a new idiom.
2. **Reproduce the diagnostic or the unsound behaviour.** Capture the smallest snippet and the exact error. Distinguish "the compiler cannot prove it" from "the runtime can violate it".
3. **Choose the representation.** Ask whether a union, a generic, a mapped type or a runtime check expresses the invariant most directly. Prefer the least powerful construct that prevents the real bug.
4. **Design inference first.** Shape parameters so callers get useful inference without explicit type arguments. Add overloads only when a single signature cannot express the relationship.
5. **Implement and simplify.** Extract named intermediate types when a definition becomes unreadable. Remove casts one by one; each remaining cast needs a stated reason.
6. **Verify.** Run the project's `tsc --noEmit`, lint and type tests. Add a compile-time assertion for the intended constraint and a runtime test where behaviour changed.
7. **Report.** Explain the invariant, the construct chosen, the diagnostics removed, and any residual unsoundness (for example, a cast at a validated boundary).

**Completion criteria.** The invariant is stated in one sentence; a compile-time assertion or test enforces it; the project's `tsc --noEmit` passes with the pinned compiler; no new `any`, blind cast or unexplained `@ts-expect-error` is introduced; the chosen type is the simplest that prevents the defect and does not materially worsen compiler diagnostics.

## Failure modes and safety

- **Cast instead of proof.** `value as T` silences the compiler but not the runtime. Recovery: narrow, validate, or make the caller prove the type; if a cast is unavoidable, isolate it at one documented boundary.
- **Narrowing lost across a boundary.** A callback or `await` observes a wider type than expected. Recovery: copy the narrowed value into a `const`, narrow inside the callback, or restructure the API.
- **`any` through a generic default.** `function f<T = any>` infects callers. Recovery: default to `unknown` or require the parameter.
- **Distributive surprise.** A conditional type distributes over a union when the author expected a single evaluation. Recovery: wrap in a tuple (`[T] extends [U]`) or make distribution explicit.
- **`Omit` over a union collapses the discriminant.** Recovery: distribute the utility or define the union explicitly.
- **Optional versus `undefined`.** `exactOptionalPropertyTypes` changes assignability; code that relied on implicit `undefined` breaks. Recovery: model the distinction deliberately and align with the config.
- **Unreadable type errors.** A deep conditional type produces an error the author cannot act on. Recovery: add named aliases, split the type, or replace it with a runtime check plus a simple type.
- **Compiler slowdown.** Recursive template-literal types explode on large inputs. Recovery: cap the input union, use a lookup table, or move derivation to codegen.

## Evaluation cases

- **Activation positive:** "This reducer handles five action types but a new one compiles with no error; make the handler exhaustive." Expect a discriminated union and a `never` check, plus a compile-time test.
- **Activation positive:** "Our `get` helper returns `T | undefined` but callers need the key-dependent type; design a signature without overload explosions." Expect constrained keyed access and inference tests.
- **Activation negative:** "Parse this CSV at runtime and reject bad rows." Expect `typescript-contracts` (or a validation capability), not type-level modelling alone.
- **Activation negative:** "Consumers cannot find our declarations." Expect `typescript-configuration`.
- **Compatibility:** A project on an older TypeScript minor without a newer utility or syntax. Expect a compatible formulation and an explicit version check.
- **Failure/security:** A type predicate `is Admin` that only checks `role !== undefined`, or a branded ID cast from a raw string at an authorization boundary. Expect the unsoundness to be named, a runtime check added, and a test proving rejection.
- **Rubric:** Must state the invariant, choose a maintainable construct, avoid `any` and unjustified casts, add a compile-time or runtime check, and show the exact compiler command used.

## Related first-party skills

- `typescript` — parent. Load when the problem spans modelling, boundaries or configuration.
- `typescript-contracts` — sibling. Load when the type must be proven at runtime from untrusted input.
- `typescript-configuration` — sibling. Load when compiler flags or module resolution change the meaning of a type.
- `javascript-language` — for runtime semantics (closure, `this`, promise) that types cannot change.
- `software-engineering` — for review and refactoring discipline.
- `testing-unit` / `testing-property` — for runtime tests around the modelled behaviour.
- `security-secure-design` — when a type assumption protects an authorization or tenant boundary.
- `api-design` — when the type models a public API contract; this capability does not choose the contract.

## External recommendations

None. The TypeScript handbook is the primary source. Community type-challenge repositories are optional practice material, not guidance, and must not be bundled or treated as project evidence.

## Reference topics

- `references/implementation.md` — inference/generic/union decision tables, utility-type pitfalls, exhaustiveness and type-test patterns.
- `references/failure-modes.md` — diagnostic → modelling cause → safer representation, including compiler-performance symptoms.
- `references/sources.md` — handbook pages, compiler version and date.
- Optional `examples/` of small compile-checked snippets, with no invented error text.

## Sources and discovery targets

- TypeScript handbook — everyday types, narrowing, generics, conditional types, mapped types, template literal types: https://www.typescriptlang.org/docs/handbook/2/types-from-types.html.
- TypeScript utility types: https://www.typescriptlang.org/docs/handbook/utility-types.html.
- TypeScript `satisfies`: https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html (check the compiler version actually installed).
- TypeScript compiler options affecting strictness: https://www.typescriptlang.org/tsconfig.
- The detected type-testing tool documentation — installed version only.
- ECMAScript/MDN for the runtime behaviour behind a type.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

The v1.2.0 TypeScript contract's `unknown`-first boundary rule (no `any`, casts only after a guard, `assertNever` for exhaustive switches) is preserved here and in `typescript-contracts`. Its build/emit/publishing rules belong to `typescript-configuration` and must not be duplicated.

## Open questions

- Whether to document a small approved set of type-level patterns or remain strictly project-led.
- How to evaluate compiler-performance advice without benchmark numbers.
