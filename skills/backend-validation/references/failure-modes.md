# Validation failure modes

## When to load this reference

Load when validation is present but bypassable or harmful: privilege fields accepted, coercion surprising, deep or huge payloads exhausting memory, regex stalling, prototype pollution, output over-posting or errors leaking internals. Use `schema-boundary.md` for the fix pattern and `limits.md` for caps.

## Triage sequence

1. Reproduce against the real entry point with a raw request, bypassing client validation.
2. Determine whether the problem is rejection, coercion, missing limit, unsafe merge or output serialization.
3. Check the parser and schema library defaults for that exact version.
4. Inspect what was persisted, logged and returned — not only the status code.
5. Fix at the boundary; do not add a check only in the client or the database.
6. Add a regression test with the hostile payload and a safe expectation.

## Failure table

| Failure | Symptom | Detection | Recovery |
|---|---|---|---|
| Mass assignment | Caller sets `role`, `owner_id`, `tenant_id`, `balance`, `status` | Send extra fields; diff the persisted row | Explicit command mapping and writable-field allowlist |
| Coercion surprise | `"false"` true, `"0"` false, `""` zero | Coercion matrix over security fields | Explicit parsers; reject ambiguous tokens |
| Default grants access | Missing field becomes `admin` or a free price | Omit each field and inspect result | Defaults only for benign values; server derives privilege |
| Null/absent confusion | Patch clears a field or leaves it stale | Send `null` vs omit on each field | Separate nullable and optional; per-field clear semantics |
| Unbounded body | Memory spike, timeout, worker restart | Oversized body through the edge | Body, depth, array and decompression caps |
| Deep nesting | Parser stack overflow or CPU burn | Nested arrays/objects at increasing depth | Depth and node caps before schema validation |
| Prototype pollution | `__proto__` changes object behaviour or checks | Send `__proto__`, `constructor`, `prototype` keys | Reject keys; null-prototype maps; explicit copies |
| ReDoS | A short string stalls the event loop | Time adversarial strings against each pattern | Input cap, linear-time regex, safe validators |
| Duplicate keys | Validator sees one value, storage another | Two identical keys with different values | Strict parser rejects; normalize before validation |
| Numeric overflow | Large integer loses precision or wraps | Boundary and fractional values | Safe-integer/range checks; decimal for money |
| Timezone shift | Stored date moves by hours or a day | Offset-less and boundary dates | Require offset/UTC; canonical storage |
| Unicode mismatch | Length passes, storage truncates or splits | Emoji, combining marks, long graphemes | Normalize; count graphemes/code points; test boundaries |
| Output over-posting | Response includes hashes, flags or internal IDs | Recursive key scan of every response | Response DTO allowlist; per-role views |
| Error leakage | Stack, SQL, schema path or account state exposed | Malformed and unauthorized requests | Stable error envelope; server-side logging |
| Upload bypass | Script or oversized file accepted | Wrong magic bytes, double extension, huge file | Type/size/magic checks; safe storage and disposition |
| SSRF via URL | Server reaches metadata or internal host | URL with private IP, redirect or DNS rebinding | Scheme/host allowlist; block private ranges; no redirects |

## Mass assignment

Test by adding every server-owned field to an otherwise valid create and update: `id`, `owner_id`, `tenant_id`, `role`, `is_admin`, `status`, `balance`, `price`, `created_at`, `version`. Then read the persisted row. A `422` is acceptable; silent acceptance is not.

The durable fix is an explicit command constructed field by field from a strict schema. Blocklisting individual keys or relying on ORM "fillable" settings alone is fragile: a new privileged column becomes writable when someone forgets to update the list. GraphQL input types, CSV imports and query-parameter binding need the same allowlist.

## Coercion

Run a matrix for every security-relevant field: `"false"`, `"true"`, `"0"`, `"1"`, `""`, `" "`, `null`, missing, `["x"]`, `{}`, `1.0`, `-0`, very large integers, `"1e3"`, `"NaN"`, and a numeric string where a number is expected. Record the parsed value and the persisted value.

