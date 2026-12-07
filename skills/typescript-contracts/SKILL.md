---
name: typescript-contracts
description: "Make TypeScript runtime boundaries safe: treat external input as unknown, validate and parse it once at the edge, map wire DTOs to domain types explicitly, and prove the contract with invalid-input and consumer tests. Use when typed request bodies, API responses, queue messages, environment values, generated clients or published SDK types can diverge from what actually arrives at runtime."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: typescript
  category: languages
  kind: capability
---

# TypeScript contracts

## Purpose and activation

TypeScript types are erased. An annotation cannot reject malformed JSON, a renamed upstream field, a numeric string, or an over-posted `isAdmin` property. This skill owns the runtime edge of a TypeScript program: everything entering from outside its control and everything leaving it.

Activate it when:

- A request body, query string, header, cookie, environment value, CLI argument, file, queue message, database row, `postMessage` payload or `localStorage` value is typed by assertion rather than parsed.
- An upstream API or generated client changed and the local types still compile.
- Several shapes of the same entity (row, wire DTO, domain model, view model) are converted by hand.
- An identifier is a bare `string` that can be swapped with another identifier at a call site.
- Dates, large integers, `Map`/`Set`, `undefined` or cyclic values cross a JSON boundary.
- A published SDK or shared contract package needs a consumer-facing compatibility test.

The outcome is a written boundary inventory, one validated type per boundary, explicit mapping and failure behaviour, and tests that fail on malformed input.

## When not to use

- Pure compile-time modelling — generics, conditional types, unions, inference, utility types — belongs to `typescript-type-system`.
- Compiler flags, module resolution, declaration output and project references belong to `typescript-configuration`.
- Product-level API semantics (status codes, resource shape, versioning policy) belong to `api-design` and `api-design-rest` (planned).
- Server validation policy beyond the TypeScript boundary belongs to `backend-validation` (planned).
- HTML sanitization, authorization policy and secret storage belong to the relevant `security-*` skills; this skill provides the typed boundary and redaction test, not the policy.
- If the task is only "make this type narrower" with no external input, this skill is the wrong tool.

## Project discovery

Establish these before changing code:

1. **Compiler and runtime.** Run the project's own compiler, not an editor or global install: `pnpm exec tsc --version` or `./node_modules/.bin/tsc -v`; also record `node --version` and the browser/runtime support matrix.
2. **Existing validation layer.** Search manifests and imports for a schema library and record its exact installed version. Do not add a second library without a recorded reason.
3. **Boundary inventory.** List each external source, its producer, media type, authentication context, version and current handling. Include admin paths, webhooks, background jobs and generated clients; these are commonly missed.
4. **Type provenance.** For each boundary type, note whether it is inferred from a schema, generated from a spec, or hand-written. Find `as ` casts and non-validating type predicates at the edge.
5. **Conventions and checks.** Read `AGENTS.md`/`CONTRIBUTING.md`, the error envelope, logging policy and the exact type-check and test commands.
6. **Acceptance criteria.** State which inputs must be rejected, which error shape clients see, and which compatibility window must hold during rollout.

Useful discovery commands:

```bash
node -p "JSON.stringify({...require('./package.json').dependencies,...require('./package.json').devDependencies},null,2)" | grep -Ei 'zod|valibot|typebox|io-ts|ajv|openapi|graphql'
find . -name 'tsconfig*.json' -not -path '*/node_modules/*' -maxdepth 3
grep -RIn --include='*.ts' --include='*.tsx' -E '\bas [A-Z][A-Za-z0-9_<>, ]*' src | head -50
```

## Workflow

1. **Write the boundary table.** Columns: source, trust level, producer, wire format, current type, validation, failure path, owner. A boundary without a producer and a failure path is not understood yet.
2. **Choose the parse layer.** Keep the project's existing library. If there is none, compare candidates against runtime support, bundle budget, error detail, transform/refinement support, JSON Schema or OpenAPI integration, inference quality and maintenance. Record the decision; do not mandate a library.
3. **Model the wire type as it arrives.** Strings stay strings, nullable stays nullable, optional means absent, and unknown extras have an explicit policy. Derive the static type from the schema where the library supports it; otherwise add a compile-time equality check so schema and type cannot drift silently.
4. **Parse once at the edge.** Accept `unknown`, return a discriminated result, and keep the validated type flowing inward. Parse JSON text to `unknown` first: `JSON.parse` returns `any`, so the parse result is not a typed value. Do not re-validate in every internal function, and do not pass the raw object deeper as if it were trusted.
5. **Map to the domain explicitly.** Convert field names, units, dates and identifiers in one named function. Never spread a database row or a validated request into a privileged write; allowlist writable fields.
6. **Design the failure path.** Return a stable error code and a safe message. Log a correlation id and field paths, not the full payload or credential-bearing values. Choose the status with the API owner.
7. **Handle serialization deliberately.** Model the wire representation and convert at the boundary. Test round-trips for dates, 64-bit identifiers, `undefined`, `Map`/`Set` and cyclic data.
8. **Test the edges and report.** Cover valid, invalid, missing, extra, wrong-type, boundary-value and version-skew cases. State the boundary covered, library version, derived versus hand-written types, failure behaviour and anything still unvalidated.

