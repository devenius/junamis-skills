---
name: backend-validation
description: "Design and enforce the server validation boundary: one schema per operation, strict unknown-field handling, explicit coercion, numeric, temporal, string and collection limits, mass-assignment prevention, prototype-pollution and ReDoS resistance, output allowlists and a non-leaky error contract. Use when arbitrary JSON is bound to models, clients set ownership or role fields, payloads exhaust memory, validation responses leak internals, or serialized entities expose stored fields. Authorization and database constraints belong to their own skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: backend
  category: backend
  kind: capability
---

# Backend validation

## Purpose and activation

Own the trust boundary between untrusted input and application logic. The deliverable is an entry-point inventory, one explicit schema per operation, documented coercion and limit rules, an explicit mapping from validated input to a command or DTO, an allowlisted output shape, a stable error contract, and tests proving malformed, oversized and unexpected input is rejected without leaking internals.

Activate when:

- A handler accepts arbitrary JSON and binds it directly to a model, ORM entity or domain object.
- A client can set `role`, `owner_id`, `tenant_id`, `balance`, `status`, `created_at` or `is_admin`.
- Unknown fields are silently accepted, stripped inconsistently, or rejected only on some endpoints.
- `"false"`, `"0"`, `""`, `null`, arrays or numeric strings produce surprising values.
- Validation errors differ per endpoint, return `500`, or echo the whole request.
- A large body, deep object graph, long array or decompression bomb exhausts memory before validation.
- A user-supplied string reaches a complex regular expression, HTML sink, file path, URL or redirect.
- File uploads lack type, size, count or content checks.
- A response serializes a database row and exposes internal IDs, password hashes or flags.

The task belongs here when the question is **what shape and range of data is allowed at each entry point, how it is normalized, and what may leave the service**. It does not belong here when the question is who may send it, how it is stored, or what the HTTP contract looks like.

## When not to use

- **Authentication, authorization or tenancy policy.** Use `authentication` (planned) and `authentication-authorization` (planned); validation confirms shape, not permission.
- **Unique constraints, foreign keys, check constraints and migrations.** Use `database`, `database-migrations` and `database-security` (planned); the boundary is not the last line of defence.
- **Method, status, header, CORS, cookie or streaming mechanics.** Use `backend-http-api`.
- **Resource modelling, error-schema design and contract compatibility.** Use `api-design-rest` and `api-design-versioning`.
- **Transaction boundaries, domain invariants and cross-aggregate rules.** Use `backend-business-logic`.
- **Browser form behaviour and client-side validation UX.** Use `frontend-forms`; client validation is convenience, never the boundary.
- **Transport hardening, CSRF, CSP, SSRF policy and secret storage.** Use `security-web-security` (planned) and `security-secrets` (planned); this skill validates URLs and files, but the control policy lives there.
- **Generic test strategy or tool setup.** Use `testing` (planned) and `backend-testing`; this skill names the boundary cases.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Stack and versions | Language, framework, schema library, serializer, ORM and their installed versions; JSON Schema draft if used. |
| Entry points | HTTP body/query/path/header/cookie, multipart, webhooks, queue consumers, scheduled jobs, CLI, GraphQL/RPC, internal service calls. |
| Input inventory | Every field per operation: source, trust level, type, allowed range/format, writable by the client, secret or personal data. |
| Existing schemas | Where validation lives, whether schemas are shared with clients, strictness defaults, manual parsing and dead validators. |
| Persistence mapping | DTO to command/entity mapping, direct binding, mass-assignment exposure, server-derived fields and defaults. |
| Outputs | Response DTOs or serializers, field allowlists, null policy, enum/date formats, entity leakage. |
| Limits | Proxy and application body/header limits, JSON depth, array and key caps, multipart limits, decompression policy, timeouts. |
| Errors | Status choices, error body shape, field paths, machine codes, correlation IDs, stack and SQL exposure. |
| Data sensitivity | Secrets, tokens, personal data, retention and redaction rules for logs and errors. |
| Compatibility | External clients, mobile versions in the field, additive-change policy, strictness on reads versus writes. |
| Test harness | Fixtures, property or fuzz testing, ability to send raw bodies and bypass the client, proxy-level tests. |
| Acceptance | The rejection status, code, field path and log behaviour that prove each boundary case. |

## Workflow

