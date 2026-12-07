# Validation sources and version notes

## When to load this reference

Load when you need the exact cheat sheet, standard or library page behind a validation claim, when recording review evidence, or when checking whether a strictness, coercion or limit behaviour is documented or assumed. The installed package, lockfile and observed parser behaviour outrank every entry here.

## Source register

| Source | Supports | Version/date | Checked |
|---|---|---|---|
| [OWASP Input Validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) | Allowlists, canonicalization, syntactic and semantic checks | Living page | 2026-12-07 |
| [OWASP Mass Assignment](https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html) | Writable-field allowlists, DTOs, framework binding risks | Living page | 2026-12-07 |
| [OWASP File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) | Size, type, storage, filename and serving controls | Living page | 2026-12-07 |
| [OWASP Prototype Pollution Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html) | Dangerous keys, merge safety, null-prototype maps | Living page | 2026-12-07 |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) | Verification requirements for validation, encoding and data protection | 5.0.0, 2025-05-30 | 2026-12-07 |
| [OWASP API Security Top 10](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) | Property-level authorization, resource consumption, unsafe consumption | 2023 edition | 2026-12-07 |
| [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259.html) | JSON grammar, number interoperability, duplicate-name caveat | December 2017 | 2026-12-07 |
| [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339.html) | Date and time format, offsets, fractional seconds | July 2002 | 2026-12-07 |
| [JSON Schema 2020-12](https://json-schema.org/draft/2020-12/json-schema-core) | Schema vocabulary, validation keywords, strict annotations | Draft 2020-12 | 2026-12-07 |
| [UAX #15](https://www.unicode.org/reports/tr15/) | Normalization forms (NFC/NFD/NFKC/NFKD) | Living | 2026-12-07 |
| [UAX #29](https://www.unicode.org/reports/tr29/) | Grapheme cluster and word boundaries | Living | 2026-12-07 |
| [Zod](https://zod.dev/api) | Strict/strip/passthrough objects, coercion, parse errors | Installed version | 2026-12-07 |
| [Ajv strict mode](https://ajv.js.org/strict-mode.html) | Unknown-keyword and schema strictness behaviour | Installed version | 2026-12-07 |
| [Pydantic models](https://docs.pydantic.dev/latest/concepts/models/) | Extra-field policy, validation errors, coercion | Installed version | 2026-12-07 |
| [class-validator](https://github.com/typestack/class-validator) | Whitelisting, forbidden fields, nested validation | Installed version | 2026-12-07 |

## Library semantics to verify

Do not assume any of these without reading the installed version's documentation and observing behaviour.

| Question | Why it matters |
|---|---|
| Does the object schema default to strip, strict or passthrough? | An unknown privileged field may survive. |
| Is coercion on by default, and for which types? | `"false"`, `"0"` and `""` can flip meaning. |
| How does the library treat `null` versus an absent key? | Patch semantics and database writes differ. |
| Are defaults applied before or after type validation? | An invalid value may become a valid default. |
| Does the parser reject duplicate JSON keys? | Validator and storage can disagree on the value. |
| Are unknown query parameters bound into an object? | Filter injection and prototype risks. |
| What is the maximum depth or size the parser accepts? | Memory protection may be absent. |
| Does the serializer expose all entity fields by default? | Output over-posting. |
| How are error paths represented? | Client contract and field mapping. |
| What changed in the last major version? | Defaults and APIs are version-specific. |

## Claims and their sources

| Claim | Source | Caveat |
|---|---|---|
| Validate on a trusted server, not only in the client | OWASP Input Validation | Client checks are UX, not a boundary. |
| Bind only allowlisted fields | OWASP Mass Assignment | A denylist misses future privileged columns. |
| Duplicate JSON names are permitted but interoperability is undefined | RFC 8259 §4 | Rejecting them is a project decision, not a JSON requirement. |
| JSON numbers are not limited to IEEE-754 safe integers | RFC 8259 §6 | The runtime's parser and storage still impose limits. |
| Dates should carry an offset | RFC 3339 §4.3 | Some products intentionally use date-only values; document it. |
| Unicode normalization changes code-point sequences | UAX #15 | Never normalize passwords, tokens or hashes. |
| Prototype pollution is prevented by rejecting dangerous keys and safe merges | OWASP Prototype Pollution Prevention | Framework query parsers need the same review. |
| Unrestricted resource consumption is an API risk | OWASP API Security Top 10 (API4:2023) | Concrete limits are product decisions. |

## Discovery order

1. The installed schema library and its version-pinned docs.
2. Observed parser and serializer behaviour with a raw payload.
3. The project's schema, DTO and contract definitions.
4. OWASP guidance for the control.
5. RFC/JSON Schema/Unicode text for format semantics.
6. The database and proxy documentation for their own limits.

## Verification log

For each claim record the page or section, version or page date, access date, and whether it was **documented**, **observed in this project**, or **assumed**. A library default copied from a blog post is an assumption until the installed version is checked. If a page cannot be opened, keep the claim unverified.

## What this skill does not source

- Authorization, tenancy and session policy: `authentication-authorization` (planned).
- Database constraints, types and migrations: `database`, `database-migrations`.
- HTTP status, header and transport mechanics: `backend-http-api`.
- API contract design and compatibility: `api-design-rest`, `api-design-versioning`.
- CSRF, CSP, SSRF policy and secret storage: `security-web-security` (planned), `security-secrets` (planned).

## Sources

- OWASP Cheat Sheet Series: Input Validation, Mass Assignment, File Upload, Prototype Pollution Prevention, living pages — accessed 2026-12-07.
- OWASP, *ASVS 5.0.0* (2025-05-30) and *API Security Top 10* (2023) — accessed 2026-12-07.
- RFC 8259, *JSON Data Interchange Format*, December 2017; RFC 3339, *Date and Time on the Internet*, July 2002 — accessed 2026-12-07.
- JSON Schema, *Draft 2020-12 Core* and *Validation* — accessed 2026-12-07.
- Unicode Consortium, *UAX #15 Normalization Forms* and *UAX #29 Text Segmentation*, living — accessed 2026-12-07.
- Zod, Ajv, Pydantic and class-validator documentation, pinned to the installed versions when used — accessed 2026-12-07.
