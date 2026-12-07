# Validation schema boundary

## When to load this reference

Load when deciding where validation lives, writing a schema per operation, choosing strictness or coercion, mapping input to a command, or shaping the response. Load `limits.md` for caps and `failure-modes.md` when a boundary is already bypassed.

## Entry-point inventory

| Entry point | Sources | Validate before |
|---|---|---|
| HTTP JSON | Body, query, path, headers, cookies | Auth where the schema needs a principal, else immediately at the route |
| HTML/form | `application/x-www-form-urlencoded`, multipart | File storage and any database write |
| Webhook | Raw body, signature headers, event ID | Signature check, then parse; dedupe after validation |
| Queue, job or CLI | Message/body, arguments, environment | Handler dispatch and side effects |
| GraphQL/RPC or internal service | Variables/fields, RPC payload, headers | Resolver, method body or receiving boundary |
| File import | CSV/JSON/archive, filename, content type | Parsing nested content and persisting rows |

List every entry point with its schema name. A route validator does not protect a queue consumer, webhook replay or internal caller that trusts the same shape.

## Where to validate

The **transport boundary** rejects malformed JSON, wrong media type, oversized body and invalid encoding; it knows HTTP but not the domain. The **command boundary** validates the typed command again, including cross-field rules and writable fields, protecting non-HTTP callers. **Persistence constraints** (unique, foreign key, check, length) are the final integrity guarantee, not the user-facing validation. The **output boundary** names every exposed field; never serialize the entity.

## One schema per operation

| Operation | Schema shape | Do not reuse |
|---|---|---|
| Create | Required fields, server-derived fields absent or forbidden | The update schema |
| Full replace (`PUT`) | All replaceable fields, explicit clears | The patch schema |
| Partial update (`PATCH`) | All optional, at least one known field, explicit `null` semantics | The create schema |
| Read/filter | Allowlisted filter and sort fields, bounded values | The write schema |
| Internal command | Domain types, no transport-only fields | The HTTP request schema |

```text
// Pseudocode: separate schemas, shared primitives
CreateInvoice = strict({ customerId: uuid, lines: array(Line, 1, 100),
                         note: optional(string(max 1000)) })
// no id, ownerId, status, total or createdAt
UpdateInvoice = strict({ note: optional(nullable(string(max 1000))),
                         lines: optional(array(Line, 1, 100)) })
  .refine(atLeastOneKeyPresent)
```

A single permissive model with conditionals becomes unmaintainable and hides which fields a caller may set. Share field primitives, not whole operation schemas.

## Strictness policy

| Surface | Default | Reason |
|---|---|---|
| Public write | Reject unknown keys | Typos and probing are visible; no silent data loss |
| Public read/query | Reject unknown parameters, or ignore a documented set | Prevents filter injection and ambiguous behaviour |
| Patch | Reject unknown keys; require at least one | Stops empty or accidental writes |
| Webhook | Versioned schema; tolerate documented additive fields | Producer compatibility, but reject structural changes |
| Internal call or import | Strict where both sides deploy together; explicit mapping for imported data | Defense in depth; source data is untrusted too |

`passthrough` is never a safe default for a public write. `strip` can hide a client bug and silently drop a field; use it only for a documented compatibility case. Choose `strict` plus a clear error so the client learns the contract.

## Coercion rules

| Input | Naive behaviour | Required behaviour |
|---|---|---|
| `"false"` / `"true"` | Truthy strings | Explicit boolean parser; reject other spellings |
| `"0"` / `"1"` | Truthy/falsy confusion | Parse only in numeric or documented flag fields |
| `""` | `0`, `false` or missing | Per-field decision; reject or preserve as empty string |
| `null` | Zero/empty/absent | Separate nullable from optional |
| Scalar vs `["x"]` | Silent unwrap or stringify | Reject unless the field is a list |
| `1.0` as integer | Truncation or acceptance | Require an integer token; reject fraction |
| `NaN`/`Infinity` | Numeric in some runtimes | Reject; JSON has no such values |
| Duplicate key | Last one wins | Strict parser rejects, or normalize before validation |

