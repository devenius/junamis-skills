---
name: typescript-type-system
description: "Use for compile-time TypeScript modelling: designing generics and inference, narrowing unions, making illegal states unrepresentable, writing conditional/mapped/template-literal types, applying utility types safely, proving exhaustiveness, and adding compile-time type tests. Activate when the compiler accepts a value it should reject, rejects one it should accept, a new union member is silently ignored, or a type definition has become unreadable or slow. Does not cover runtime schema validation, compiler configuration, emit or publishing."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: typescript
  category: languages
  kind: capability
---

# TypeScript type system

## Purpose and activation

Own compile-time modelling in TypeScript: how values are inferred, how unions are narrowed, how generics express relationships, how conditional, mapped and template-literal types transform shapes, and how to make invalid states hard to represent without turning the codebase into a type-level puzzle.

The outcome is an invariant stated in one sentence and enforced by the simplest type construct that prevents the real defect, plus a compile-time or runtime check that fails when the invariant regresses. Types are erased; this capability never claims that a type alone validates data.

Activate when:

- a discriminated union loses its discriminant inside a callback, generic or `await`;
- a helper needs overloads and casts because inference was designed late, or a config table should reject a renamed key at compile time;
- a new union member compiles but is silently ignored, or a conditional type is correct but unreadable or slow;
- a type predicate, assertion function or branded ID is being trusted at a security boundary.

Deactivate when the value must be proven at runtime, when the compiler flags or module mode are the real cause, or when the question is a type-challenge puzzle with no production invariant.

## When not to use

- Parsing or validating untrusted input: use `typescript-contracts`.
- `tsconfig`, module resolution, declaration emit or project references: use `typescript-configuration`.
- Runtime semantics such as closures, `this`, promise ordering or coercion: use `javascript` / `javascript-language`.
- Framework component props, hooks or route typing that the framework owns: use the framework skill and apply this capability only to the modelling seam.
- Public API product design, status codes or versioning: use `api-design`; this capability types the contract but does not choose it.
- General refactoring or review method: use `software-engineering` / `software-engineering-code-review`.
- A pure exercise such as reversing a tuple: not a project task. Optimize for maintainable application types, not puzzle difficulty.

## Project discovery

Establish these before changing a type. Record unknowns.

