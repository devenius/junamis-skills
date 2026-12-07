# Type-system failure modes

## When to load this reference

Load when a compile-time diagnostic or an unsound type behaviour needs a cause and a fix: assignability errors, lost narrowing, bad inference, utility-type collapse, unsound predicates, or type-checking that has become slow.

## Triage a diagnostic

1. Read the **last** line of a long assignability error; it names the property or member that failed.
2. Expand the type with the editor or a small alias. Hovering a conditional type often reveals an unexpected distribution or `any`.
3. Reduce to the smallest snippet that still fails. If the diagnostic disappears when a framework type is removed, the issue may be in the dependency's declarations.
4. Confirm the compiler version and effective options. A feature that does not exist in the installed version produces a misleading syntax or property error.
5. Decide whether the compiler is wrong about the **type** or the program is wrong about the **runtime value**. Only the first is a type-system fix.

## Common failures

### "Type 'X' is not assignable to type 'Y'"

**Cause:** a genuine shape mismatch, a widened literal, an optional/required difference, a readonly difference, or a union member that was not handled.

**Recovery:** narrow to the exact property. If the value is a literal, preserve it with `as const` or annotate the destination. If the destination is too wide, tighten it. Do not add `as Y`; that hides the mismatch rather than resolving it.

**Verify:** the original value compiles without a cast, and a negative test still rejects the invalid shape.

### "No overload matches this call"

**Cause:** arguments do not match any overload, inference picked an unexpected type parameter, or the overload set does not describe the real relationship.

**Recovery:** hover each overload and compare parameter types. Prefer a single generic signature or a union of argument tuples if the overloads overlap. If overloads remain, add a type test for each supported call shape and for the rejected shape.

**Verify:** every documented call compiles; at least one invalid call is rejected with a clear error.

### "Expression of type 'string' can't be used to index type 'T'"

**Cause:** the key is wider than `keyof T`, often because a helper lost the generic relationship or the object was widened to `Record<string, unknown>`.

**Recovery:** keep the key generic (`K extends keyof T`) or narrow it with a guard. Do not cast the key to `keyof T`; that asserts a key that may not exist.

**Verify:** both a valid and an invalid key behave as intended; the valid key returns `T[K]`, not `any`.

### "Property does not exist on type 'never'"

**Cause:** a union was exhausted before the access, often after a faulty guard or an impossible branch; or a discriminated union member lost its discriminant through `Omit`, a spread or a mapped type.

**Recovery:** inspect the narrowing path and the union definition. Restore the discriminant or distribute the utility type. If the branch is genuinely unreachable, use `assertNever` to make that explicit.

**Verify:** the member is reachable in a test, and adding a new member fails compilation where expected.

### "Conversion of type 'X' to type 'Y' may be a mistake"

**Cause:** the compiler sees insufficient overlap between the source and target; the proposed cast is probably wrong.

**Recovery:** validate or narrow the source. If the cast is truly required for a branded type or a library boundary, go through `unknown` deliberately and document why the invariant holds. A double cast is a red flag, not a technique.

**Verify:** a runtime test proves the invariant that the cast assumes.

### Narrowing disappears in a callback or after `await`

**Cause:** the binding can change between the check and the use, or the callback is analyzed without the outer flow.

**Recovery:** copy the narrowed value into a `const` before the callback, narrow again inside it, or pass the narrowed value as a parameter. Do not re-assert the wider type.

**Verify:** the callback compiles without a cast, and the value cannot be reassigned between check and use.

### A predicate accepts values it does not prove

**Cause:** `value is T` is a compiler trust boundary. The body may check only one property while claiming a richer type.

**Recovery:** make the runtime test equivalent to the predicate, or narrow the predicate's target type. If the predicate protects authorization, add a server-side check and a negative test with a user who has the wrong role or tenant.

**Verify:** a crafted value that passes the predicate also satisfies every property of `T`; a value that should be rejected fails at runtime.

### `any` appears from nowhere

**Cause:** an untyped dependency, an explicit `any`, a generic default, a JSON parse result, or an index signature that returns `any`.

**Recovery:** trace the value back to its source. Replace the source with `unknown` or a typed interface. If a dependency is untyped, add a local declaration or a validated adapter; do not let `any` cross the boundary.

**Verify:** the type-check reports the previously hidden errors, and the diff removes more `any` than it adds.

### `Omit` or `Partial` produced the wrong shape

**Cause:** `Omit` over a union collapses to common keys; `Partial` is shallow; `Record` requires every finite key.

**Recovery:** use a distributive `Omit`, make nested optionality explicit, or choose `Partial<Record<K, V>>` for sparse maps. Add a type test for each variant of the union, not only the combined type.

**Verify:** each variant retains its discriminant and required fields; missing keys are handled rather than asserted.

### Optional versus `undefined` errors after enabling `exactOptionalPropertyTypes`

**Cause:** the flag distinguishes an absent property from a property present with `undefined`. Code that assigned `undefined` to an optional field now fails.

**Recovery:** decide the domain meaning. If absence is intended, omit the property; if `undefined` is a real value, include it in the type. Update object construction and serialization together.

**Verify:** tests cover absent, `undefined` and present values; the serialized payload matches the intended contract.

### Type checking becomes slow or hits a depth limit

**Cause:** recursive conditional types, huge unions, distributive types over large object unions, template-literal cross-products, or deeply nested generics.

**Recovery:** name intermediate types, cap the input domain, replace recursion with a lookup table, or generate the union. Measure with `tsc --extendedDiagnostics` before and after; if the simplified type no longer rejects the bad input, it is not a fix.

**Verify:** the check passes, the diagnostic count is unchanged or lower, and the measured check time is recorded.

### `@ts-expect-error` is reported as unused

**Cause:** the expected error disappeared, which is exactly what the directive is meant to detect.

**Recovery:** treat it as a signal. Either the code became correct (remove the directive and keep a positive test) or the test no longer exercises the intended path. Never replace it with `@ts-ignore`.

**Verify:** the directive is removed or the test is repaired; no suppression remains unexplained.

## Reporting

State the invariant, the failing snippet, the compiler version and command, the construct chosen, the test that now protects it, and any residual cast or unsoundness. If the fix depends on a version-specific feature, say which version and what the fallback is. Do not claim a type is safe because the compiler is silent; silence can mean `any`.
