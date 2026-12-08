# Contract failure modes

## When to load this reference

Load when a Fastify route accepts input it should reject, rejects input it should accept, returns a field that is missing or unexpected, fails at startup because of a schema reference, or produces documentation that does not match runtime behavior. Load during diagnosis before changing Ajv options or removing a schema.

## Triage order

Check in this order; each step assumes the previous one is sound.

| Order | Check | Evidence |
|---|---|---|
| 1 | Is the route using the schema you think it is? | `app.printRoutes()`, route options, plugin scope |
| 2 | Does the server compile all schemas at startup? | Startup logs, `app.ready()`, tests |
| 3 | Is the request reaching validation with the expected content type? | `Content-Type`, custom parsers, `content` map |
| 4 | Is Ajv coercion or `removeAdditional` changing the value? | Log the validated value with redaction, not the raw secret |
| 5 | Is the response serializer using the schema for that status? | Status code, `schema.response` keys, `reply.serializer` |
| 6 | Is the generated document built from the same schema? | `app.swagger()`, transform, baseline diff |

## Input is accepted when it should be rejected

| Cause | Confirmation | Recovery |
|---|---|---|
| No schema for that location | Route has no `body`, `querystring`, `params` or `headers` schema | Add the schema at the route |
| Wrong content type | Parser accepts the type but body schema has no `content` entry | Add the entry or use a catch-all body schema |
| `additionalProperties` omitted | Unknown key reaches the handler | Set `false` and test the unknown-field case |
| `removeAdditional` strips before the handler | No error, field absent from `request.body` | Decide strip versus reject; do not rely on a global option |
| Type coercion makes an invalid value valid | `"0"`, `""` or `"false"` becomes an accepted value | Add a pattern or disable coercion for that part |
| `required` missing at the object level | A field is optional by accident | Add `required` and a negative test |
| Constraint keyword unsupported | Schema compiles but rule does nothing | Check Ajv strict mode and installed formats/plugins |
| Custom validator returns `undefined` | Validation passes without a result | Return `{ value }` or `{ error }`; never throw from a sync compiler |

## Input is rejected when it should be accepted

- A `headers` schema lists `X-Api-Key` but a pattern uses uppercase against lowercased header names. Fastify normalizes ordinary header names, not arbitrary regex case.
- A nullable primitive is expressed as `anyOf: [{ type: 'null' }, { type: 'number' }]` and the value `0` is coerced to `null`. Use `{ type: 'number', nullable: true }`.
- A number is declared `type: 'number'` but the query parser supplies an array for repeated keys.
- `additionalProperties: false` is set on a query schema and a legitimate tracking parameter is rejected.
- A shared schema was registered in a sibling plugin scope and is invisible to the route.
- A custom `validatorCompiler` expects a different schema shape than the route supplies.

## Response field defects

| Symptom | Likely cause | Recovery |
|---|---|---|
| Field absent from JSON | Optional field missing in the handler, or not declared in the response schema | Declare it and assert the handler supplies it |
| Route returns 500 after a successful handler | Declared `required` field is missing at serialization | Make it optional, supply a default, or fix the handler |
| Internal field appears | No response schema, or `additionalProperties` not restricted | Add a response schema with `additionalProperties: false` |
| Number becomes a string | Schema declares `string`; serializer follows the schema | Align the schema and the domain type |
| Date format differs from docs | A `Date` object serializes as full ISO timestamp | Return a formatted string or document the timestamp |
| Big integer loses precision | Client parses a large `BigInt`-derived integer as a JS number | Use a string identifier in the contract |
| Wrong error shape | Only success statuses have schemas | Add `default` or exact error statuses |

A serializer that throws is not a validation failure. The request already passed validation; the defect is between the handler and the declared output.

## Startup and shared-schema defects

- `$ref` cannot be resolved: the `$id` is misspelled, registered in another scope, or compiled before it is added.
- Two schemas share an `$id`: the later registration collides or silently shadows the earlier one.
- A schema is registered inside a plugin that is not an ancestor of the route, so the route cannot see it.
- A custom Ajv instance bypasses `addSchema`; schemas must be added to that validator instead.
- A schema provider emits draft-07 while the validator expects another draft, or emits keywords the serializer does not understand.
- A response schema uses a `$ref` that exists for validation but not in the serializer's registry.

Add a startup test that calls `app.ready()` with every route registered. A schema problem should fail the build, not the first production request.

## Error-contract defects

- The default Fastify validation payload includes a human-readable message derived from the schema. If the public contract requires a stable code, set `schemaErrorFormatter` and a custom error handler.
- Returning the raw `error.validation` array exposes keyword names and property paths. That may be acceptable for an internal API and unacceptable for a public one.
- `attachValidation: true` moves the error into the handler. The handler must still return the documented status and shape; otherwise the error becomes a 200 with an error body.
- A custom error handler that ignores `error.statusCode` turns a 400 into a 500.
- Localized validation messages require a locale decision and a formatter; they are not produced by the schema.
- Logging the raw body to diagnose a validation failure can capture credentials and personal data. Redact first.

## OpenAPI drift defects

- The document is generated before routes are registered; call `app.ready()` first.
- A transform rewrites the schema for documentation but not for runtime validation.
- A route is hidden in the UI but still present in the JSON document, or vice versa.
- Version constraints filter routes in the document but not in the running router.
- `security` metadata names a scheme that no hook enforces.
- The UI is exposed on a public origin and leaks internal paths or examples.

## Stop conditions

Stop and report a blocker when:

- the installed Fastify major or schema provider cannot be established;
- the route's behavior depends on a plugin or decorator outside the inspected scope;
- a client contract cannot be inspected and the change is potentially breaking;
- the only available fix is to remove response schemas or globally disable validation;
- reproducing the defect requires production credentials or production data.

State what was observed, what was changed, which cases were tested and which remain unverified. Do not claim a serialization or compatibility fix without a response-body assertion.

## Sources

- Fastify, *Validation and Serialization*, v5.12.8 docs, https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/ — accessed 2026-12-08.
- Fastify, *Routes* (headers, content type, version constraints), v5.12.8 docs, https://fastify.dev/docs/latest/Reference/Routes/ — accessed 2026-12-08.
- `fast-json-stringify` README, *Required* and *Missing fields*, https://github.com/fastify/fast-json-stringify — accessed 2026-12-08.
- Ajv, *Coercion* and *Options*, https://ajv.js.org/coercion.html and https://ajv.js.org/options.html — accessed 2026-12-08.
