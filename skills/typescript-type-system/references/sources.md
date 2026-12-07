# Type-system sources and feature versions

## When to load this reference

Load when checking whether a type-system feature exists in the project's compiler, recording the evidence behind a modelling claim, or deciding whether advice depends on a specific TypeScript release.

## Feature version matrix

Use this only to ask the right discovery question. The installed compiler decides.

| Feature | Introduced | Verify with |
|---|---|---|
| Type predicates and assertion functions | TypeScript 3.7 | `tsc --version`; check the declaration syntax is accepted |
| Template literal types; `noUncheckedIndexedAccess` | TypeScript 4.1 | `tsc --showConfig` for the flag; compile a small template-literal alias |
| `exactOptionalPropertyTypes` | TypeScript 4.4 | `tsc --showConfig` |
| `Awaited<T>` | TypeScript 4.5 | Compile `type X = Awaited<Promise<number>>` |
| Variance annotations (`in`/`out`) | TypeScript 4.7 | Compile a generic interface with the annotation |
| `satisfies` | TypeScript 4.9 | Compile `const x = {} satisfies Record<string, unknown>` |
| `const` type parameters | TypeScript 5.0 | Compile `function f<const T>(x: T): T` |
| `NoInfer<T>` | TypeScript 5.4 | Compile a generic using `NoInfer` |
| `erasableSyntaxOnly` | TypeScript 5.8 | `tsc --showConfig`; compile an `enum` and confirm it is rejected under the flag |

If the project is on an older minor, provide a compatible formulation or an explicit upgrade path. Do not silently use newer syntax and attribute the resulting error to the user's code.

## Primary sources

| Source | URL | What it supports | Date |
|---|---|---|---|
| TypeScript Handbook | https://www.typescriptlang.org/docs/handbook/intro.html | Overall type-system model | Site last updated 2026-12-04; accessed 2026-12-07 |
| Everyday Types | https://www.typescriptlang.org/docs/handbook/2/everyday-types.html | Unions, optional properties, assertions, `unknown` | Accessed 2026-12-07 |
| Narrowing | https://www.typescriptlang.org/docs/handbook/2/narrowing.html | Discriminants, predicates, assertion functions, exhaustiveness | Accessed 2026-12-07 |
| More on Functions | https://www.typescriptlang.org/docs/handbook/2/functions.html | Generic functions, constraints, overloads | Accessed 2026-12-07 |
| Object Types | https://www.typescriptlang.org/docs/handbook/2/objects.html | Optional/readonly properties, index signatures, excess-property checks | Accessed 2026-12-07 |
| Generics | https://www.typescriptlang.org/docs/handbook/2/generics.html | Constraints, defaults, inference | Accessed 2026-12-07 |
| Conditional Types | https://www.typescriptlang.org/docs/handbook/2/conditional-types.html | Distribution, `infer`, recursion limits | Accessed 2026-12-07 |
| Mapped Types | https://www.typescriptlang.org/docs/handbook/2/mapped-types.html | Homomorphic mappings, modifiers, key remapping | Accessed 2026-12-07 |
| Template Literal Types | https://www.typescriptlang.org/docs/handbook/2/template-literal-types.html | String-union derivation and cost | Accessed 2026-12-07 |
| Utility Types | https://www.typescriptlang.org/docs/handbook/utility-types.html | Standard utility definitions and behaviour | Accessed 2026-12-07 |
| TSConfig Reference | https://www.typescriptlang.org/tsconfig/ | `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `target`, `lib` | Accessed 2026-12-07 |
| TypeScript 4.9 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-4-9.html | `satisfies` | Accessed 2026-12-07 |
| TypeScript 5.0 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html | `const` type parameters | Accessed 2026-12-07 |
| TypeScript 5.4 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-4.html | `NoInfer`, preserved narrowing in closures | Accessed 2026-12-07 |
| TypeScript 5.8 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-8.html | `erasableSyntaxOnly`, type-stripping constraints | Accessed 2026-12-07 |
| TypeScript 6.0 release notes | https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html | Default changes and deprecations | Accessed 2026-12-07 |
| npm package metadata | https://registry.npmjs.org/typescript/latest | Distribution tag | `latest` reported 7.0.2 on 2026-12-07 |

## Evidence rules

- Cite the installed compiler version with `pnpm exec tsc --version` whenever a feature version matters.
- A release-note page describes the release it names. It does not prove that a project on a different major behaves the same way.
- The npm `latest` tag is a distribution fact, not a project fact. Record it only with the access date.
- TypeScript 6.0 changed defaults and deprecated legacy options; its notes state that 7.0 does not support the deprecated options. Prefer `tsc --showConfig` over assumptions about a major's defaults.
- `tsc --extendedDiagnostics` output is the evidence for a compiler-cost claim. Do not substitute a blog post's benchmark or an editor impression.
- A type-testing library's API is versioned by that library, not by TypeScript. Read the installed package's types or documentation.

## Not authority

Community type-challenge repositories, social posts and undated tutorials are practice material. They may demonstrate a technique, but they do not establish that the technique is maintainable, correct for the project's runtime, or supported by the installed compiler. Never bundle their content or present a puzzle solution as production guidance.

## Repository evidence

- `.build/research/typescript-legacy.md` — v1.2.0 contract. Read 2026-12-07. Preserved the `unknown`-first boundary rule, cast-only-after-guard discipline and `assertNever` exhaustiveness pattern; build and publishing detail belongs to the configuration capability.