1. **Inventory every entry point.** Include routes, webhooks, queue messages, scheduled jobs, CLI arguments, file imports and internal calls. A validator on the HTTP route does not protect a queue consumer that trusts the same payload.
2. **Classify each field.** Record source, type, range, nullability, writability, sensitivity and whether the server must derive it. Mark fields the caller may never set.
3. **Write one schema per operation.** Prefer separate create, update and patch schemas over one permissive model. Reject unknown keys on writes; choose and document the policy for reads and query strings.
4. **Make coercion explicit.** JSON already has types; query, path, header and form values are strings. Parse them with the schema, not with truthiness. Define null versus absent, empty string, defaults, numeric bounds and date formats.
5. **Set limits before parsing.** Enforce body, header, depth, array, key, string, file and decompression limits at the proxy and application. Reject early with `413`, `431` or `422`; a limit after `JSON.parse` is too late.
6. **Map validated input to a command.** Copy allowlisted fields into an explicit command or DTO. Never bind the request to an ORM entity. Derive owner, tenant, role, status, timestamps, price and identifiers on the server.
7. **Shape the output with an allowlist.** Use a response DTO or serializer that names every exposed field. Do not serialize an entity, `toJSON()` a model, or spread a database row. Apply per-role views where needed.
8. **Define one error contract.** Stable machine code, field path, safe message, correlation ID and the correct `400`/`413`/`415`/`422` status. Never echo the full input, secrets, stack traces or SQL.
9. **Test the boundary, not the happy path.** Cover missing, null, wrong type, coerced type, unknown key, oversized body, deep nesting, long array, invalid Unicode, boundary numbers, injection of privileged fields, output leakage and timing on complex patterns.
10. **Report gaps.** State which constraints exist only in the client or database, which entry points remain unvalidated, and which checks were not run.

### Strictness policy

| Surface | Default | Allowed alternative |
|---|---|---|
| Create/update/replace body | Reject unknown keys (`400`/`422`) | Strip only for an internal, trusted caller with a documented reason |
| Patch body | Reject unknown keys; require at least one known field | Explicit `null` for clearing, distinct from absent |
| Query and path parameters | Reject unknown parameters; parse each to a typed value | Ignore documented vendor or tracking parameters |
| Headers and cookies | Read only named fields; ignore the rest | Reject malformed values for security-relevant headers |
| Webhook/queue payload | Validate against a versioned schema; reject or dead-letter | Tolerate additive fields when the producer guarantees compatibility |
| Internal service call | Validate at the receiving boundary too | Schema-versioned contract with explicit compatibility tests |

`passthrough` is never a safe default for a public write. `strip` hides client mistakes and can silently discard a security-relevant field; prefer rejection unless compatibility requires otherwise.

### Coercion matrix

| Input | Naive result | Required handling |
|---|---|---|
| `"false"` | Truthy string or `true` | Parse an explicit boolean vocabulary; reject unknown spellings |
| `"0"` | Truthy string or `false` | Parse as a number only in a numeric field; never use truthiness |
| `""` | `0`, `false` or missing | Decide per field: reject, treat as empty string, or treat as absent — never implicitly |
| `null` | `0`, `""` or `undefined` | Define nullable versus optional; do not conflate them |
| `["a"]` where scalar expected | First element or stringified array | Reject unless the field is explicitly a list |
| `1.0` in an integer field | Accepted or truncated | Require an integer token; reject fractional values |
| `NaN` / `Infinity` | Parsed as number in some runtimes | Reject; JSON does not represent them |
| Duplicate JSON key | Last value wins | Reject with a strict parser, or document and normalize before validation |
| `"  value  "` | Stored with whitespace | Define trimming; do not trim secrets or structured tokens |
| `__proto__`, `constructor`, `prototype` | Merged into an object | Reject as keys; copy allowlisted fields explicitly |

### Baseline limits

These are starting points to confirm against the product, not universal constants.

| Limit | Example baseline | Failure |
|---|---|---|
| JSON body | 64 KB–1 MB per operation | `413` |
| Multipart body | 5–25 MB; large media uses direct upload | `413` |
| JSON depth | 10–20 levels | `400`/`422` |
| Array length | 100–1,000 items | `422` |
| Object keys | 100–1,000 | `422` |
| String length | 1 KB–64 KB depending on field | `422` |
| Request header/URI | 8–16 KB header; 2 KB URI | `431`/`414` |
| Page size | 100 default maximum | Clamp or `400` |
| File count/size | 10 files; product-specific byte cap | `413`/`422` |
| Numeric range | Within the storage type and safe-integer bounds | `422` |

## Correctness, security and operations

