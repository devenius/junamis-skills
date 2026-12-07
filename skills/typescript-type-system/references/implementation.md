# Type-system implementation patterns

## When to load this reference

Load this when the task is compile-time modelling: designing inference, narrowing a union, writing a constrained generic, transforming a shape with mapped or conditional types, applying a utility type, proving exhaustiveness, or adding a compile-time test.

## 1. Start from the invariant

Write one sentence before touching the type. Good invariants name the states and the forbidden combination:

- "A request is either unauthenticated, authenticated as a member, or authenticated as an admin; role and user ID are present together or absent together."
- "Every route name in the config is either handled by the router or rejected at compile time."
- "Parsing returns either a validated order or a typed error; it never returns a half-filled order."

If the sentence cannot be written, the task is not yet a type-system task. It may be a product decision, a runtime validation gap or an API design question.

## 2. Inference decisions

| Situation | Prefer | Reason |
|---|---|---|
| Exported function or public class method | Explicit parameter and return types | The contract is visible at the definition; errors point at the implementation |
| Local helper or callback | Let TypeScript infer | Avoids stale annotations and preserves literal precision |
| Constant table used as a source of keys | `as const satisfies Shape` | Preserves literal keys while checking the shape |
| Function whose output depends on an input | Generic with `K extends keyof T` or `T extends ...` | Keeps the relationship instead of widening to a union |
| Caller must not influence a type parameter | `NoInfer<T>` on the non-inference position | Prevents a fallback argument from selecting `T` |
| Literal tuple from arguments | `const` type parameter | Keeps `readonly ["a", "b"]` instead of `string[]` |

`as const` and `satisfies` solve different problems. `as const` narrows literals; `satisfies` checks assignability without changing the inferred type. Use them together when a table must keep literal keys and also match a contract.

```ts
const limits = {
  free: 3,
  pro: 50,
} as const satisfies Record<string, number>;

type Plan = keyof typeof limits; // "free" | "pro"
```

## 3. Narrowing patterns

### Discriminated union

Use a literal discriminant and keep variant data inside the variant. Avoid boolean flags that allow impossible combinations.

```ts
type LoadState<T> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; value: T }
  | { status: "error"; message: string };

function label<T>(state: LoadState<T>): string {
  switch (state.status) {
    case "idle": return "Not loaded";
    case "loading": return "Loading";
    case "ready": return String(state.value);
    case "error": return state.message;
  }
}
```

### Guards and predicates

A predicate is a promise to the compiler. The runtime test must prove the whole narrowed type, not a convenient subset.

```ts
type User = { role: "member" | "admin"; active: boolean };
type Admin = User & { role: "admin" };

function isAdmin(user: User): user is Admin {
  return user.role === "admin" && user.active;
}
```

The predicate is sound for the `Admin` type as written, but it is not an authorization decision. The server must still enforce permission; a client-side predicate only narrows a value that the server has already trusted.

### Lost narrowing

Narrowing is tied to a flow. It can be invalidated by a callback that runs later, by reassignment, or by a mutable object read after an `await`. The reliable fixes are structural:

```ts
function render(user: User | null): string {
  if (!user) return "anonymous";
  const name = user.role; // copy the narrowed value
  return [1, 2, 3].map(() => name).join(",");
}
```

If the callback needs the whole object, narrow inside the callback or pass the narrowed value as a parameter. Do not re-assert with `as User` at the callback boundary.

### Assertion functions

An assertion function narrows the caller's value, but the compiler trusts its signature. Use one only when the check is centralized and tested; prefer a parser that returns a value when the check is complex. Assertion functions also require explicit type annotations on the call target, which makes them awkward in inferred object literals.

## 4. Generics

A generic is justified when the output type is a function of the input type. If the set of variants is fixed, a union is simpler.

```ts
function get<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key];
}
```

A cast inside a generic helper is acceptable only when the body actually establishes the promised relationship for every input; if it cannot, redesign the signature.

### Constraints and defaults

- Constrain the smallest capability the body needs. `T extends { id: string }` is better than an unconstrained `T` plus a cast.
- Default to `unknown`, not `any`. A default is only safe when every operation on it is guarded.
- Do not put a type parameter only in the return position; the caller cannot infer it and will supply `any` or an explicit argument.

### `const` type parameters and `NoInfer`

`const` type parameters (TypeScript 5.0) preserve literal and readonly structure:

```ts
function tuple<const T extends readonly unknown[]>(...values: T): T {
  return values;
}
const pair = tuple("a", "b"); // readonly ["a", "b"]
```

`NoInfer<T>` (TypeScript 5.4) marks a position that must not contribute inference candidates:

```ts
function withDefault<T>(value: T | undefined, fallback: NoInfer<T>): T {
  return value ?? fallback;
}
```

Verify both against the installed compiler before using them in a project that may support older versions.

### Overloads and variance

Prefer a union of argument tuples or a conditional signature over a pile of overloads. When overloads are unavoidable:

- the implementation signature is not callable;
- `Parameters` and `ReturnType` see the last overload, not the implementation;
- each overload must be tested, because callers can select an unexpected one.

Variance annotations (`in`/`out`, TypeScript 4.7) document intent for generic declarations. They do not replace a test; structural assignability still governs ordinary object types.

