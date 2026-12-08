# Contract sources

## When to load this reference

Load when checking the exact Fastify, Ajv, serializer or OpenAPI behavior behind a claim, recording evidence for a review, or deciding whether a statement is documented, observed in the installed version, or merely assumed.

## What counts as evidence

1. The installed package version and its own documentation for that version.
2. A test or reproduction run against the installed version.
3. The normative specification for the format (JSON Schema, OpenAPI, HTTP).
4. A dated page from the framework documentation, clearly labeled as the version it documents.

A remembered default, a blog post, or a generated file from another project is not evidence. Fastify 5 and Fastify 6 differ in content-type and validation behavior; plugin majors differ with the framework major.

## Source register

| Source | Supports in this skill | Version or date | Checked |
|---|---|---|---|
| [Fastify: Validation and Serialization](https://fastify.dev/docs/latest/Reference/Validation-and-Serialization/) | Ajv baseline, `content` map, coercion, shared schemas, serializer, error handling | v5.12.8 docs | 2026-12-08 |
| [Fastify: Routes](https://fastify.dev/docs/latest/Reference/Routes/) | Schema locations, content type, route options, version constraints, `Accept-Version` | v5.12.8 docs | 2026-12-08 |
| [Fastify: Factory](https://fastify.dev/docs/latest/Reference/Server/) | `ajv`, `serializerOpts`, `bodyLimit`, `schemaController`, `setValidatorCompiler` | v5.12.8 docs | 2026-12-08 |
| [Fastify: Type Providers](https://fastify.dev/docs/latest/Reference/Type-Providers/) | TypeBox and other provider integration | v5.12.8 docs | 2026-12-08 |
| [Ajv: Coercion](https://ajv.js.org/coercion.html) | Coercion rules and `anyOf`/nullable behavior | Ajv v8 in Fastify 5 | 2026-12-08 |
| [Ajv: Options](https://ajv.js.org/options.html) | `coerceTypes`, `removeAdditional`, `useDefaults`, `allErrors`, `strict` | Ajv v8 | 2026-12-08 |
| [`fast-json-stringify`](https://github.com/fastify/fast-json-stringify) | Declared-property output, `required`, missing fields, `Date`, `BigInt`, additional properties | README as published | 2026-12-08 |
| [`@fastify/swagger`](https://github.com/fastify/fastify-swagger) | Generation, `transform`, `hide`, compatibility table | 9.x for Fastify 5 | 2026-12-08 |
| [`@fastify/swagger-ui`](https://github.com/fastify/fastify-swagger-ui) | UI route, `transformSpecification`, exposure controls | 5.x for Fastify 5 | 2026-12-08 |
| [JSON Schema Draft 2020-12](https://json-schema.org/draft/2020-12) | Keywords, `$id`, `$ref`, validation semantics | Specification | 2026-12-08 |
| [OpenAPI Specification](https://spec.openapis.org/oas/latest.html) | Document structure, operation metadata, security schemes | Living specification | 2026-12-08 |

## Version statements used in this skill

- **Fastify 5.12.8 is the orientation point.** The documented baseline for validation is Ajv v8; the serializer is `fast-json-stringify`. The project's installed version controls the behavior.
- **Fastify 5's Ajv baseline is `coerceTypes: 'array'`, `useDefaults: true`, `removeAdditional: true`, `allErrors: false`.** These are framework defaults, not universal JSON Schema defaults. `allErrors: false` is a deliberate denial-of-service mitigation.
- **`removeAdditional: true` only applies where the schema declares `additionalProperties: false`.** It is not a global strict mode.
- **Validation is attempted for `application/json` only unless the body schema declares a `content` map.** A parser that accepts more types than the map covers can parse unvalidated input.
- **Header names are lowercased by Node.** Fastify normalizes ordinary header names in a `headers` schema; regex-based `patternProperties` and `propertyNames.pattern` must account for lowercase.
- **A missing optional response property is omitted; a missing `required` property throws during serialization.** This is `fast-json-stringify` behavior, not a validation result.
- **`@fastify/swagger` 9.x targets Fastify 5; the UI package 5.x targets that combination.** Verify peer dependencies for the installed versions.
- **Fastify 5 route versioning uses `constraints.version` and `Accept-Version`.** Requests without the header do not match a versioned route; send an appropriate `Vary` header when caching.
- **Fastify 6 was pre-release at the time of writing and changes content-type and validation behavior.** Do not apply this skill's v5 defaults to v6 without confirming the installed documentation.

## How to use a source in a review

1. Name the behavior at stake, for example "optional response fields are omitted".
2. Cite the document and the installed version, not a paraphrase from another project.
3. Show the project evidence: a test, a request/response pair, a generated document diff.
4. If the source and observed behavior disagree, report both and treat the installed behavior as the working constraint pending an upgrade decision.
5. Mark any claim about a version you did not run as unverified.

## What this reference does not source

- Resource design, pagination and error semantics: `api-design` / `api-design-rest`.
- Plugin scoping and hook order: `fastify-architecture`.
- Logging, shutdown and operational limits: `fastify-operations`.
- Authentication protocol and authorization policy: `authentication` / `authentication-authorization`.
- Database constraints and transactions: `database` / `database-transactions`.
- Client SDK generation and consumer compatibility testing: `testing-contract` and the project's own toolchain.

## Maintenance note

Re-check this register when Fastify changes major, when the installed Ajv or serializer major changes, when `@fastify/swagger` changes its peer range, or when the project adopts a different schema provider. Update the date and the installed version; do not update a behavior claim from memory.

## Sources

- Fastify, *Validation and Serialization*, *Routes*, *Factory* and *Type Providers*, v5.12.8 docs, https://fastify.dev/docs/latest/ — accessed 2026-12-08.
- Ajv, *Coercion* and *Options*, https://ajv.js.org/ — accessed 2026-12-08.
- `fast-json-stringify`, https://github.com/fastify/fast-json-stringify — accessed 2026-12-08.
- `@fastify/swagger` and `@fastify/swagger-ui`, https://github.com/fastify/fastify-swagger and https://github.com/fastify/fastify-swagger-ui — accessed 2026-12-08.
- JSON Schema, *Draft 2020-12*, https://json-schema.org/draft/2020-12 — accessed 2026-12-08.
- OpenAPI Initiative, *OpenAPI Specification*, https://spec.openapis.org/oas/latest.html — accessed 2026-12-08.
