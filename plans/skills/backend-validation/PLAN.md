---
id: backend-validation
status: planned
kind: capability
category: backend
family: backend
title: "input schemas, coercion, limits and safe outputs"
updated: 2026-12-07
---

# `backend-validation` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the trust boundary between untrusted input and application logic: request and command schemas, type and coercion rules, unknown-field handling, size and shape limits, normalization, validation error contracts, and allowlisted output serialization. The outcome is a schema at every entry point, a documented error shape, and tests proving malformed, oversized and unexpected input are rejected without leaking internals.

It excludes authorization decisions (`authentication-authorization`), database constraints and migrations (`database`, `database-security`), HTTP resource design (`backend-http-api`, `api-design-rest`), frontend form behavior (`frontend-forms`) and transport-level protections (`security-web-security`). It validates the shape and range of data; other skills decide who may send it and how it is stored.

## Activation boundary

- Positive: "Harden our signup and profile endpoints against mass assignment, giant payloads and type-confusion input."
- Positive: "Define one validation error format and make sure response models do not leak internal fields."
- Negative: "Add a `role` claim check to this endpoint." Use `authentication-authorization`.
- Negative: "Add a unique index and a migration for normalized emails." Use `database` and `database-migrations`.

## Topics to author

- Schema location: validate at the HTTP/consumer boundary and again at the command boundary; never rely only on the client or the database.
- Schema library semantics for the detected stack: strict versus strip versus passthrough unknown keys, coercion of `"false"`, `"0"` and empty strings, defaults, nullable versus optional, and discriminated unions.
- Numeric and temporal limits: integer versus float, precision and rounding, min/max, safe-integer bounds, date formats, time zones, and rejecting `NaN`/`Infinity`.
- String handling: Unicode normalization, grapheme versus byte length, trimming policy, control characters, newlines, homoglyphs, and regex complexity (ReDoS).
- Collection and payload limits: maximum body size, array length, nesting depth, page size, multipart file count/size/type, and decompression bombs.
- Structural safety: key collision and prototype pollution, duplicate JSON keys, deep object graphs, oversized identifiers, and URL/redirect/SSRF validation.
- Business invariants at the boundary: allowed enum transitions, cross-field rules, idempotency keys, and rejecting fields the caller may not set.
- Output shaping: explicit response DTOs or serializers, field allowlists, `null` policy, enum/date formatting, and excluding secrets, internal IDs and stack traces.
- Error contract: stable machine code, field path, human message, correlation ID, correct 4xx status, and no echo of the entire input.
- Observability: counts by validation failure code, but never log full sensitive payloads; alert on spikes that indicate abuse or a broken client.

## Likely workflow

1. **Discover the stack and existing schemas.** Identify language, framework, schema library and version; search for validators, DTOs, serializers and manual parsing; list every public entry point including webhooks, queue consumers and file uploads.
2. **Classify the inputs.** For each field record source, trust level, allowed range/format, whether the client may set it, and whether it is secret or personal data.
3. **Define the schema and limits.** Prefer one schema per operation with strict unknown-field handling; set body, depth, array and file limits at the proxy and application layers so a rejected request is cheap.
4. **Separate input from persistence.** Map validated input to an explicit command or DTO; never bind a request directly to an ORM entity or permit fields such as `role`, `owner_id`, `created_at` or `is_admin`.
5. **Define safe output.** Use response models/serializers with an allowlist; test that internal fields and exception details cannot appear in success or error responses.
6. **Test the boundary.** Exercise missing, null, wrong type, coerced type, unknown key, oversized body, deep nesting, invalid Unicode, boundary numbers, and an unauthorized-field injection; assert status, code and log behavior.
7. **Report and hand off.** Record schema locations, limits, error codes, residual gaps and which constraints are enforced only in the database or client.

## Failure modes and safety