### Parse-once skeleton

```ts
// Illustrative shape; adapt the schema call to the installed library.
type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; issues: readonly string[] };

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface CreateOrderInput {
  readonly productId: string;
  readonly quantity: number;
}

export function parseCreateOrder(input: unknown): ParseResult<CreateOrderInput> {
  if (!isRecord(input)) return { ok: false, issues: ["body must be an object"] };
  const { productId, quantity } = input;
  if (typeof productId !== "string" || productId.length === 0) {
    return { ok: false, issues: ["productId must be a non-empty string"] };
  }
  if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return { ok: false, issues: ["quantity must be an integer from 1 to 100"] };
  }
  return { ok: true, value: { productId, quantity } };
}
```

A cast is acceptable only after a guard has proved the shape, as in a branded identifier constructor:

```ts
declare const userIdBrand: unique symbol;
export type UserId = string & { readonly [userIdBrand]: true };

export function parseUserId(value: unknown): UserId | null {
  return typeof value === "string" && /^usr_[a-z0-9]{12}$/.test(value)
    ? (value as UserId)
    : null;
}
```

### Decision points

| Decision | Choose when | Trade-off |
|---|---|---|
| Existing schema library vs hand-written guards | A library is already installed and maintained | Guards add no dependency but drift and miss nested cases |
| Infer type from schema vs declare separately | Library supports inference | Hand-written types can be clearer, but need an equality check |
| Throw vs result union | Caller already uses exceptions at one boundary | Result unions compose better; exceptions can escape typed code |
| Strip unknown keys vs preserve them | Wire contract is closed vs forward compatibility matters | Stripping loses upstream additions; passthrough needs a namespaced bag |
| Strict object vs passthrough | Security-sensitive writes | Passthrough is convenient but enables over-posting if spread |
| `Date` in domain vs string on the wire | Domain needs date arithmetic | A `Date` annotation over an ISO string is a serialization lie |

## Correctness, safety and operations

- **Correctness.** Valid, invalid, absent, extra, wrong-type and boundary inputs each have a test. `null`, `[]`, `0`, `""` and `false` are distinct; do not conflate "falsy" with "missing". Check optional versus nullable explicitly. Allow no `any` at the boundary, and close exhaustive switches over error or union variants with a `never` check so a new member is a compile error.
- **Security.** Treat every boundary as hostile. Allowlist writable fields to prevent mass assignment. Reject `__proto__`, `constructor` and `prototype` keys in recursive merges, or avoid generic deep merge for untrusted objects. Map validation errors without echoing passwords, tokens or whole payloads. These rules are version-independent; confirm framework defaults in the installed version.
- **Performance.** Parse once at the edge. For large or streaming payloads, bound size before parsing and avoid materializing the entire body twice. Do not add a second validation pass "for safety" without measuring the hot path.
- **Maintainability.** Keep wire types, schemas and mappers adjacent. One named mapper per direction is easier to test than scattered field access. Record why a cast exists.
- **Operations.** Version the contract, tolerate unknown fields during additive rollout, and keep a fixture from the previous producer version. A validation change that rejects traffic already in flight is an incident, not a cleanup.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Assertion masquerading as validation | `as User` or a predicate checks keys but not types | Replace with a real parse; add a test with wrong-typed fields |
| Schema drift | Runtime schema and static type disagree after an edit | Infer one from the other or add an equality check; fail the build |
| Over-posting | Client sets a role or owner field through a spread | Map an explicit allowlist; test that the field is ignored or rejected |
| Prototype pollution | Recursive merge mutates `Object.prototype` | Reject dangerous keys, use null-prototype objects, avoid generic deep merge |
| Redaction leak | Error or log contains a token or password | Redact at the error boundary; assert absence in a test |
| Serialization lie | `Date` typed over a string, or 64-bit id typed as `number` | Model the wire type, convert explicitly, test round-trip and precision |
| Version skew | New required field breaks old producers | Additive rollout, unknown-field tolerance, consumer fixture |
| Stale generated client | Types reflect an old OpenAPI/GraphQL spec | Pin generator and spec version; verify against a running or recorded service |
| Wrong validation layer | Every internal function re-validates, or none does | Validate at the outer boundary; keep the inner model explicitly typed |
| Blocked verification | No fixture or upstream access | Report `unverified`, state which boundary lacks evidence, and add a fixture that can run offline |