| Area | Evidence to collect |
|---|---|
| Compiler | `pnpm exec tsc --version`; confirm the resolved package with `node -p "require('typescript/package.json').version"`. Note editor and CI versions. |
| Effective config | `tsc --showConfig`; especially `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `target`, `lib`, `module`/`moduleResolution`. |
| Type tests | Whether the repo uses `tsd`, `expect-type`, Vitest `expectTypeOf`, a compile-only fixture or none; the exact command that runs it. |
| Lint rules | Rules such as `no-explicit-any`, `no-unnecessary-condition`, `consistent-type-assertions`, `no-unsafe-*`; they may already enforce part of the invariant. |
| Local idioms | Existing result unions, branded IDs, assertion helpers, naming and file layout. Follow them unless they are unsound; say why when overriding. |
| Baseline | The project's type-check result and, if type cost is suspected, `tsc --extendedDiagnostics` before the change. |
| Consumers | Whether the type is exported to another package or workspace, and which compiler version and module mode that consumer uses. |
| Acceptance | The exact value that should be rejected, or the union member whose addition should fail compilation. |

Version-dependent: `satisfies` requires TypeScript 4.9, `const` type parameters 5.0, `NoInfer` 5.4, `erasableSyntaxOnly` 5.8, and the 6.0 defaults differ from 5.x. Confirm each feature against the installed compiler instead of assuming current documentation matches the project.

## Workflow

1. **State the invariant.** One sentence: "every order has exactly one of `paid`, `refunded` or `pending`", or "adding an event name must fail until its handler exists".
2. **Reproduce the gap.** Capture the smallest snippet, the exact diagnostic (or the silent runtime path), and the command. Distinguish "the compiler cannot prove it" from "the runtime can violate it".
3. **Classify the modelling problem.** Inference, narrowing, generic relationship, transformed shape, exhaustiveness, or a runtime truth mistaken for a type truth.
4. **Choose the least-powerful representation.** Prefer a discriminated union, then a constrained generic, then a mapped type, then a conditional type. Prefer a runtime guard over any type that claims unproven data.
5. **Design inference first.** Put type parameters in input positions, constrain them, and shape arguments so callers rarely need explicit type arguments. Add overloads only when one signature cannot express the relationship.
6. **Implement and simplify.** Extract named intermediate types when a definition stops being readable. Remove each cast or `any`; a remaining cast needs a stated reason and a narrow scope.
7. **Add the guardrail.** Add a compile-only assertion, a `@ts-expect-error` with a reason, or a runtime test that proves the rejection. The check must fail when the invariant is broken.
8. **Verify and report.** Run the pinned compiler and the type test. Report the invariant, the construct chosen, the diagnostics removed and any residual unsoundness.

## Representation decisions

| Need | Prefer | Avoid |
|---|---|---|
| A closed set of variants carrying different data | Discriminated union with a literal `kind`/`type`/`status` | Optional fields for every variant, boolean flag combinations |
| Output type depends on an input type | Generic with a constraint and good inference sites | Separate overloads that duplicate the implementation |
| A key or shape derived from an existing type | `keyof`, indexed access, mapped type, `typeof` | Re-declaring the shape by hand |
| A function with genuinely different call shapes | Overloads, or a union of argument tuples | `any` parameters plus casts in the body |
| Data that is only true at runtime | Guard, parser or assertion after a check (handoff to contracts) | `as T`, a bare type predicate, or a branded cast |

## Inference and narrowing

- **Annotate public boundaries; let locals infer.** Exported return types and public parameters are contracts. Inside a function, inference usually gives a more precise type and avoids stale duplication.
- **`as const` preserves literals; `satisfies` checks without widening.** Use both for route tables, config keys and constant tuples. `satisfies` is not a cast and does not narrow a value at runtime.

```ts
const routes = {
  home: "/",
  user: "/users/:id",
} as const satisfies Record<string, `/${string}`>;

type RouteName = keyof typeof routes; // "home" | "user"
```

- **Discriminated unions narrow through the discriminant.** Use literal properties, not booleans with correlated fields.
- **`typeof`, `in` and `instanceof` narrow only what they test.** Truthiness removes nullish and falsey union members but does not prove a non-empty string or a non-zero number. With `noUncheckedIndexedAccess`, `array[i]` is `T | undefined`; handle the missing case rather than asserting it away.
- **Type predicates are trusted, not verified.** `value is T` lets the compiler assume `T` after the call; the function body must actually prove it. An assertion function has the same obligation and needs an explicit call-target type.
- **Narrowing is flow-sensitive.** A value read after a mutation, a callback boundary or an `await` may be wider than expected. Copy the narrowed value into a `const`, narrow again inside the callback, or restructure the API so the proof cannot be invalidated.

## Generics

- Constrain what the implementation needs: `<T extends { id: string }>`, not `<T>` plus casts.
- Use a default only when it is safe: `T = unknown` is safe; `T = any` infects every caller that omits the argument. Put inference sites in parameters, because a type parameter used only in the return type cannot be inferred.
- Choose a generic when the output relationship depends on the input; choose a union when the set is fixed.
- Respect variance: a producer position is naturally covariant, a consumer position contravariant. If a declaration needs explicit `in`/`out` annotations, verify the compiler version and the real usage first.
- Prefer one clear generic signature over overloads. When overloads are necessary, remember that the implementation signature is not callable and `ReturnType` observes the last overload.

## Conditional, mapped and template-literal types

- A conditional type distributes over a naked type parameter. Wrap both sides in a tuple when a single evaluation is intended: `[T] extends [U] ? X : Y`.
- `infer` introduces a type variable inside the true branch; keep the extracted relationship small and name it.
- Mapped types preserve modifiers for homomorphic mappings (`[K in keyof T]`). Key remapping with `as` is appropriate for derived APIs such as getters, not for hiding a domain rule.
- Template-literal types are useful for a bounded grammar. Cap the input union; large cross-products slow checking and produce unreadable errors.
- Recursion has practical limits. Prefer a lookup table, a generated union or a runtime check when the type would recurse over unbounded input, and name intermediates so errors point at a readable alias.

```ts
type DistributiveOmit<T, K extends PropertyKey> =
  T extends unknown ? Omit<T, K> : never;