- **Correctness.** Validate at both the transport boundary and the command boundary; a queue consumer, webhook or internal caller must not rely on the HTTP route having done it. Validate the parsed value, not the raw string, and do not mutate the input while validating. Defaults apply only when a value is absent, never when it is invalid. Discriminated unions validate each variant strictly. Keep schema and OpenAPI or contract definitions in sync, and pin the schema library version.
- **Security.** Treat every field as attacker-controlled, including hidden form fields and headers. Allowlist writable fields; derive ownership, role, status and money on the server. Reject `__proto__`, `constructor` and `prototype` keys and use null-prototype maps or explicit copies instead of recursive merges. Avoid catastrophic regex backtracking; cap input length and prefer linear-time validators. Normalize Unicode deliberately, reject control characters where they have no meaning, and do not rely on byte length when the limit is about user-visible characters. Validate uploads by size, count, declared type, magic bytes and destination; store outside the web root and re-encode images where possible. Validate URLs and redirect targets against a scheme/host allowlist and block private, loopback, link-local and metadata addresses. Never log raw bodies, secrets or personal data; redact before logging.
- **Performance.** Compile schemas once, not per request. Reject size and depth before parsing or allocating. Avoid deep clones and recursive walks over unbounded input; stream large forms. Cap regex input and file counts. Emit validation-failure metrics by code and route, with bounded cardinality, and sample any diagnostic detail.
- **Operability.** Track rejection counts by code, field and client version; a sudden spike can mean an attack or a broken client. Keep error codes stable across releases and document them. Roll out stricter schemas with a compatibility check against deployed clients. Make limit values discoverable in configuration and alert on proxy/application drift. Retain rejected-payload diagnostics only under a documented, redacted and time-bounded policy.
- **Version-dependent advice.** Strict/strip/passthrough defaults, coercion rules, `null` handling, duplicate-key behaviour, JSON Schema draft support, framework body parsers and Unicode segmentation differ by library and major version. Confirm the installed versions before asserting a default.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Mass assignment | Caller changes `role`, `owner_id` or `balance` | Explicit command mapping and allowlist; regression test the injected field. |
| Coercion surprise | `"false"` becomes true or `""` becomes zero | Replace truthiness with explicit parsing; add a coercion matrix test. |
| Unknown-field drift | Same payload accepted by one endpoint, rejected by another | One schema per operation and one policy; contract test both. |
| Unbounded body | Memory spike or timeout before validation | Body, depth, array and decompression limits at proxy and application. |
| Deep nesting | Parser stack overflow or CPU exhaustion | Depth cap in the parser and schema; reject early. |
| Prototype pollution | Injected key alters object behaviour or authorization | Reject dangerous keys; null-prototype maps; explicit field copies. |
| ReDoS | A short string stalls a worker | Input length cap, linear-time regex or a safe validator; timing test. |
| Duplicate JSON keys | Validator and downstream parser disagree | Strict parser rejects duplicates; normalize before validation. |
| Numeric overflow | Large integer loses precision or truncates | Range and safe-integer checks; reject fractional values for integers. |
| Timezone drift | Date shifts by a day or hours | Require an offset or UTC; validate the format and range. |
| Unicode mismatch | Length check passes but storage truncates or splits a character | Normalize, count code points or graphemes, and test boundary strings. |
| Output over-posting | Response contains internal IDs, hashes or flags | Response DTO allowlist; recursive key scan in tests. |
| Error leakage | Stack, SQL, schema internals or account state in a response | Stable problem envelope; log detail server-side with redaction. |
| Upload bypass | Executable or oversized file accepted | Size/type/magic-byte checks; storage outside web root; safe disposition. |
| SSRF via URL field | Server fetches an internal or metadata address | Scheme/host allowlist; resolve and block private ranges; no redirects. |
| Unsafe test data | Production personal data copied into fixtures | Synthetic fixtures and isolated environments. |

If the schema library cannot express a limit or the proxy cannot enforce it, record the gap and choose the safer application-level check. Do not claim a limit is enforced when only the client checks it.

## Verification and completion criteria

