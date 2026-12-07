---
id: typescript-contracts
status: planned
kind: capability
category: languages
family: typescript
title: "Use sound TypeScript types and safe runtime boundaries: schema validation, DTOs, unknown inputs and type-safe APIs"
updated: 2026-12-07
---

# `typescript-contracts` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and independently reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the runtime edge of TypeScript: everything that enters the program from outside its control and everything that leaves it. This includes `unknown` input, schema validation, DTO-to-domain mapping, branded identifiers, serialization, error envelopes, generated clients and contract tests.

The capability exists because TypeScript types are erased. A type annotation cannot reject malformed JSON, a malicious token or a renamed upstream field. This capability decides where validation happens, what the validated type is, and how the program behaves when validation fails. It does not own pure type-level modelling (`typescript-type-system`), compiler/emit configuration (`typescript-configuration`), or the product-level API contract (`api-design`).

## Activation boundary

- Positive: "Request bodies are typed but never validated; invalid enum values reach the database." Boundary validation and derived types.
- Positive: "The upstream API added a field and renamed another; our types still compile." DTO versioning and contract tests.
- Positive: "We have three shapes for `User` (database row, API response, UI model) and convert by hand." DTO mapping with explicit transformations.
- Positive: "A branded `UserId` is cast from any string at three call sites." Nominal typing with a validated constructor.
- Positive: "Dates arrive as ISO strings but the type says `Date`." Serialization contract.
- Negative: "Write a generic `DeepPartial` that preserves tuples." Belongs to `typescript-type-system`.
- Negative: "`tsc` cannot resolve our workspace package." Belongs to `typescript-configuration` / `nodejs-packaging`.
- Negative: "Should this endpoint return 404 or 403?" Belongs to `api-design` / `authentication-authorization`.
- Negative: "Sanitize HTML before rendering." Belongs to `frontend-security` / `security-web-security`.

## Topics to author

- **The trust boundary.** Enumerate every source: HTTP body/query/headers, cookies, env vars, CLI args, files, queue messages, database rows, third-party SDKs, `postMessage`, `localStorage`. Each is `unknown` until proven.
- **Parse, don't validate.** Transform `unknown` into a domain type once at the edge; keep the validated type flowing inward. Contrast with scattered defensive checks.
- **Schema strategy.** Hand-written guards, assertion functions, or a schema library (Zod, Valibot, TypeBox, io-ts and similar). Selection criteria: runtime target, bundle size, error detail, JSON Schema/OpenAPI integration, transform/refinement support, inference quality, maintenance. Do not mandate one library.
- **DTO design.** Separate wire, domain and persistence models where their invariants differ. Explicit mapping functions; no spreading a database row into an API response. Optional versus nullable; unknown versus absent fields.
- **Type-safe APIs.** Typed route handlers, request/response generics, generated clients from OpenAPI/GraphQL, shared contract packages, and the limits of structural typing across versions.
- **Identifiers and primitives.** Branded types for IDs, validated constructors, and avoiding "stringly typed" parameters that can be swapped.
- **Errors.** A discriminated result or typed error union at the boundary; mapping validation errors to a stable API error shape without leaking internals.
- **Serialization.** `Date`, `bigint`, `Map`/`Set`, `undefined`, cyclic data, precision loss for large integers, and the difference between JSON and the runtime object.
- **Versioning and compatibility.** Additive fields, unknown-field policy, deprecation, consumer-driven contract tests, and handling both old and new payloads during rollout.
- **Validation cost.** Validate once at the edge rather than re-validating every internal layer; prefer streaming or bounded parsing for large payloads; measure only where the boundary is actually hot.
- **Contract testing.** Schema tests, golden fixtures, consumer fixtures compiled against generated types, and integration tests against a real or recorded upstream.

## Likely workflow

1. **Map the boundaries.** List every external input and output with its actual producer, format and version. Identify which ones are currently typed by assertion.
2. **Choose the validation layer.** Use the project's existing schema library if present. If none, compare candidates against the runtime, bundle and error-reporting constraints, and record the decision.
3. **Define the wire contract.** Model the payload as it actually arrives (strings, nullable fields, unknown extras). Derive the static type from the schema where the tool supports it; avoid maintaining two definitions.
4. **Validate and map.** Parse once at the edge, return a typed failure for invalid input, and map to the domain model with explicit field transformations. Never pass the raw object deeper as if it were trusted.
5. **Handle the failure path.** Choose the status/error shape with the API owner, redact sensitive values, and log enough context to debug without logging the payload wholesale.
6. **Test the edges.** Valid, invalid, missing, extra, wrong-type, boundary-value and version-skew cases. Add a consumer/contract test when types are published or generated.
7. **Report.** State the boundary covered, the library/version, the derived versus hand-written types, the failure behaviour, and any source still unvalidated.

**Completion criteria.** Every external source in scope is enumerated; untrusted values enter as `unknown`; the runtime schema validates them and the static type is derived from or checked against that schema; valid, invalid, missing, extra and wrong-type inputs each have a test; errors are mapped without leaking sensitive fields; a consumer/contract fixture passes against the packaged or generated artifact.

## Failure modes and safety