```

## Utility types and their edges

| Utility | Useful for | Sharp edge |
|---|---|---|
| `Partial<T>` / `Required<T>` | Patch and complete shapes | Shallow only; nested objects are unchanged |
| `Pick<T, K>` / `Omit<T, K>` | Selecting or removing keys | `Omit` over a union collapses the union to common keys; distribute explicitly |
| `Record<K, V>` | Finite key maps | Requires every key in a finite union; use `Partial<Record<...>>` for sparse maps |
| `Exclude<T, U>` / `Extract<T, U>` | Filtering union members | Distribution is the point; verify the member relationship rather than assuming |
| `ReturnType<F>` / `Parameters<F>` | Deriving from a function | Overloads expose only the last signature; implementation signatures are not visible |
| `Awaited<T>` | Unwrapping nested promises | It models the runtime `await`; it does not make a non-promise safe |
| `NonNullable<T>` | Removing null and undefined | It removes them from the type; it does not prove the runtime value exists |

`NonNullable<T>` is often a warning sign: if the value can be null, decide what the code does when it is, rather than deleting the case from the type.

## Correctness, security and maintainability

- **Correctness:** a type test proves only that the compiler accepts a shape. When the change affects behaviour, add a runtime test for the accepted and rejected cases.
- **Security:** predicates, assertion functions and branded IDs are compiler trust boundaries, not authorization or validation. A predicate that gates a privileged path needs a server-side check and a negative test.
- **Performance and operations:** type complexity costs editor and CI time, so measure with `tsc --extendedDiagnostics` before claiming an improvement and cap recursive or template-literal types; pin the compiler used by CI and the editor, because a check under another version or module mode is not evidence.
- **Maintainability:** prefer named aliases, the project's existing idiom and the simplest construct that prevents the defect. A clever type that no teammate can debug is a liability.

## Exhaustiveness

Annotate the result and close the switch with a `never` check so a new member is a compile error:

```ts
type Action = { type: "add"; amount: number } | { type: "reset" };

function assertNever(value: never): never {
  throw new Error(`Unhandled variant: ${JSON.stringify(value)}`);
}

