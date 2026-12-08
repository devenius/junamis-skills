---
name: fastify-contracts
description: "Use when defining or reviewing Fastify route contracts: request and response JSON Schema, Ajv validation and coercion, response serialization, shared schemas, error shapes, OpenAPI output or API versioning. Covers schema providers, unknown-field policy, serializer field dropping and drift checks, with Fastify 5 behavior as the orientation point."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: fastify
  category: backend
  kind: capability
---

# Fastify contracts

## Purpose and activation

Make a Fastify route's contract explicit and enforceable: what input is accepted, what output is guaranteed, what error shape clients see, and whether the generated API document matches runtime behavior.

Fastify compiles route schemas into validation and serialization functions. Validation is not documentation and documentation is not validation: the response serializer can drop or reject fields, Ajv coercion can change values before the handler sees them, and OpenAPI can be generated from a different schema source than the one enforced at runtime. Treat all three as one contract.

Activate when:

- adding or reviewing `params`, `body`, `querystring`, `headers` or `response` schemas;
- invalid input must return a deliberate 400/422 contract rather than the framework default;
- a response field is missing, renamed or leaked after a schema change;
- query or path values are coerced and boundary values (`0`, `false`, empty string) misbehave;
- shared error, pagination or identifier schemas must be reused across routes;
- the OpenAPI document disagrees with runtime validation or exposes internal routes;
- a route or API version must change without breaking existing clients.

Fastify 5.12.8 is the version anchor (2026-11-02); discover the installed major first. Fastify 6 was still pre-release and changes content-type and validation behavior, so never apply v5 defaults to a v6 project by assumption. Inspection is read-only: the user applies schema and route changes, regenerates documentation, and runs the builds and tests.

## When not to use

- **Plugin scope, decorators or hook placement.** Use `fastify-architecture`; this skill assumes the route and its schemas exist in the correct scope.
- **Logging validation failures, metrics or shutdown.** Use `fastify-operations`; it owns correlation and redaction around the error path.
- **Framework-neutral resource, pagination and error semantics.** Use `api-design` / `api-design-rest`; schema mechanics belong here.
- **Database constraints and transactions.** Use `database` / `database-transactions`; a JSON Schema is not an invariant.
- **Authentication protocol or authorization policy.** Use `authentication` / `authentication-authorization`; security schemes in OpenAPI document a decision made elsewhere.
- **A live production incident.** Stop the bleeding with `reliability` first, then repair the contract.

## Project discovery

Record evidence before editing a schema.

| Area | Evidence to collect |
|---|---|
| Runtime | `fastify` version, Node.js version, TypeScript or JavaScript, test runner. Read the lockfile, not memory. |
| Schema provider | Raw JSON Schema, TypeBox, Zod/Valibot plus a converter, generated types, or a mix. Identify which direction types flow. |
| Ajv configuration | `ajv.customOptions`, custom `validatorCompiler`, plugins, and whether defaults were copied from another project. |
| Validation surface | Which routes declare schemas; which locations are covered; content-type parsers and the `content` map; body limits. |
| Serialization | Response schemas per status code, `reply.serializer`, custom `serializerCompiler`, `serializerOpts`, streamed responses. |
| Shared schemas | `addSchema` calls, `$id` namespace, `$ref` conventions, schema registry encapsulation and duplicate IDs. |
| Errors | Default validation payload, `schemaErrorFormatter`, `setErrorHandler`, `attachValidation`, problem-details adoption. |
| OpenAPI | `@fastify/swagger` / `@fastify/swagger-ui` versions, `openapi` vs `swagger` mode, `transform`, `hide`, exposure route and authentication. |
| Compatibility | Published clients, version constraints, deprecation headers, generated SDKs and contract tests. |
| Acceptance | The exact request/response pairs, error cases and clients that must keep working. |

If the schema provider or the Fastify major cannot be established, stop and report the gap. A schema recommendation without the installed compiler is guesswork.

## Workflow

1. **Fix the contract in prose.** For the affected route, list every input location, required and optional fields, bounds, unknown-field policy, success statuses, error statuses and the fields clients may rely on.
2. **Choose the source of truth.** Declare whether JSON Schema, TypeBox or a Zod-generated schema is authoritative. Types derived from the schema are a convenience; runtime validation still comes from the compiled schema.
3. **Write request schemas at the route.** Use `params`, `querystring`, `body` and `headers`. Add `required`, `type`, `enum`, `minimum`/`maximum`, `minLength`/`maxLength`, `pattern`, `format` and array bounds. Do not rely on TypeScript to reject input.
4. **Make coercion and unknown fields deliberate.** Know the baseline: Fastify 5 uses Ajv 8 with `coerceTypes: 'array'`, `useDefaults: true`, `removeAdditional: true` and `allErrors: false`. `removeAdditional` only strips properties where `additionalProperties` is `false`; decide per object whether to strip, reject or allow.
5. **Add response schemas.** Key them by exact status code, `2xx` or `default`. Include every field the client may receive, mark truly required fields `required`, and confirm that optional missing fields are intentionally omitted.
6. **Design the error contract.** Decide the error body for validation, not-found, conflict, authorization and internal failure. Keep field paths and safe messages; never return stack traces, SQL, internal schema text or raw request values.
7. **Align OpenAPI.** Generate the document from the same schemas, attach operation IDs, tags, security schemes and examples, hide internal routes, and compare the generated document with runtime behavior.
8. **Verify with negative cases.** Test valid, missing, wrong type, unknown field, boundary, coerced value, response-shape and drift cases. Report every schema change that can break a consumer.

