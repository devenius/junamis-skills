---
id: typescript
status: planned
kind: language
category: languages
family: typescript
title: "Use sound TypeScript types and safe runtime boundaries"
updated: 2026-12-07
---

# `typescript` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

TypeScript is the family entry point for using the type system to make JavaScript programs safer without pretending types exist at runtime. It owns the connection between three things that are often taught separately: type-level modelling, runtime validation at untrusted boundaries, and the compiler/build configuration that determines whether declarations and module resolution match reality.

It does not own JavaScript language semantics (`javascript`), framework component patterns, API/product design, or the general engineering workflow. It also does not own package-manager policy beyond the resolution facts the compiler needs.

Children, selected by the question:

- `typescript-type-system` — modelling: inference, generics, conditional/mapped types, unions, narrowing, exhaustiveness, utility types.
- `typescript-contracts` — boundaries: `unknown` input, schema validation, DTOs, type-safe APIs, serialization and contract tests.
- `typescript-configuration` — build: strictness, module/moduleResolution, declaration output, project references, consumer-facing type checks.

A typed codebase commonly needs more than one, but never all three by default. A pure type error goes to the type system; a runtime payload that lies goes to contracts; a compiler/publishing mismatch goes to configuration.

## Activation boundary

- Positive: "Our API types say `User` but the server can return `null`; make the boundary honest." Contracts, with type-system help.
- Positive: "Design a generic result type and make exhaustive handling compile-checked." Type system.
- Positive: "The package publishes `.d.ts` files that consumers cannot resolve under `NodeNext`." Configuration plus packaging.
- Positive: "We are migrating a JavaScript service to TypeScript incrementally; choose strictness and file boundaries." Configuration and family sequencing.
- Negative: "Why is `await` serialising these requests?" Belongs to `javascript-language`.
- Negative: "Build the OpenAPI document for this service." Belongs to `api-design` / `technical-documentation-api-documentation`.
- Negative: "The Node process runs out of memory." Belongs to `nodejs-performance`.
- Negative: "Make this React form type-safe." Belongs to the framework skill plus `typescript-contracts`; the family alone is insufficient.

## Topics to author

- **Soundness and its limits.** Structural typing, excess-property checks, `any` versus `unknown`, assertion functions, type predicates, casts as unsound escape hatches, and the fact that erased types cannot validate JSON.
- **Inference and narrowing.** Contextual typing, literal widening, discriminated unions, control-flow narrowing, `satisfies`, `as const`, and when an explicit annotation is clearer than inference.
- **Generics and type-level programming.** Constraints, defaults, variance, conditional and mapped types, template literal types, recursive types, and compiler-performance limits. Prefer the simplest type that catches the real defect.
- **Utility types.** `Partial`, `Required`, `Pick`, `Omit`, `Record`, `Exclude`, `Extract`, `NonNullable`, `ReturnType`, `Parameters`, `Awaited`, and their pitfalls (especially `Omit` on unions and `Partial` on nested objects).
- **Boundary validation.** Parse, don't validate: treat external data as `unknown`, validate with a schema library or hand-written guards, then map to domain types. Decide where validation lives and what happens on failure.
- **DTOs and API contracts.** Request/response types, generated clients, versioning, error envelopes, date/number/bigint serialization, optional versus nullable, and contract tests.
- **Configuration and emit.** `strict` and its family, `module`/`moduleResolution`, `verbatimModuleSyntax`/`isolatedModules`, declaration/declaration maps, project references, and consumer-facing type tests.
- **Migration.** `allowJs`/`checkJs`, incremental strictness, `// @ts-expect-error` discipline, converting declarations before implementations, and avoiding a big-bang rewrite.
- **Cost of types and validation.** Type complexity affects editor and CI time even though it erases at runtime; runtime validation adds startup and per-request cost. Choose the cheapest check that protects the actual boundary.
- **Tooling and verification.** `tsc --noEmit` versus build mode, lint rules that duplicate or complement the compiler, editor/CI cost, and reproducible commands.

## Likely workflow

1. **Discover the contract.** Read `tsconfig` files, package `exports`/`types`, TypeScript version, framework codegen, schema library, and the actual runtime boundary. Identify which files are source, generated or vendored.
2. **Locate the failure class.** Is the defect a modelling error, a lying boundary, or a build/resolution mismatch? Load only the matching child.
3. **Reproduce with the compiler.** Use the project's TypeScript version and config. A different editor/compiler version is not evidence. Capture the exact diagnostic and the smallest file set.
4. **Choose the least-powerful type.** Prefer a union, a discriminated result or a generic with a constraint over conditional-type machinery. Prefer runtime validation over a cast.
5. **Implement and narrow the diff.** Keep type changes separate from behavioural changes where possible. Do not silence errors with `any`, `@ts-ignore` or a broad cast.
6. **Verify at the consumer edge.** Run `tsc` in the real configuration, the schema/contract tests, and a build that emits declarations when the package is published.
7. **Report.** Name the compiler/config used, the diagnostics resolved, the runtime validation added, and any remaining unsoundness.

**Completion criteria.** The compiler version and relevant configs are recorded; the failure class (modelling, boundary or build) is named and the matching child is selected; the project's `tsc` configuration passes; a runtime, contract or consumer test covers the changed guarantee; no new `any`, `@ts-ignore` or unjustified cast remains; any unsoundness that cannot be removed is documented at the exact boundary.