function reduce(total: number, action: Action): number {
  switch (action.type) {
    case "add": return total + action.amount;
    case "reset": return 0;
    default: return assertNever(action);
  }
}
```

Add a type-only fixture that appends a member and confirm the compiler rejects it.

## Compile-time tests

- Use the type-testing tool the project already has. Do not add a second framework for one assertion, and make sure the compile-only fixture is included by a `tsconfig` that CI runs.
- `@ts-expect-error` is acceptable when the expected error is the point, and it must carry a reason. If the error disappears, the directive itself becomes an error, which is the desired ratchet. Never use `@ts-ignore`.
- Pair type tests with a runtime test when behaviour changes. A type test cannot prove a parser rejects a payload or an authorization check denies a user.
- Branded IDs prevent accidental mixing, but the brand is erased. Create branded values in one validated constructor; a cast from a raw string at an authorization boundary is unsound.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| `value as T` instead of a proof | Narrow, validate, or make the caller supply proof; isolate any unavoidable cast at one documented boundary |
| Narrowing lost in a callback, after `await`, or after mutation | Copy into a `const`, narrow inside the callback, or change the API so the narrowed value is passed explicitly |
| `any` enters through a generic default | Default to `unknown` or require the parameter; fix call sites rather than only the declaration |
| Conditional type distributes unexpectedly | Wrap in `[T] extends [U]` or make distribution explicit and test both union and non-union inputs |
| `Omit` over a union erases the discriminant | Use a distributive helper or define the resulting union explicitly |
| Optional versus `undefined` changes assignability | Decide the domain meaning, align `exactOptionalPropertyTypes`, and test serialization |
| A type predicate claims more than it checks | Make the runtime test match the predicate exactly; add a negative test that must be rejected |
| Deep conditional or recursive type slows checking, or errors are unreadable | Name intermediates, cap the input, use a lookup table or codegen; simplify the construct and compare diagnostics before and after |

## Verification and completion criteria

Use the project's commands; record exact output.

```bash
pnpm exec tsc -p tsconfig.json --noEmit      # pinned compiler, effective config
pnpm exec tsc -p tsconfig.json --extendedDiagnostics  # only when type cost is in scope
pnpm exec <type-test-command>                # tsd/expect-type/vitest, whichever the repo uses
```

Complete when:

- the invariant is stated in one sentence, and the chosen construct is the simplest that prevents the defect;
- a compile-time assertion, type test or runtime test fails when the invariant is broken;
- the project's type-check passes with the pinned compiler, with no new `any`, blind cast or unexplained `@ts-expect-error`;
- each remaining cast has a stated reason and narrow scope; residual unsoundness is documented at the exact boundary, and compiler cost was measured if type complexity was in scope.

## Related first-party skills

Marked `(planned)` skills were planned at authoring time. This capability is usable on its own; it does not require the whole TypeScript family. If a related skill is absent, use the fallback and record the gap.

- `typescript`: parent family, when the problem spans modelling, boundaries and build.
- `typescript-contracts`: when the type must be proven at runtime from untrusted input.
- `typescript-configuration`: when compiler flags or module resolution change the meaning of a type.
- `javascript` / `javascript-language`: when runtime closure, `this`, promise or coercion semantics are the cause; `software-engineering` for refactoring and review discipline around a type change.
- `testing-unit` / `testing-property` (planned): runtime tests for the modelled behaviour, especially around unions and boundaries.
- `security-secure-design` (planned): when a predicate or branded type protects authorization or tenant isolation.
- `api-design` (planned): when the modelled type is a public API contract and the contract itself is undecided.

## External recommendations

None. The TypeScript handbook is the primary source, and the project's compiler and type tests are the evidence. Community type-challenge repositories are optional practice material, not guidance; they must not be bundled or treated as proof that a production type is correct.

## Sources

- TypeScript Handbook: Everyday Types, Narrowing, More on Functions, Object Types, Generics, Keyof, Indexed Access, Conditional Types, Mapped Types, Template Literal Types and Utility Types. Site last updated 2026-12-04; accessed 2026-12-07.
- TypeScript 4.9, 5.0 and 5.4 release notes: `satisfies`, `const` type parameters, `NoInfer` and preserved narrowing in closures. Accessed 2026-12-07.
- TypeScript 5.8 and 6.0 release notes: `erasableSyntaxOnly`, type-stripping constraints, changed defaults and deprecations that affect type choices. Accessed 2026-12-07.
- TypeScript `tsconfig` reference for `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `target` and `lib`; npm registry metadata reported `latest` 7.0.2 on 2026-12-07, which is not evidence of a project's installed version. Accessed 2026-12-07.
- ECMAScript Language Specification and MDN Web Docs for the runtime behaviour behind a type. Accessed 2026-12-07.
- Repository research note `.build/research/typescript-legacy.md` (v1.2.0): preserved the `unknown`-first rule, cast-after-guard discipline and `assertNever` exhaustiveness pattern. Read 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Implementation patterns](references/implementation.md) | Designing inference, generics, narrowing, mapped types, utility types, exhaustiveness or type tests |
| [Failure modes](references/failure-modes.md) | A type error, unsafe predicate, lost narrowing or compiler slowdown needs diagnosis and recovery |
| [Sources](references/sources.md) | Checking feature versions, handbook pages and the evidence behind a claim |