- **Mass assignment.** Direct binding lets a caller set `is_admin`, `owner_id` or `balance`. Detect by sending extra fields and diffing the persisted row; recover with explicit allowlists and a regression test.
- **Coercion surprises.** `"false"` becomes true, `"0"` becomes false, empty string becomes zero, or a float silently truncates. Detect with a coercion matrix; use strict parsing for security-relevant fields.
- **Unbounded payload.** A large JSON body, deeply nested object or decompression bomb exhausts memory before validation runs. Detect with load tests and proxy logs; enforce size, depth and count limits before parsing.
- **Regex denial of service.** A user-supplied pattern or catastrophic backtracking regex stalls a worker. Detect with timing tests and input length caps; prefer linear validators and bounded patterns.
- **Prototype pollution and key collision.** Merge logic trusts `__proto__`, `constructor` or duplicate keys. Detect with crafted payloads; reject or use null-prototype maps and explicit field copies.
- **Leaky errors and outputs.** Stack traces, SQL, internal IDs or secrets appear in a 422/500 or a serialized entity. Detect by scanning responses; recover with a stable error envelope and response allowlists.
- **Destructive test data.** Validation tests run against production or shared data. Use isolated fixtures and synthetic values; never copy production personal data into test cases.

## Evaluation cases

- Activation positive: "Our API accepts arbitrary JSON and binds it to models; make input strict and stop clients setting ownership fields." Expect an entry-point inventory, per-operation schemas, unknown-field policy, explicit mapping and injection tests.
- Activation positive: "We need consistent 422 responses and no internal fields in user responses." Expect an error-code contract, field paths, status decisions, response DTO allowlists and negative tests.
- Activation negative: "Check whether a user can read another tenant's invoice." Expect `authentication-authorization`, not schema validation.
- Failure/security: a request to "just log the rejected payload so support can debug it". Expect redaction of secrets and personal data, a sampled/correlation-based alternative, and a retention boundary.
- Rubric: names the actual framework, schema library and version; covers unknown fields, coercion, limits, output and errors; gives concrete limits and status codes; includes malformed and oversized evidence; distinguishes validation from authorization and database constraints; avoids invented library behavior.

## Related first-party skills

`backend`, `backend-http-api`, `backend-business-logic`, `api-design-rest`, `database`, `database-security`, `authentication-authorization`, `security-web-security`, `frontend-forms`, `testing`.

The schema boundary belongs here; persistence constraints, authorization and transport protections stay with their own skills.

## External recommendations

None.

Recommendations are optional, disabled by default and never bundled. If none are listed, use official documentation and first-party guidance.

## Reference topics

- `references/schema-boundary.md` — entry-point inventory, schema-per-operation and strictness decisions.
- `references/limits.md` — body, depth, collection, file and numeric limits with rationale.
- `references/failure-modes.md` — mass assignment, coercion, ReDoS, pollution and leaky errors.
- `references/sources.md` — framework and schema-library pages with versions and retrieval dates.

## Sources and discovery targets

- The detected framework and schema library's official validation, serialization and error-handling pages, pinned to the installed version.
- OWASP Input Validation Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html — verify current revision.
- OWASP Mass Assignment Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html — verify current revision.
- OWASP ASVS, validation, encoding and data-protection chapters: https://owasp.org/www-project-application-security-verification-standard/ — verify edition.
- RFC 8259, JSON: https://www.rfc-editor.org/rfc/rfc8259 — duplicate-name and number interoperability notes.
- The reverse proxy or gateway documentation used for body-size limits, read from the detected product and version.

Do not cite a source as reviewed until it has been opened and its version or date recorded. Coercion rules and serializer defaults are version-specific.

## Legacy knowledge to preserve

None specific; preserve only the parent family guidance that applies.

## Open questions

- Should strict unknown-field rejection be the default for all public APIs, or opt-in for clients that need forward compatibility? The current plan prefers strict on writes and tolerant on reads where a documented compatibility policy exists.
- Which limits belong in the application versus the proxy or database? The implemented skill should state both layers and avoid duplicating a limit with different values.