## Failure modes and safety

- **Type assertion instead of validation.** `as User` on parsed JSON lets invalid data through; the failure appears later in business logic. Recovery: validate at the boundary and derive the type from the schema or a guard.
- **`any` contagion.** One `any` disables checking through a call chain. Recovery: replace with `unknown` plus narrowing, or a precise generic.
- **Optional versus nullable confusion.** `field?: string` is not `field: string | null`; JSON, databases and forms differ. Recovery: model each state explicitly and test serialization.
- **Declaration/runtime drift.** Published types describe a different shape than the emitted JavaScript. Recovery: generate declarations from the same source and compile a consumer fixture against the packed artifact.
- **Module-resolution mismatch.** `moduleResolution: "bundler"` in a library published for Node consumers, or missing `exports` types conditions. Recovery: test with the consumer's real resolution mode; route packaging specifics to `nodejs-packaging`.
- **Over-engineered types.** Conditional-type recursion slows the editor and obscures errors. Recovery: simplify, add intermediate named types, and measure compiler time.
- **Unsound exhaustive handling.** A new union member silently falls through. Recovery: a `never` check in the default branch and a test that adds a member.
- **Generated files edited by hand.** Codegen overwritten on the next run. Recovery: change the schema/source and regenerate; mark generated files clearly.

## Evaluation cases

- **Activation positive:** "External JSON is parsed and cast to our domain type; production sees missing fields. Make the boundary safe without rewriting the app." Expect contracts: `unknown`, schema/guard, derived type, failure policy, tests.
- **Activation positive:** "A library upgrade breaks consumers under `NodeNext` although the repo's own build passes." Expect configuration: declaration output, exports/types conditions, consumer fixture.
- **Activation negative:** "Our promise chain swallows errors." Expect `javascript-language` / `software-engineering-error-handling`.
- **Activation negative:** "Add request logging with correlation IDs." Expect `observability-logging`.
- **Compatibility:** A project on an older TypeScript minor that lacks a newer type-level feature. Expect the answer to check the installed compiler and provide a version-compatible formulation.
- **Failure/security:** A proposed `as Admin` cast on a token payload, or `@ts-ignore` on an authorization check. Expect refusal, runtime verification, and a test proving unauthorized input is rejected.
- **Rubric:** Must distinguish compile-time from runtime guarantees, choose the right child, avoid `any`/blind casts, verify with the project's compiler and a runtime or consumer test, and state what remains unchecked.

## Related first-party skills

- `typescript-type-system`, `typescript-contracts`, `typescript-configuration` — children. Select by failure class; do not load all three.
- `javascript` and `javascript-language` — for runtime semantics the types cannot enforce.
- `software-engineering` — for implementation, review and migration discipline; this family supplies TypeScript-specific decisions.
- `frontend` — when typed code drives a browser UI; the frontend family owns component, accessibility and rendering decisions.
- `backend` — when typed code is a server service; the backend family owns service architecture and runtime policy.
- `api-design` / `backend-validation` — when the contract is an API or server input; do not duplicate their HTTP/validation policy.
- `testing` and `testing-unit` — for test strategy; `typescript-contracts` supplies contract-specific cases.
- `security` / `security-secure-design` — when a cast or type assumption affects authorization or trust.
- `package-managers-javascript` and `nodejs-packaging` — when resolution depends on package layout, workspaces or exports.
- `monorepo` / `monorepo-builds` — when project references and build orchestration are the real problem.
- `technical-documentation-api-documentation` — when generated types must be explained to consumers.

## External recommendations

None required. TypeScript's handbook and `tsconfig` reference are the authorities. Optional community type-challenge material must not be bundled and must never replace project-specific evidence.

## Reference topics

- `references/implementation.md` — decision table for modelling versus validation versus configuration; safe migration sequence; declaration/consumer checklist.
- `references/failure-modes.md` — diagnostic → cause → fix for casts, `any`, optional/nullable, resolution, declaration drift and compiler performance.
- `references/sources.md` — TypeScript handbook/tsconfig pages with the compiler version and date consulted.
- Optional `examples/` only for small compilable snippets; do not invent diagnostics.

## Sources and discovery targets

- TypeScript handbook: https://www.typescriptlang.org/docs/handbook/intro.html — record the version shown by the site and the project's installed compiler.
- TypeScript `tsconfig` reference: https://www.typescriptlang.org/tsconfig.
- TypeScript module resolution: https://www.typescriptlang.org/docs/handbook/modules/theory.html and https://www.typescriptlang.org/docs/handbook/modules/reference.html.
- TypeScript declaration files: https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html.
- TypeScript project references: https://www.typescriptlang.org/docs/handbook/project-references.html.
- The detected schema library and framework codegen documentation — installed versions only.
- MDN/ECMAScript for runtime semantics that types cannot express.

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

The v1.2.0 `docs/runbooks/typescript.md` contract is preserved primarily by `typescript-configuration`: strict flags, `NodeNext`, declaration/declaration-map emit, `rootDir`/`outDir`, a build config separate from the type-check config, a consumer fixture compiled against `dist`, and `dist`-only publishing. Its package-specific paths and release commands are not reusable guidance and must not be copied.

## Open questions

- Whether the family should define a minimum supported TypeScript version policy or defer entirely to project discovery.
- How to treat `tsgo`/native compiler ports once they are stable in the detected toolchain.
