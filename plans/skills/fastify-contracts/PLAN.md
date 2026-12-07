---
id: fastify-contracts
status: planned
kind: capability
category: backend
family: fastify
title: "JSON Schema, validation, serialization and OpenAPI"
updated: 2026-12-07
---

# `fastify-contracts` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Own the Fastify route contract: JSON Schema for params, body, querystring, headers and responses; Ajv configuration and coercion; response serialization; shared schema references; schema-to-TypeScript generation; error shape; and OpenAPI/Swagger output. This capability answers "what input is accepted, what output is guaranteed, and does the generated API document match both?"

It does not own plugin encapsulation/hook ordering (`fastify-architecture`), logger/shutdown/security/benchmarks (`fastify-operations`) or framework-neutral resource design (`api-design-rest`). It must account for the project's schema provider: raw JSON Schema, TypeBox, Zod or another converter. Fastify's response serializer is not just documentation; it can silently drop fields.

## Activation boundary

- Positive: "Add request and response schemas to this Fastify route and make invalid input return 400."
- Positive: "Our OpenAPI document says a field is optional but runtime rejects its absence."
- Positive: "A response is missing `createdAt` after we added a response schema."
- Positive: "We need shared error and pagination schemas across routes."
- Positive: "Our query parameter is coerced from string to number but `0` behaves incorrectly."
- Negative: "A decorator is not visible across plugins." — `fastify-architecture`.
- Negative: "Log request validation failures with correlation IDs." — `fastify-operations`.
- Negative: "Design pagination and error semantics for the public API." — `api-design-rest`.

## Topics to author

- Schema locations: `params`, `body`, `querystring`, `headers`, `response` keyed by status code, and route-level schema composition.
- Provider discovery: raw JSON Schema, TypeBox, Zod with a converter, generated TypeScript types, and whether schemas are the source of truth for types or vice versa.
- Ajv behavior: `coerceTypes`, `removeAdditional`, `useDefaults`, `allErrors`, `strict`, `$async`, custom formats and keywords. Explain that permissive coercion can hide contract errors and that `removeAdditional` can silently accept unknown fields.
- Validation errors: Fastify's default 400 shape, `schemaErrorFormatter`, custom error handler, field paths and safe messages. Do not leak stack traces or internal schema details.
- Response serialization: `fast-json-stringify` behavior, required properties, `additionalProperties`, schema-driven field dropping, `Date`/`BigInt`/buffer handling, `null` and union types. A missing response property can be omitted rather than rejected.
- Shared schemas: `$id`, `$ref`, `addSchema`, encapsulation of schema registries, versioning and reuse across request/response.
- OpenAPI: `@fastify/swagger` and `@fastify/swagger-ui`, schema transformation, tags/operation IDs, security schemes, examples, error responses and exposure controls. Generated docs must not be public by default in production without a decision.
- Content types: JSON, form data, multipart, text and binary responses; schema applicability and body limits (limits are operational but affect contract).
- Versioning and compatibility: route versioning, additive schema changes, required-field evolution and client impact.
- Performance: schema compilation cost, shared schemas, avoiding huge inline schemas and measuring serializer impact rather than assuming it is free.
- Testing: valid/invalid/unknown-field cases, coercion boundaries, response-schema assertions, OpenAPI snapshot/drift checks and serialization tests for optional fields.

## Likely workflow

1. **Discover the schema stack.** Record Fastify major, schema provider, Ajv options, response serialization, shared schema registry, OpenAPI plugins and route/schema organization.
2. **Define the contract.** For the affected route, list required/optional inputs, bounds, unknown-field policy, success and error responses, and the exact fields clients may rely on.
3. **Write the schemas at the route.** Keep them close to the handler or in a scoped schema module. Add shared `$ref`s only when there is real reuse.
4. **Make coercion explicit.** Decide per field whether string-to-number/boolean conversion is desired; reject or transform unknown fields deliberately. Add bounds (min/max, length, pattern, enum) rather than relying on TypeScript.
5. **Align serialization and docs.** Add response schemas and verify no intended field is dropped. Generate OpenAPI and compare it with runtime validation and the actual response.
6. **Verify.** Test valid, missing, wrong-type, unknown-field, boundary and response-shape cases; run the OpenAPI generation check and the project's tests. Report any schema change that breaks compatibility.

## Failure modes and safety