### Schema decisions

| Decision | Safe default | When to diverge |
|---|---|---|
| Unknown body fields | Reject with `additionalProperties: false` for commands; strip for tolerant inputs | Only when a documented forward-compatibility rule requires accepting extras |
| Query coercion | Coerce only scalar query params that arrive as strings | Disable coercion per part when `"0"`, `"false"` or `""` must remain distinguishable |
| Defaults | Use for genuinely optional query filters, not for required business values | A default that hides a missing client field is a contract bug |
| Validation error status | 400 for malformed input; 422 only if the project already uses it consistently | Follow the published error model rather than inventing per-route codes |
| Response strictness | Explicit schema, `required` for guaranteed fields | Never omit the response schema to "avoid dropping fields" |
| Versioning | Prefix or `constraints.version` with a documented compatibility promise | Do not version only in the OpenAPI document |

Fastify 5 route versioning uses `constraints: { version: '1.2.0' }`, matched from the `Accept-Version` header; requests without the header do not match a versioned route. If versioning is used, send an appropriate `Vary` header so caches do not mix versions.

## Correctness, security, performance and operability

**Correctness**

- Validation runs only when the content type is `application/json`, unless the body schema uses a `content` map. A custom parser that accepts more types than the map covers parses without validating.
- Header names are lowercased by Node. Fastify normalizes a `headers` schema, but `patternProperties` and `propertyNames.pattern` regexes must be written against lowercase names or be case-insensitive.
- `useDefaults` mutates the validated value. Confirm whether the handler should see the default or the original absence.
- Ajv `anyOf` with nullable primitives can coerce `0` or `false` to `null`. Prefer `{ type: 'number', nullable: true }` where that behavior is not wanted.
- `allErrors: true` increases work per invalid request; Fastify's baseline deliberately sets it to `false` to reduce denial-of-service risk. Enable it only with a measured reason.
- `$async` validation is not a place for database lookups; use `preHandler` hooks for asynchronous authorization or existence checks.

**Serialization**

- `fast-json-stringify` writes only declared properties. An optional property that is absent from the object is omitted from the JSON; a property declared `required` but missing at serialization time throws and can surface as a 500.
- `Date` serializes as an ISO 8601 string, `BigInt` through `toString`, and buffers or class instances may not match the documented shape. Test the actual values, not just status codes.
- Response schemas are selected by status code; a `default` schema is the fallback. A schema for `200` does not protect a `201` or an error response.
- The serializer writes only declared properties; undeclared fields are ignored unless `additionalProperties: true` is set. Do not confuse this with JSON Schema validation, where an omitted `additionalProperties` allows extras.

**Security**

- Schema definitions are code and are compiled with `new Function()`; never accept user-supplied schemas.
- Validation errors can expose schema structure and submitted values. Sanitize the message and log details server-side with correlation, not in the response.
- A response schema is a disclosure boundary: removing it to "make fields available" can leak internal notes, tokens or tenant identifiers.
- Route parameters are percent-decoded before the handler sees them. Validate path parameters before using them in filesystem paths, redirects or template rendering.
- OpenAPI UI and the specification route are additional attack surface. Authenticate or disable them in production unless public documentation is an explicit decision.

**Performance and operations**

- Schema compilation happens at route registration; huge inline schemas increase startup cost and memory. Reuse shared `$ref`s when there is real duplication, not to create a schema framework.
- Shared schemas are encapsulated. A `$id` collision or a schema registered in a sibling scope produces missing-reference errors at startup, not at request time.
- Measure serializer impact on a representative payload before claiming a throughput win. A response schema usually helps, but a pathological `oneOf` or deeply nested object can cost more than it saves.
- Treat contract changes as operational changes: record which clients are affected, whether the change is additive, and how a rollback would behave.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| No response schema | Internal fields leak or undocumented fields become accidental contract | Add an explicit response schema per status; test a payload containing extra fields |
| Response schema drops a field | Client sees `undefined` after a deploy; tests only asserted status | Add the field to the schema or make it required; add a serialization assertion |
| Required response field missing | Serializer throws, route returns 500 | Make the field truly optional, supply a default, or fix the handler before keeping `required` |
| `removeAdditional` misunderstood | Unknown fields silently disappear or are accepted | Set `additionalProperties` per object and test the exact unknown-field case |
| Coercion edge case | Empty `limit` becomes `0`; `"false"` becomes `true` | Disable coercion for that part or validate the raw string with explicit rules and bounds |
| Ajv strict disabled | Typos and unsupported keywords go unnoticed | Re-enable strict mode, fix the schema, and add a startup test that compiles every route |
| Shared schema ID collision | Startup error or the wrong schema under a ref | Namespace `$id`s, register once in a common scope, and assert `getSchema` returns the expected shape |
| OpenAPI drift | Docs advertise optional fields or strings the route rejects | Generate from runtime schemas, add a drift/snapshot check, and review the diff |
| Error formatter leaks internals | Stack, schema text or request body appears in a 400 | Log details server-side; return a stable code, safe message and field path |
| Version applied only in docs | Runtime serves the old handler under the new document | Apply the same version constraint at the route and in the OpenAPI transform |
| Types treated as validation | TypeScript compiles, runtime accepts bad JSON | Add runtime schemas at the boundary; keep types derived from them |