- **Entry-point coverage:** every route, webhook, queue consumer and job has a named schema and a test; list any that do not.
- **Unknown fields:** send an extra field to each write; assert rejection and that the field is not persisted.
- **Mass assignment:** inject `role`, `owner_id`, `tenant_id`, `is_admin`, `balance` and `created_at`; assert they are ignored or rejected and the stored row is unchanged.
- **Coercion matrix:** for each security-relevant field assert `"false"`, `"0"`, `""`, `null`, array, fractional and out-of-range inputs. Assert the resulting stored value.
- **Limits:** send oversized body, header, array, string and multipart payloads through the real proxy; assert `413`/`431`/`422` and that parsing did not occur.
- **Depth and pollution:** send a deeply nested body and a body containing `__proto__`, `constructor` and `prototype`; assert rejection or safe handling and no change to global objects.
- **ReDoS:** time a worst-case input against each user-influenced pattern with a generous threshold; a pathological input must fail fast, not hang.
- **Unicode and numbers:** test normalization, control characters, emoji, combining marks, maximum safe integer, fractional integers and timezone offsets.
- **Output leakage:** fetch success and error responses and recursively scan keys and values for internal fields, stack traces, SQL and secrets.
- **Error contract:** assert status, `Content-Type`, code, field path and correlation ID for each rejection class; assert the body does not echo secrets.
- **Evidence:** record the command, environment, payloads and anything not exercised. Never claim an unrun check passed.

Complete when every entry point has an explicit schema, writable fields are allowlisted, coercion and limits are tested, output is allowlisted, errors are stable and non-leaky, and residual client- or database-only constraints are documented.

## Related first-party skills

Load only what the task needs. Planned skills are marked `(planned)`; when one is unavailable, apply this skill's method and record the gap.

| Skill | Load when | Boundary |
|---|---|---|
| `backend` | The request path, trust boundary or service conventions are unclear | Family context. |
| `backend-http-api` | Status, headers, body limits, CORS or error serialization mechanics dominate | This skill defines the schema and error content. |
| `backend-business-logic` | Cross-field invariants, command boundaries or domain rules are the issue | This skill validates shape and range. |
| `api-design-rest` | The request or response contract, error schema or compatibility policy is open | This skill enforces the chosen contract. |
| `database` | Uniqueness, foreign keys, check constraints or type limits matter | Persistence is the final constraint, not the boundary. |
| `database-migrations` | A new constraint or column type needs a migration | Schema change mechanics. |
| `database-security` (planned) | Row-level security or encryption at rest dominates | Storage control. |
| `authentication-authorization` (planned) | Permission, ownership or tenancy policy is the question | Validation is not authorization. |
| `security` | Input handling crosses a trust boundary broadly | Security review. |
| `security-web-security` (planned) | CSRF, CSP, SSRF policy or transport controls dominate | Specific controls. |
| `security-secrets` (planned) | Secret storage, rotation or redaction is the issue | Secret lifecycle. |
| `frontend-forms` | Client-side validation, error display or form UX is the target | Client checks are convenience only. |
| `backend-testing` | The boundary needs an integration or contract harness | Test implementation. |
| `testing` (planned) | Test strategy or a new level is missing | This skill names the cases. |
| `typescript` | Types, generics or schema inference need review | Type-level mechanics. |

## External recommendations

None. Validation technique follows the detected stack, the project's schemas and the first-party guidance here; no external skill is required or bundled. First-party fallback: this skill and its references, with `backend-http-api` for transport mechanics and `database` for persistence constraints.

## Sources

- OWASP, *Input Validation Cheat Sheet*, *Mass Assignment Cheat Sheet*, *File Upload Cheat Sheet* and *Prototype Pollution Prevention Cheat Sheet* (living pages) — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0*, published 2025-05-30; *API Security Top 10*, 2023 edition — accessed 2026-12-07.
- RFC 8259, *The JavaScript Object Notation (JSON) Data Interchange Format*, December 2017; RFC 3339, *Date and Time on the Internet*, July 2002 — accessed 2026-12-07.
- JSON Schema, *Draft 2020-12 Core* and *Validation* specifications — accessed 2026-12-07.
- Unicode Consortium, *UAX #15 Unicode Normalization Forms* and *UAX #29 Unicode Text Segmentation* (living) — accessed 2026-12-07.
- The installed schema-library and framework documentation, pinned to the project's versions (for example Zod, Ajv, Pydantic or class-validator) — verify before citing a default.

## Reference map

| File | Load when |
|---|---|
| [Schema boundary](references/schema-boundary.md) | Inventorying entry points, choosing schema-per-operation, strictness, coercion, defaults, command mapping and output shaping |
| [Limits](references/limits.md) | Setting body, depth, collection, string, numeric, file, decompression and SSRF limits at the right layer |
| [Failure modes](references/failure-modes.md) | Diagnosing mass assignment, coercion, ReDoS, prototype pollution, oversized input and leaky errors |
| [Sources and version notes](references/sources.md) | Confirming library semantics, standards and review evidence for the installed versions |