## 5. Transforming shapes

### Mapped and key-remapped types

Homomorphic mapped types preserve optional and readonly modifiers. Key remapping is useful for derived APIs:

```ts
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K];
};
```

Do not use key remapping to encode a business rule that runtime code also has to enforce; the mapping erases.

### Conditional types and distribution

A conditional type distributes over a naked type parameter:

```ts
type Boxed<T> = T extends unknown ? { value: T } : never;
type A = Boxed<string | number>; // { value: string } | { value: number }

type BoxedTogether<T> = [T] extends [unknown] ? { value: T } : never;
type B = BoxedTogether<string | number>; // { value: string | number }
```

Use `infer` to extract a relationship, then name the result:

```ts
type ElementType<T> = T extends readonly (infer U)[] ? U : never;
```

If the type recurses, cap the input. A recursive conditional over an open string or an unbounded tuple can exceed the compiler's depth limits and produce an error that does not resemble the real problem.

### Template-literal types

Template literals are appropriate for a finite grammar:

```ts
type Entity = "user" | "order";
type EventName = `on${Capitalize<Entity>}`; // "onUser" | "onOrder"
```

They are a poor fit for parsing arbitrary strings. A large cross-product of prefixes and suffixes multiplies the union and slows checking; prefer a lookup table or generate the union from the runtime source.

## 6. Utility-type pitfalls

### `Omit` over a union

`Omit<A | B, "kind">` does not distribute; it keeps only the keys common to both variants and can erase the discriminant. Use a distributive helper or write the result explicitly:

```ts
type DistributiveOmit<T, K extends PropertyKey> =
  T extends unknown ? Omit<T, K> : never;

type WithoutKind = DistributiveOmit<
  { kind: "a"; a: string } | { kind: "b"; b: number },
  "kind"
>;
```

### Other edges

- `Partial<T>` is shallow; nested objects keep their required fields.
- `Record<K, V>` requires every key in a finite union; use `Partial<Record<K, V>>` for a sparse map and handle missing keys.
- `Exclude<T, U>` and `Extract<T, U>` distribute over unions; check the member relationship with a type test rather than assuming.
- `ReturnType<F>` on an overloaded function returns the last overload's result.
- `Awaited<T>` models `await`; it does not prove that a promise resolves.
- `NonNullable<T>` removes null and undefined from the type without changing the value. Treat its use as a prompt to handle the missing case.

## 7. Exhaustiveness

Close the handler with `assertNever` so a new member becomes a compile error:

```ts
function assertNever(value: never): never {
  throw new Error(`Unhandled variant: ${JSON.stringify(value)}`);
}
```

A type-only test can prove the guard works:

```ts
type Action = { type: "add" } | { type: "reset" };
declare const unresolvedAction: Action | { type: "archive" };
// @ts-expect-error - "archive" is unhandled, so the value is not never
assertNever(unresolvedAction);
```

When the handler returns `void` or is a callback, the `never` default is the clearest protection. Annotate non-void returns as well so a missing branch is visible.

## 8. Type tests

Use the tool the project already has. The pattern matters more than the library:

| Tool | Shape |
|---|---|
| `tsd` | `expectType<T>(value)` and `expectError(...)` in a `.test-d.ts` file |
| `expect-type` | `expectTypeOf(value).toEqualTypeOf<T>()` in a type-only test |
| Vitest | `expectTypeOf` in a test file run by the type-checker |
| No tool | A compile-only fixture included by `tsconfig` with `@ts-expect-error` assertions |

Rules:

- The fixture must be inside a `tsconfig` that CI runs. A `.ts` file excluded from the program is documentation, not a test.
- `@ts-expect-error` must state the expected failure. If the failure disappears, the directive errors, which is the ratchet.
- Test both the accepted and rejected shapes. A test that only proves assignment succeeds does not prove the invalid state is forbidden.
- Pair a type test with a runtime test whenever the type change is supposed to affect behaviour.

## 9. Compiler cost

Type-level work is erased but not free. If a change makes the editor or CI slower:

1. Record `tsc --extendedDiagnostics` before and after: check time, type count, instantiations and memory.
2. Look for deep recursion, large unions, distributive conditionals over object unions and template literals over unbounded strings.
3. Replace recursion with a lookup table, cap the input, or move derivation to code generation.
4. Keep the same correctness test; a faster type that stops rejecting the bad input is not an improvement.

Do not quote a percentage or a millisecond threshold from another project. Report only the measurements taken on this codebase.

## 10. Handoff

Hand off to `typescript-contracts` when the type needs runtime proof. Hand off to `typescript-configuration` when the compiler flag or module mode changes the meaning of the type. Hand off to `javascript-language` when the runtime semantics, not the type, are wrong. Include the invariant, the smallest failing example, the compiler version, the intended rejection test and any residual cast.

## Sources

- TypeScript Handbook: Everyday Types, Narrowing, Generics, Creating Types from Types, Utility Types. Site last updated 2026-12-04; accessed 2026-12-07.
- TypeScript 4.9, 5.0 and 5.4 release notes for `satisfies`, `const` type parameters and `NoInfer`. Accessed 2026-12-07.
- TypeScript `tsconfig` reference for `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` and `strict`. Accessed 2026-12-07.