Truthiness is the common defect: `if (input.isAdmin)` accepts the string `"false"`. Parse booleans with an explicit vocabulary, numbers with a radix and range check, and dates with an offset-aware parser. Accept numeric strings only in query, path, header and form fields, where every value is a string.

## Prototype pollution

Hostile JSON keys include `__proto__`, `constructor` and `prototype`, including nested forms such as `{"a":{"__proto__":{"isAdmin":true}}}`. `JSON.parse` creates an own `__proto__` property, but a later recursive merge, `Object.assign`-style copy or query parser can apply it to a prototype.

- Reject these keys at every depth before merging or validating.
- Prefer `Object.create(null)`, `Map`, or an explicit field-by-field copy for untrusted data.
- Do not recursively merge request bodies into configuration or default objects.
- Check query parsers for prototype allowances and depth/parameter limits; use the safe defaults and pin the version.
- After the fix, assert `({}).isAdmin === undefined` and that authorization decisions are unchanged.

## ReDoS

Catastrophic backtracking usually comes from nested quantifiers (`(a+)+`), overlapping alternation (`(a|aa)+`), or a pattern applied to an unbounded string. A short crafted input can block the event loop.

- Never accept a user-supplied regular expression. If the product requires it, run it in a bounded engine or worker with a timeout and input cap.
- Prefer anchored, linear-time validation; use a dedicated email, URL or date parser instead of a large regex.
- Bound input length before matching, and avoid running a complex pattern over a whole document.
- Test with adversarial strings and a generous threshold: the test asserts fast failure, not a benchmark number.
- Treat validator-library regexes as code: review custom patterns and keep the dependency patched.

## Leaky errors and output

Trigger every rejection path and scan the response for stack frames, SQL, file paths, hostnames, schema internals, account existence and echoed secrets. Also scan successful responses for internal keys.

Use one problem envelope with a stable code, safe message, field path and correlation ID. Log detail server-side with redaction; never log the raw body, authorization header, cookies, passwords or tokens. If support needs the rejected payload, provide a sampled, redacted diagnostic path with a retention limit — not a permanent full-body log.

## Diagnostic payloads

| Target | Payload or action |
|---|---|
| Unknown fields | Add `"unexpected": true` to a valid write |
| Mass assignment | Add `"role":"admin"`, `"owner_id":"other"` |
| Coercion | Replace booleans/numbers with strings, arrays and `null` |
| Depth | Nest objects or arrays until the parser fails |
| Size | Send body just below and above the documented cap through the proxy |
| Pollution | Add `__proto__`, `constructor`, `prototype` at several depths |
| ReDoS | Time a worst-case string against each user-influenced pattern |
| Unicode | Emoji, combining marks, RTL override, NUL, long grapheme |
| Output | Fetch success and error responses; scan keys and values |
| Upload | Wrong magic bytes, double extension, oversized and zip bomb |

## Safety and rollback

- Use isolated environments and synthetic data; never copy production personal data into fixtures or issue logs.
- Do not run destructive size or fuzz tests against production. Capture the proxy configuration and test in staging with the same limits.
- Roll out stricter schemas behind a compatibility check against deployed clients; a hard rejection can break an old mobile version.
- When tightening a limit, monitor `413`/`422` rates and client-version distribution before and after.
- If a validation change causes an outage, revert the schema or limit, keep the captured payload test, and fix forward.

## Reporting template

Record: entry point, schema version, payload, observed status, persisted result, evidence, layer at fault, regression test, and anything not exercised. If the proxy or production configuration could not be inspected, mark the limit unverified.

## Sources

- OWASP, *Mass Assignment*, *Input Validation*, *Prototype Pollution Prevention* and *File Upload* cheat sheets. https://cheatsheetseries.owasp.org/ — accessed 2026-12-07.
- OWASP, *API Security Top 10*, 2023. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0*, 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- RFC 8259, *JSON Data Interchange Format*, December 2017 (duplicate names, number interoperability). https://www.rfc-editor.org/rfc/rfc8259.html — accessed 2026-12-07.
- Unicode Consortium, *UAX #15* and *UAX #29*, living — accessed 2026-12-07.