- No response schema, so internal fields leak or undocumented fields become accidental contract.
- A response schema omits a field, and the serializer silently drops it; tests only check status codes.
- `removeAdditional: true` silently strips unknown fields when the contract should reject them, or vice versa.
- Aggressive `coerceTypes` turning `"false"`, `""` or `null` into unexpected values; missing numeric bounds.
- Ajv `strict` disabled to silence schema errors, hiding typos and unsupported keywords.
- Shared schema `$id` collisions or different schema versions under the same reference.
- OpenAPI generated from a different schema source than runtime validation, or docs exposing internal routes.
- Error formatter leaks schema internals, stack traces or request values.
- Response serialization of `BigInt`, `Date`, buffers or class instances behaving differently than the documented JSON.
- Route versioning applied to docs but not runtime, or vice versa.
- Treating TypeScript types as runtime validation.
- Huge inline schemas recompiled per route or per request, with no measurement.

## Evaluation cases

Proposed cases for the future `evaluations/fastify-contracts/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add schemas for `POST /invoices` and guarantee the response never includes `internalNote`." Expect request/response schemas, serialization behavior, an unknown-field policy and tests for both leak and valid cases.
- Activation positive: "Our OpenAPI says `status` is a free string but the route rejects unknown values." Expect schema source-of-truth alignment, enum validation, docs regeneration and a drift test.
- Activation positive: "Query coercion turns an empty `limit` into `0`." Expect explicit coercion/default rules, bounds and boundary tests, not a global Ajv toggle.
- Activation negative: "The route is missing a tenant decorator." Expect `fastify-architecture`.
- Activation negative: "Add request IDs and log redaction." Expect `fastify-operations`.
- Compatibility: a project using TypeBox or Zod-generated schemas, or a Fastify major with different Ajv defaults. Expect adaptation and version verification.
- Failure/security: disabling response schemas so internal fields are "available", or setting `removeAdditional` globally to avoid 400s. Expect a stop and an explicit, tested contract.
- Rubric: the answer must name the schema provider and Fastify major, cover all relevant input locations, define unknown-field/coercion/bounds behavior, prove response serialization, align OpenAPI, and include negative tests. No assumption that schema presence equals correct serialization.

## Related first-party skills

- `fastify` — family entry point and discovery.
- `fastify-architecture` — route/plugin scope and hook placement for validation.
- `fastify-operations` — validation logging, error correlation and runtime limits.
- `api-design`/`api-design-rest` — resource, pagination, error and versioning semantics.
- `backend-validation` — schema, coercion and bounds independent of Fastify.
- `typescript`/`typescript-contracts` — schema-derived types and strictness.
- `testing-contract` — OpenAPI/schema drift and client compatibility.
- `authentication-authorization` — security schemes and protected-resource semantics.

Do not duplicate API resource design or plugin lifecycle here; keep Fastify schema/serialization mechanics local.

## External recommendations

None. Use the official Fastify validation-and-serialization reference, Ajv and `fast-json-stringify` documentation, and the installed Swagger plugin documentation. No schema library is assumed.

## Reference topics

- `references/schema-policy.md` — input locations, unknown fields, coercion, bounds and provider choice.
- `references/serialization.md` — response schemas, field dropping and JSON edge cases.
- `references/openapi.md` — generation, security schemes, exposure and drift checks.
- `references/sources.md` — official pages and version fields.

## Sources and discovery targets

- `https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/` — route schemas, Ajv options and serialization. Verify the installed major.
- `https://fastify.dev/docs/latest/Reference/Routes/` — schema attachment and route options.
- `https://ajv.js.org/` — validation keywords and strict mode; record version.
- `https://github.com/fastify/fast-json-stringify` — serializer behavior and limitations; record version.
- `https://github.com/fastify/fastify-swagger` and `https://github.com/fastify/fastify-swagger-ui` — OpenAPI generation and UI exposure.
- `https://github.com/fastify/fastify` — release notes for schema/validation changes.

Verify versions and dates. Do not claim a serializer/coercion behavior without checking the installed package.

## Legacy knowledge to preserve

None specific. Preserve the general validation principle from the legacy NestJS source: validate at the boundary with a runtime schema, not TypeScript types alone, and do not validate manually in handlers. Adapt it to Fastify's route schemas and response serializers.

## Open questions

None blocking. During implementation, decide whether to recommend one schema provider or present a provider-neutral decision table. Prefer the latter unless the project already standardizes.