## Verification and completion criteria

Run the project's commands and record exact output:

```bash
pnpm exec tsc --noEmit
pnpm test
```

Add a boundary test matrix:

| Case | Expected |
|---|---|
| Valid minimal payload | Parsed value equals the expected domain object |
| Missing required field | Typed failure naming the field path |
| Extra privileged field | Rejected or ignored; never written |
| Wrong type (`"5"` for quantity) | Typed failure, no coercion unless documented |
| Boundary values (1, 100, 0, 101) | Documented accept/reject decision |
| Old producer fixture | Still accepted during the compatibility window |

Complete when:

1. Every in-scope external source is enumerated and enters as `unknown`.
2. A runtime check produces the type that flows inward; no raw cast remains at the edge.
3. Schema and static type are derived from one source or checked for equality.
4. Valid, invalid, missing, extra, wrong-type and version-skew cases have tests.
5. Error responses and logs are tested for redaction.
6. A consumer or contract fixture passes against the packaged or generated artifact.
7. Unverified boundaries are named in the report, not implied to be safe.

## Related first-party skills

The TypeScript family and its three children are ready; adjacent framework and testing skills may still be planned. Apply this skill's method and record the gap when a named related skill is unavailable.

- `typescript` — parent. Load when modelling, boundaries and build all need coordination.
- `typescript-type-system` — sibling. Load when the boundary type itself needs a better representation.
- `typescript-configuration` — sibling. Load when generated types, declarations or module resolution fail.
- `backend-validation` (planned) — for server validation policy beyond the TypeScript boundary.
- `api-design`, `api-design-rest` (planned) — for status codes, resource shape and versioning policy.
- `javascript`, `javascript-language` — for coercion, object identity and async error mechanics.
- `testing-contract` (planned) — for contract-test strategy; this skill supplies the TypeScript fixtures.
- `security`, `security-secure-design` (planned), `security-secrets` (planned) — for mass assignment, pollution and redaction policy.
- `nodejs-packaging` (ready) / `package-managers-javascript` (planned) — when the contract ships as a package.
- Detected framework validation guidance — the framework owns its integration; this skill owns the boundary pattern.

Load only what the task needs; this capability does not require the whole family.

## External recommendations

None. Keep validation guidance first-party and library-neutral. Record the detected schema library and its installed version in Sources; do not treat third-party skill content as reviewed or bundle it.

## Sources

- TypeScript Handbook, “Narrowing” (type guards, predicates, exhaustiveness), last updated 2026-12-04; checked 2026-12-07. Docs currently cover TypeScript 6.0.
- TypeScript 6.0 release notes, checked 2026-12-07: default changes and deprecations that affect setup, not runtime validation semantics.
- Node.js v26.14.0 documentation, “Modules: Packages”, checked 2026-12-07: `type`, `exports`, `imports` and package entry points for shipped contracts.
- Zod 4.6 documentation, checked 2026-12-07: TypeScript-first schema validation and inference; installed version must be read from the project.
- Valibot documentation, checked 2026-12-07: modular schema validation and inference; installed version must be read from the project.
- MDN, `JSON.stringify()` (last modified 2026-10-26) and `structuredClone()` (last modified 2026-10-26), checked 2026-12-07: omission, `BigInt` errors, date strings, cycles.
- OWASP Mass Assignment Cheat Sheet, checked 2026-12-07: DTO allowlisting; blocklists are not sufficient.
- OWASP Prototype Pollution Prevention Cheat Sheet, checked 2026-12-07: null-prototype objects, dangerous keys, defense in depth.

Record the exact compiler and schema-library versions observed in the project when applying this skill.

## Reference map

| File | Load when |
|---|---|
| [Implementation](references/implementation.md) | You need the boundary inventory, schema selection matrix, DTO mapping, branded identifiers, serialization or error-shape patterns. |
| [Failure modes](references/failure-modes.md) | A boundary is unsafe or a regression appeared: assertion, drift, over-posting, pollution, redaction, serialization or version skew. |
| [Sources](references/sources.md) | You need the full source list, versions, dates and what was actually verified. |
