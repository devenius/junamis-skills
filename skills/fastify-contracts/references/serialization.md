# Serialization

## When to load this reference

Load when a Fastify response is missing a field, contains an unexpected field, fails with a serialization error, or must guarantee that internal data never reaches a client. Load before adding a response schema and when reviewing a route whose handler returns more than the documented shape.

## What the response serializer does

When a route declares `schema.response`, Fastify compiles the schema for the matching status code with `fast-json-stringify`. The compiled function writes only the properties the schema declares. It is both a performance feature and a disclosure boundary.

Without a response schema, Fastify uses the normal JSON serializer and whatever the handler returns is sent. That makes every handler return value part of the public contract by accident.

## Status-code selection

| Schema key | Applies to |
|---|---|
| `200`, `201`, `404`, … | Exact status code |
| `2xx` | Any 2xx status without a more specific key |
| `default` | Any status without a more specific key, including errors |
| `content` map | Per-content-type schema under a status |

A `200` schema does not filter a `201` response. An error status without a schema is not protected by the success schema. If the route returns several statuses, declare each one that carries a body, or use `default` deliberately.

## Field behavior

| Situation | Serializer behavior | Consequence |
|---|---|---|
| Property declared, present | Written with the declared type | Normal path |
| Property declared, absent, not `required` | Omitted silently | Client sees `undefined`; tests must assert the field |
| Property declared `required`, absent | Throws during serialization | Often surfaces as a 500 after the handler succeeded |
| Property not declared | Dropped | Useful for leak control; also hides accidental additions |
| Property declared with a `default` | Default written when absent | Can mask a missing value |
| `additionalProperties: false` or omitted | Undeclared properties ignored | Default `fast-json-stringify` behavior; this differs from JSON Schema validation semantics, where omission allows extras |
| `additionalProperties: true` | Undeclared properties written at the end | Response is wider than the declared schema |

The critical distinction: an optional missing field is omitted, a required missing field throws. A test that only checks the status code cannot tell the difference.

## JSON edge cases

- `Date` objects serialize as ISO 8601 strings using `toISOString()` semantics. A date-only field becomes a full timestamp if the handler passes a `Date`.
- `BigInt` serializes through `toString` as an integer. Values beyond the safe integer range lose precision if a client parses them as JavaScript numbers; consider a string contract for identifiers.
- `undefined` properties are skipped; `null` is written when the schema allows `null`.
- `NaN` and `Infinity` are not valid JSON numbers. Validate or normalize them before returning.
- Buffers and typed arrays are not automatically a documented binary contract. Use a content type and an explicit encoding, or return base64 with a declared format.
- Class instances serialize by their declared properties, not their methods. Getters may run; verify side effects and errors.
- `oneOf` and `anyOf` responses can select an unexpected branch when the payload matches more than one. Add a discriminator or narrow the schemas.
- Very large arrays and deeply nested objects increase serialization cost. Measure with representative payloads.

## Designing the response schema

1. List every field the client may rely on, with type, nullability and whether it is always present.
2. Mark a field `required` only when the handler guarantees it on that status. Use a handler test to prove it.
3. Decide how absent optional values should appear: omitted, `null`, or a default. Pick one and document it.
4. Use `additionalProperties: false` on response objects when the handler may return ORM entities or internal records.
5. Give each response schema a description and examples for OpenAPI, but do not let documentation fields substitute for constraints.
6. Keep error responses in the same envelope across routes. A validation error, a not-found and a conflict should be distinguishable by a stable code.

## Leak and correctness tests

- Send a handler payload containing an internal field such as `internalNote`, `passwordHash` or `tenantId` and assert it is absent from the body.
- Remove each optional field in turn and assert the response still matches the contract.
- Remove a `required` field and assert the route fails in a controlled way, not with an unstructured 500.
- Compare the parsed response with the response schema, not only with a snapshot that may have been regenerated.
- Exercise every declared status, including `404` and `default`.
- Test `null` versus absent for nullable fields.
- Test a date, a big integer and a nested object against the documented representation.

## Streams, files and non-JSON responses

A response schema describes JSON. If the route sends a stream, file or HTML, declare the content type and validate the non-JSON contract separately:

- set the correct `Content-Type`;
- set `Content-Length` or use chunked transfer deliberately;
- do not attach a JSON response schema and assume it applies;
- do not serialize a stream through a JSON schema;
- handle client aborts and stream errors without leaking partial internal data.

## Interaction with compression and caching

Compression happens after serialization. A compressed response is still the same JSON contract. Caching headers are part of the contract too: a versioned or user-specific response needs the right `Vary`, `Cache-Control` and privacy directives. That decision belongs with the route and `fastify-operations`, but the response schema must not imply that a shared cache is safe.

## Sources

- Fastify, *Validation and Serialization*, v5.12.8 docs, https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/ — accessed 2026-12-08.
- `fast-json-stringify` README, sections *Required*, *Missing fields*, *Specific use cases* and *Additional Properties*, https://github.com/fastify/fast-json-stringify — accessed 2026-12-08.
- Fastify, *Reply* (`serializer`, `send`), v5.12.8 docs, https://fastify.dev/docs/latest/Reference/Reply/ — accessed 2026-12-08.
- JSON Schema, *Draft 2020-12*, https://json-schema.org/draft/2020-12 — accessed 2026-12-08.
