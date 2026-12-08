# Schema policy

## When to load this reference

Load when deciding where a Fastify schema lives, which provider is authoritative, whether a value should be coerced, what happens to unknown fields, or how to express bounds without inventing a second validation layer. Load before writing new route schemas or changing a shared schema.

## One contract, three artifacts

| Artifact | Answers | Failure when it drifts |
|---|---|---|
| Request schema | What input is accepted | Handler receives data the schema never described |
| Response schema | What output is guaranteed | Fields leak, disappear or throw during serialization |
| OpenAPI document | What consumers are told | Clients code against a contract the server does not enforce |

The request schema, response schema and generated document must come from the same source of truth. A hand-maintained OpenAPI file beside a separate runtime schema is two contracts.

## Choosing the schema provider

| Provider | Good fit | Watch for |
|---|---|---|
| Raw JSON Schema | No extra dependency; the project already authors JSON Schema; schemas are shared with other tools | Repetitive TypeScript; easy to mistype a keyword or miss `required` |
| TypeBox | TypeScript-first types with a JSON Schema value; static types and runtime schema stay close | Version compatibility with the installed TypeBox and Fastify type provider; `.d.ts` inference depth |
| Zod / Valibot plus a converter | Validation is already Zod-based; one schema for forms, server and client | The converter must emit JSON Schema that Ajv and `fast-json-stringify` both support; not every refinement is representable |
| Generated from TypeScript | Large existing type model; generation is already part of the build | Generation can be lossy; decorators and class metadata do not automatically become JSON Schema |

Whichever is chosen, the compiled JSON Schema is what Fastify enforces. TypeScript types are erased. Confirm that the provider's output is accepted by both `ajv` and the serializer, not only by the type checker.

## Input locations

| Location | Use for | Notes |
|---|---|---|
| `params` | Path identifiers and slugs | Values are strings after percent-decoding; validate length, pattern and enum before use |
| `querystring` / `query` | Filters, pagination, search, flags | Everything arrives as a string or array of strings; coercion is the main hazard |
| `body` | JSON commands and representations | Validated only for `application/json` unless a `content` map is used |
| `headers` | API keys, content negotiation, idempotency keys | Node lowercases names; write header patterns in lowercase or case-insensitively |
| `response` | Every status the route can return | Keyed by status code, `2xx` or `default`; absent status means no serializer filtering |

A route that returns a file stream, HTML or plain text still has a contract. A response schema applies to JSON; declare the content type and do not pretend the JSON schema validates a binary stream.

## Unknown fields

Decide per object, not globally.

- **Reject:** `additionalProperties: false`. The request fails when an unknown key is present. Good for commands where a typo should be visible.
- **Strip:** `additionalProperties: false` plus Ajv `removeAdditional`. The request succeeds and the unknown key is removed. Good for tolerant ingestion, but the client never learns it sent a bad field.
- **Allow:** omit `additionalProperties` or set it `true`. Unknown keys pass through and may reach storage or logs. Use only with a documented reason.

Fastify 5's baseline sets `removeAdditional: true`, but that option only removes properties where the schema says `additionalProperties: false`. Setting it globally does not turn every object into a strict object. Verify the effective Ajv options rather than assuming.

For response objects, `additionalProperties: false` is a disclosure control: undeclared fields are not serialized. It does not make a missing declared field appear.

## Coercion

Fastify 5 compiles with `coerceTypes: 'array'` by default. This lets `?ids=1&ids=2` become an array and lets `"42"` become `42` for a numeric query schema. It also means:

- `""` can become `0` or `false` for a numeric or boolean field;
- `"false"` is not the boolean `false` unless the schema expects a boolean and Ajv can coerce it;
- `0` and `false` can be coerced to `null` through an `anyOf` that lists `null` first;
- duplicate query keys and array syntax depend on the query parser, not only the schema.

Decide per field. For a filter where an absent value means "no filter", use absence plus a default on the handler side. For a value where `0` is meaningful, validate the raw string with a pattern or disable coercion for that request part. Document the choice in the route or schema module.

## Bounds and keywords

Add the constraint that matches the business rule:

| Rule | Keyword |
|---|---|
| Identifier length | `minLength`, `maxLength` |
| Numeric range | `minimum`, `maximum`, `exclusiveMinimum`, `exclusiveMaximum` |
| Integer versus number | `type: 'integer'` versus `type: 'number'` |
| Allowed values | `enum` or `const` |
| Slug or code shape | `pattern` |
| Array size | `minItems`, `maxItems` |
| Uniqueness of array items | `uniqueItems` |
| Object shape variants | `oneOf` / `anyOf`, with a discriminator where possible |
| Date or email format | `format`, only if the format is registered in the installed Ajv |

`format` is not magic. Ajv does not validate every format by default; formats must be installed and configured. If a format is not registered, the schema may compile while the constraint does nothing.

## Shared schemas

- Register shared schemas once in a scope that every consumer can see. `addSchema` is encapsulated; a sibling plugin does not inherit it.
- Give each schema a stable, namespaced `$id`, for example `urn:app:error` or `https://schemas.example/error.json`. Two schemas with the same `$id` in one scope collide.
- Use `$ref` for genuine reuse: error envelope, pagination cursor, money, identifier, address. Do not build a schema directory for two routes.
- Version a shared schema when its meaning changes. Renaming a field under the same `$id` silently changes every route that references it.
- Add a startup assertion or test that compiles every route. A missing `$ref` should fail before the first request.

## Content types and body limits

- A body schema without `content` validates `application/json`. If a custom parser accepts `application/yaml`, `application/merge-patch+json` or a vendor type, either add a matching `content` entry or accept that the parsed body is unvalidated.
- `bodyLimit` is a server or route limit, not a schema constraint. A large legitimate upload needs an explicit limit decision.
- Multipart and text bodies need their own parser and their own validation story; a JSON schema does not describe a file part.

## Review checklist

- [ ] Every route has request schemas for the locations it reads.
- [ ] Every JSON response status has a response schema or an explicit exception.
- [ ] `required`, bounds, enums and patterns express the real rules.
- [ ] Unknown-field behavior is decided per object and tested.
- [ ] Coercion is intentional for every numeric, boolean and array field.
- [ ] Shared schemas have unique `$id`s and a visible registration scope.
- [ ] The schema provider and Ajv options are recorded, not assumed.
- [ ] The OpenAPI document is generated from the same schemas.

## Sources

- Fastify, *Validation and Serialization*, v5.12.8 docs, https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/ — accessed 2026-12-08.
- Fastify, *Routes* and *Factory* (`ajv`, `bodyLimit`), v5.12.8 docs, https://fastify.dev/docs/latest/Reference/Routes/ and https://fastify.dev/docs/latest/Reference/Server/ — accessed 2026-12-08.
- Ajv, *Coercion*, https://ajv.js.org/coercion.html; *Options*, https://ajv.js.org/options.html — accessed 2026-12-08.
- JSON Schema, *Draft 2020-12 validation keywords*, https://json-schema.org/draft/2020-12 — accessed 2026-12-08.