JSON has real types; query, path, header and form values are strings and need explicit parsing.

## Defaults, null and absence

- A **default** applies only when the key is absent. An invalid value must fail, not fall back to the default.
- **Optional** means the key may be absent; **nullable** means the key is present with `null`. Model both explicitly.
- A default must never grant privilege, ownership, a role, a price or a status transition.
- Do not use `null` to mean "unchanged" in a patch; use absence. If `null` clears a field, document it and enforce it per field.
- Server-derived fields (`id`, `owner_id`, `tenant_id`, `created_at`, `version`) are never accepted from the client, even when the schema could express them.

## Cross-field rules and unions

- Put cross-field rules in the command schema: start before end, currency matches amount, quantity matches line total, mutually exclusive options.
- Use a discriminated union for variant payloads and validate each branch strictly; do not validate the union of all possible fields. Reject an unknown discriminator rather than falling through to a permissive branch.
- Keep business-state transitions (allowed status changes) in `backend-business-logic`; reject a caller-supplied status here.

## Input-to-command mapping

```text
// Pseudocode: explicit copy, never bind request to entity
input = CreateInvoice.parse(body)          // strict; throws on unknown
command = {
  customerId: input.customerId,
  lines: input.lines.map(l => ({ sku: l.sku, quantity: l.quantity })),
  ownerId: principal.tenantId,             // server-derived
  status: "draft"                          // server-derived
}
```

Never pass `req.body`, a `Map` of all fields, or a spread of the parsed object into an ORM `create`. A spread silently forwards new fields added by a future client or attacker.

## Output shaping

| Approach | Safety | Rule |
|---|---|---|
| Entity, `toJSON()` or row spread | Unsafe | Never expose; new columns leak without review |
| Explicit response DTO | Preferred | Name every field; test the key set |
| Allowlist serializer with per-role views | Preferred for complex models | One view per audience; no wildcard expansion |

Define null policy, enum and date formatting, ID representation and money format once. Exclude password hashes, tokens, internal flags, soft-delete markers and raw storage keys. Test by recursively scanning response keys against a denylist and validating responses against the contract schema.

## Error contract

Use one shape across schema failures, framework parse errors and limit rejections.

```json
{ "type": "https://api.example.com/problems/validation", "title": "Request validation failed",
  "status": 422, "code": "validation_failed", "trace_id": "01J...",
  "errors": [{ "pointer": "/lines/0/quantity", "code": "min", "detail": "must be at least 1" }] }
```

| Failure | Status | Code family |
|---|---|---|
| Malformed JSON, bad encoding, invalid cursor | `400` | `malformed_request` |
| Body or file too large | `413` | `payload_too_large` |
| Unsupported media type | `415` | `unsupported_media_type` |
| Unknown field, wrong type, range or cross-field failure | `422` | `validation_failed` |
| Failed precondition or concurrent state | `409`/`412` | Not validation; use the HTTP skill |

Use JSON Pointer or a documented dot path for the field, a stable machine code, and a short human message. Do not echo the submitted value when it may be secret or personal. Do not expose schema internals, stack traces or SQL. Return all safe field errors when useful, but cap the count so a hostile payload cannot amplify the response.

## Checklist

- Every entry point has a named schema and an owner.
- Create, update and patch schemas are separate; writes reject unknown keys.
- Coercion, defaults, null and absence are explicit and tested.
- Writable fields are allowlisted; input maps to a command, never an entity.
- Responses use an allowlist DTO and are scanned for leaks.
- One error contract covers parse, limit and schema failures.

## Sources

- OWASP, *Input Validation* and *Mass Assignment* cheat sheets. https://cheatsheetseries.owasp.org/ — accessed 2026-12-07.
- RFC 8259, *JSON Data Interchange Format*, December 2017. https://www.rfc-editor.org/rfc/rfc8259.html — accessed 2026-12-07.
- JSON Schema, *Draft 2020-12 Core* and *Validation*. https://json-schema.org/draft/2020-12/json-schema-core — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0*, 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- Zod *Defining schemas*, Ajv *Strict mode*, Pydantic *Models* — accessed 2026-12-07.