When a consumer or generated SDK cannot be inspected, mark the compatibility impact unverified and do not merge a breaking schema change as "minor".

## Verification and completion criteria

Run the project's own commands and record **passed**, **failed** and **not run** separately. The user executes the build, test and runtime exercises; report only evidence actually produced.

- **Schema compilation:** the server starts with every route registered and no Ajv or `$ref` errors.
- **Positive path:** a valid payload returns the documented status and every declared response field.
- **Negative path:** missing, wrong-type, out-of-range, unknown-field and malformed-content-type requests return the documented error shape; no stack or schema internals appear.
- **Serialization:** a handler payload with undeclared and optional fields produces exactly the declared output; a missing required field is caught in a test rather than production.
- **Coercion boundaries:** `0`, `false`, `""`, `null`, arrays and duplicate query keys behave as decided.
- **OpenAPI:** generation succeeds, hidden routes are absent, security schemes are correct, and a snapshot or schema diff shows only intended changes.
- **Compatibility:** additive versus breaking changes are classified, and at least one real client or contract test exercises the changed route.

Complete when the contract is written for all relevant input and output locations, coercion and unknown-field behavior are explicit, serialization is proven, OpenAPI matches runtime, negative tests exist, and residual compatibility risk is listed.

## Related first-party skills

Load only what the task needs.

- `fastify` — family entry point, discovery and child selection.
- `fastify-architecture` — plugin scope, decorators, hook order and where shared schemas are registered.
- `fastify-operations` — validation logging, correlation IDs, redaction and runtime limits that shape the error path.
- `api-design` / `api-design-rest` — resource identity, pagination, error model and versioning policy.
- `api-design-versioning` — compatibility classes and retirement when the route is public.
- `backend-validation` — schema strictness, coercion and bounds independent of Fastify.
- `typescript` / `typescript-contracts` — deriving types from schemas and keeping them honest.
- `testing-contract` — contract and drift tests against generated clients.
- `security` — disclosure boundaries, input handling and documentation exposure.

Do not duplicate API resource design or plugin lifecycle here; keep Fastify schema and serialization mechanics local.

## External recommendations

None. Use the official Fastify 5 validation-and-serialization, routes and type-provider references, the installed Ajv and `fast-json-stringify` versions, and the installed Swagger plugin documentation. No schema library, validator or documentation vendor is assumed, bundled or required. First-party fallback: this skill, its references and `backend-validation`.

## Sources

- Fastify, *Validation and Serialization* (v5.12.8 docs), https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/ — accessed 2026-12-08.
- Fastify, *Routes* and *Factory* (v5.12.8 docs), https://fastify.dev/docs/latest/Reference/Routes/ and https://fastify.dev/docs/latest/Reference/Server/ — accessed 2026-12-08.
- Fastify, *Type Providers* (v5.12.8 docs), https://fastify.dev/docs/latest/Reference/Type-Providers/ — accessed 2026-12-08.
- Ajv, *Coercion* and *Options*, https://ajv.js.org/coercion.html and https://ajv.js.org/options.html — accessed 2026-12-08; installed Ajv is v8 in Fastify 5.
- `fast-json-stringify` README, https://github.com/fastify/fast-json-stringify — accessed 2026-12-08.
- `@fastify/swagger` and `@fastify/swagger-ui` READMEs, https://github.com/fastify/fastify-swagger and https://github.com/fastify/fastify-swagger-ui — accessed 2026-12-08; `@fastify/swagger` 9.x targets Fastify 5.
- JSON Schema, *Draft 2020-12*, https://json-schema.org/draft/2020-12 — accessed 2026-12-08.
- OpenAPI Initiative, *OpenAPI Specification*, https://spec.openapis.org/oas/latest.html — accessed 2026-12-08.

The dated register with per-claim scope is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Schema policy](references/schema-policy.md) | Choosing providers, input locations, coercion, unknown-field behavior and bounds |
| [Serialization](references/serialization.md) | Response schemas, field dropping, `required`, dates, BigInt and JSON edge cases |
| [OpenAPI](references/openapi.md) | Generating, transforming, hiding and drift-checking the API document |
| [Failure modes](references/failure-modes.md) | Diagnosing a validation, serialization, ref or documentation defect |
| [Sources](references/sources.md) | Checking the exact Fastify, Ajv or serializer behavior behind a claim |
