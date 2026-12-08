# Contracts, versions and generation

## When to load this reference

Load when the API has a machine-readable contract, when versioning and deprecation must be documented, or when deciding what is generated and what is hand-written.

## The contract is the source of truth

- Read the contract at a named revision, not from memory or a rendered page.
- An OpenAPI document is itself a data structure. Validate it before using it as documentation input.
- JSON Schema is the vocabulary; the OpenAPI document chooses a dialect. OpenAPI 3.1 aligns with JSON Schema 2020-12 and allows `$schema` and `jsonSchemaDialect`. Older 3.0 documents use a modified subset, so do not assume 2020-12 keywords are available in 3.0.
- Check for `nullable`, `example` versus `examples`, `exclusiveMinimum` forms and `$ref` sibling behavior, which differ between OAS versions.

## OpenAPI accuracy checklist

- `openapi` version matches the tooling that consumes it.
- `info.title`, `info.version` and `info.description` are meaningful and current.
- `servers` list real environments; no internal hostnames in a published document.
- Every operation has an `operationId`, a summary, a description and tags.
- Security schemes are defined and applied at the right level; public operations state `security: []`.
- Parameters declare `required`, `schema` and examples; defaults are real defaults.
- Every response has a description and a schema; error responses are not an afterthought.
- Reusable components are referenced, not copy-pasted.
- Enums and formats are documented, including what happens on unknown values.
- Deprecated operations and fields carry `deprecated: true` and a link to the replacement.

## Versioning statement

Document all of the following explicitly:

- The version scheme (URL path, header, media type, or query) and how a client selects a version.
- The compatibility promise: what may change without a major version.
- The support window: how long old versions receive fixes.
- How breaking changes are announced and how much notice is given.
- Where the changelog and migration guides live.

Tie the statement to Semantic Versioning and the changelog. Do not promise more compatibility than the team has agreed to or than the tests prove.

## Deprecation and sunset

- Mark the operation or field deprecated in the contract and in the reference.
- Name the replacement and link the migration guide.
- Give a deprecation date and a sunset date; use the `Deprecation` response header (RFC 9745) and `Sunset` header (RFC 8594) when the API can send them.
- Use the `deprecation` link relation to point at the policy and migration documentation.
- Keep the old behavior working until sunset unless an incident forces earlier removal, and say so if it does.
- Remove the entry only after the sunset date, then keep a redirect or tombstone entry.

## Changelog and migration

Follow Keep a Changelog's categories: Added, Changed, Deprecated, Removed, Fixed, Security. One dated entry per release, newest first, with a link to the diff or release. Separate user-visible API changes from internal chores. For a breaking change, write a migration section: what changed, who is affected, the old and new call, and how to verify the upgrade.

## Generated versus hand-written

| Generate | Hand-write |
|---|---|
| Operation list, paths, parameters, schemas, status codes | First-call quickstart and end-to-end task |
| Enum values, formats, required flags | Auth flows, scopes and token lifecycle |
| Server URLs, security scheme names | Retry, backoff, pagination and idempotency strategy |
| Sample response from a schema or recorded fixture | Compatibility promise, deprecation and migration |

Rules for generated regions:

- Record the generator name and version in the repository.
- Never edit generated output by hand; fix the source and regenerate.
- Fail CI when committed output differs from fresh generation.
- Review generator upgrades as a documentation change, because output shape changes.

## Docs-as-code validation

Aim for these checks in CI, adapted to the project's installed tools:

1. Contract lint (style and correctness rules).
2. Contract schema validation.
3. Example validation: execute requests against a sandbox or validate payloads against the schema.
4. Sample-response check: documented responses validate against their schemas.
5. Markdown lint and prose style.
6. Link check, including anchors.
7. Secret scan over examples and fixtures.
8. Generated-output freshness check.

Report the exact commands and results. A check that was skipped is not a pass.

## Sources

- OpenAPI Specification 3.1.2 and 3.2.1, https://spec.openapis.org/oas/ , checked 2026-12-08.
- JSON Schema, https://json-schema.org/ specification page, checked 2026-12-08; current specification 2020-12.
- Keep a Changelog 1.1.0, https://keepachangelog.com/en/1.1.0/ , checked 2026-12-08.
- Semantic Versioning 2.0.0, https://semver.org/spec/v2.0.0.html , checked 2026-12-08.
- RFC 9745, The Deprecation HTTP Response Header Field, https://www.rfc-editor.org/rfc/rfc9745.html , March 2025, checked 2026-12-08.
- RFC 8594, The Sunset HTTP Header Field, https://www.rfc-editor.org/info/rfc8594 , May 2019, checked 2026-12-08.
