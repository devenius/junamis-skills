# Contracts and serialization

## When to load this reference

Load when input is being accepted or rejected unexpectedly, an output field disappears or leaks, shared schemas are being designed, or OpenAPI and versioning must stay aligned with runtime validation.

## Two compilers, one schema

Fastify uses two dependencies:

- **Ajv v8** compiles request schemas for `body`, `querystring`/`query`, `params` and `headers`.
- **fast-json-stringify** compiles response schemas per status code.

Both are configured on the instance or per route. A schema is application code: it is compiled with `new Function()`, so never accept a user-supplied schema as configuration.

Request validation runs only for `application/json` unless the body schema uses `content` to enumerate content types. Custom parsers that accept more types than the `content` map covers create an unvalidated gap.

## Baseline Ajv behavior to review

Fastify's documented baseline includes:

| Option | Effect | Risk |
|---|---|---|
| `coerceTypes: 'array'` | Converts `"1"` to `1` and single values to arrays | Hides type confusion; `anyOf` with nullable primitives can coerce `0`/`false` to `null` |
| `useDefaults: true` | Fills missing properties from defaults | A missing value becomes a silent default |
| `removeAdditional: true` | Drops properties not allowed by the schema | Typos disappear instead of failing |
| `allErrors: false` | Stops at the first error | Cheaper, but less complete error detail |

Decide per parameter type. Many teams disable coercion for bodies while keeping it for query strings. Override with `ajv.customOptions` or `setValidatorCompiler`, and test the chosen behavior rather than assuming strictness.

## Route schema shape

```js
const schema = {
  params: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } },
  querystring: { type: 'object', properties: { expand: { type: 'boolean' } } },
  body: {
    type: 'object',
    required: ['name'],
    additionalProperties: false,
    properties: { name: { type: 'string', minLength: 1 } }
  },
  response: {
    200: {
      type: 'object',
      required: ['id', 'name'],
      properties: { id: { type: 'string' }, name: { type: 'string' } }
    },
    404: { type: 'object', properties: { message: { type: 'string' } } }
  }
}
```

Patterns worth enforcing:

- `additionalProperties: false` on bodies where unknown fields are a mistake.
- Response schemas for every public status, including errors.
- `required` on response fields the client may rely on.
- `'2xx'` or `default` only when the same shape genuinely applies.
- Header schemas use lowercase names because Node lowercases headers; regex patterns must match lowercase.

## Serialization behavior

- With a response schema, fast-json-stringify emits only declared fields. This prevents accidental disclosure but also silently drops fields added later.
- Without a response schema, the handler's object is serialized as-is. Convenient, and a data-leak risk.
- A response schema is selected by status code; `default` covers undeclared statuses.
- `preSerialization` is skipped for strings, buffers, streams and `null`.
- `onSend` can change the serialized payload; validate the final bytes if a proxy or signature depends on them.
- Content-type-specific response schemas exist; use them only when the API truly negotiates.

## Shared schemas

- `addSchema` registers a schema by `$id`; `$ref` resolves within the same schema, to `#/definitions/...`, or to a shared `$id`.
- `addSchema` is encapsulated: a child sees ancestor schemas, a parent does not see child schemas.
- If a custom validator is installed, add schemas to that validator instead; Fastify's `addSchema` will not configure it.
- Keep IDs stable and versioned. Renaming a `$id` is a breaking change for every `$ref`.

## Errors

- Validation errors carry `statusCode: 400` and a `validation` array plus `validationContext`.
- The default response includes validation detail and can expose schema internals. Add `setErrorHandler` to normalize if that matters.
- `attachValidation: true` puts the error on `request.validationError` so the handler can respond itself.
- `schemaErrorFormatter` changes the message text for Ajv-shaped errors; other validators need their own formatting.
- Do not enable Ajv `allErrors` globally without considering the denial-of-service cost of reporting every error on a large payload.

## OpenAPI and versioning

- Generate OpenAPI from the same route schemas that validate at runtime; a separate hand-written document drifts.
- Response schemas feed the document and the serializer. If they disagree with the handler, clients see the schema's shape.
- Version the API through route prefixes or a version constraint strategy, and state which one is authoritative.
- Deprecate fields by keeping them in the response schema until clients migrate; removing a field from the schema removes it from the response immediately.
- Contract tests should assert status, content type and the presence or absence of fields, not an entire internal object.

## Review checklist

- [ ] Every public route has request schemas for the parts it reads.
- [ ] Every public status has a response schema, including errors.
- [ ] Ajv coercion and `removeAdditional` are deliberate and tested.
- [ ] Shared `$id`s are stable and scoped where intended.
- [ ] Validation errors are normalized if they expose internals.
- [ ] OpenAPI is generated from the runtime schemas.
- [ ] A schema-negative test exists for each changed contract.

## Sources

- Fastify 5.12.8, *Validation and Serialization* (accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/
- Fastify 5.12.8, *Server* (`ajv`, `serializerOpts`, `schemaErrorFormatter`; accessed 2026-12-08): https://fastify.dev/docs/latest/Reference/Server/
- Ajv v8 documentation, *Coercion* (accessed 2026-12-08): https://ajv.js.org/coercion.html
- fast-json-stringify documentation (accessed 2026-12-08): https://github.com/fastify/fast-json-stringify

Checked 2026-12-08. Fastify 6 changes content-type and validation behavior; confirm the installed major.