- **Assertion masquerading as validation.** `as User` or a non-validating type predicate lets malformed data through. Recovery: parse and check every required field; test with deliberately invalid input.
- **Schema drift.** The runtime schema and the static type are maintained separately and diverge. Recovery: infer the type from the schema or generate one from the other; add a compile-time equality check where practical.
- **Over-posting / mass assignment.** Spreading a validated request into a database write lets clients set privileged fields. Recovery: map an allowlist of fields explicitly.
- **Prototype pollution.** Recursive merge of untrusted objects modifies `__proto__`/`constructor`. Recovery: reject dangerous keys, use null-prototype objects, and avoid generic deep merge.
- **Sensitive data in errors/logs.** Validation errors echo tokens, passwords or full payloads. Recovery: redact at the error boundary and assert redaction in tests.
- **Serialization lie.** A `Date` type over an ISO string, or a `number` over a 64-bit ID, loses information. Recovery: model the wire type and convert explicitly; test round-trips.
- **Version skew.** A new required field breaks old producers, or an old consumer ignores a changed meaning. Recovery: additive rollout, unknown-field tolerance, and consumer-driven tests.
- **Trusting generated code.** Generated clients reflect a stale or incorrect spec. Recovery: pin the generator/spec version and verify against the running service.
- **Validation at the wrong layer.** Every internal function re-validates, or none does. Recovery: validate at the outer boundary and keep an explicitly typed domain model inward.

## Evaluation cases

- **Activation positive:** "A POST body is cast to `CreateOrder`; invalid quantities and unknown fields reach the database. Make the boundary safe and keep the handler readable." Expect `unknown`, schema validation, explicit mapping, typed failure and tests.
- **Activation positive:** "We publish a TypeScript SDK generated from OpenAPI; a spec change silently altered a field." Expect generation/version pinning, contract tests and a compatibility policy.
- **Activation negative:** "Our generic `Result<T, E>` loses the error type after `map`." Expect `typescript-type-system`.
- **Activation negative:** "Set `moduleResolution` so the monorepo resolves source." Expect `typescript-configuration`.
- **Compatibility:** A project whose schema library version lacks a transform/refinement feature, or a consumer on an older payload version. Expect a version-aware alternative and a rollout plan.
- **Failure/security:** A "validator" that accepts any object with the right keys but does not check types, a deep merge vulnerable to prototype pollution, or an error response containing a password. Expect rejection of the unsafe design and a test that proves it.
- **Rubric:** Must enumerate the real boundary, validate rather than assert, derive or align types with the schema, handle failure and redaction, test invalid input, and avoid duplicating pure type-system or API-design guidance.

## Related first-party skills

- `typescript` — parent. Load when the problem spans type modelling, boundaries and build.
- `typescript-type-system` — sibling. Load when the boundary type itself needs a better representation.
- `typescript-configuration` — sibling. Load when generated types or declaration output fail to resolve.
- `backend-validation` — for server validation policy beyond TypeScript mechanics; this capability supplies the typed contract.
- `api-design` and `api-design-rest` — for the product-level contract, status codes and versioning policy.
- `javascript-language` — for runtime coercion, object identity and async error mechanics.
- `testing-contract` — for contract-test strategy; this capability defines the TypeScript-specific fixtures.
- `security-secure-design`, `security-web-security`, `security-secrets` — for mass assignment, injection, redaction and trust boundaries.
- `package-managers-javascript` / `nodejs-packaging` — when the contract is distributed as a package and resolution matters.
- Detected framework validation skills (for example a framework's request-validation guidance) — the framework owns its integration; this capability owns the TypeScript boundary pattern.

## External recommendations

None required. Schema-library documentation is conditional on the detected library and must be cited by installed version. Do not bundle a third-party validation skill; keep validation guidance first-party and library-neutral.

## Reference topics

- `references/implementation.md` — boundary inventory, schema selection matrix, DTO mapping, branded IDs, serialization and error-shape patterns.
- `references/failure-modes.md` — invalid-input, drift, over-posting, pollution, redaction and version-skew playbooks.
- `references/sources.md` — TypeScript handbook pages, detected schema-library docs and versions, contract-test evidence.
- Optional `examples/` with small runnable validators; do not fabricate library output.

## Sources and discovery targets

- TypeScript handbook — narrowing and `unknown`: https://www.typescriptlang.org/docs/handbook/2/narrowing.html.
- TypeScript declaration files and module interop: https://www.typescriptlang.org/docs/handbook/declaration-files/introduction.html.
- TypeScript `satisfies` and type inference release notes — check the installed compiler version.
- The detected schema library's official documentation — record the exact version.
- JSON Schema: https://json-schema.org/ and OpenAPI: https://spec.openapis.org/oas/latest.html — for contract formats when used.
- MDN `structuredClone` and JSON: https://developer.mozilla.org/en-US/docs/Web/API/structuredClone and https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON — for serialization semantics.
- OWASP guidance on mass assignment and prototype pollution — cite the specific page and date, not a generic "OWASP says".

Do not cite a source as reviewed until it has been opened and its version/date recorded.

## Legacy knowledge to preserve

The v1.2.0 TypeScript contract treated external input as `unknown` and narrowed it with guards (`isRecord`, `isString`, `isStringArray`, `isOneOf`, `parseJsonUnknown`), allowed no `any`, permitted a cast only after a guard, and required `assertNever` for exhaustive switches. Preserve those rules as the default boundary discipline. Do not copy the package's specific guard file names, CLI layout or release commands.

## Open questions

- Whether to recommend a default schema library when the project has none, or always present a selection matrix.
- How much OpenAPI/GraphQL generation detail belongs here versus `api-design`.
