# REST design sources

## When to load this reference

Load when a REST recommendation depends on a specific HTTP, OpenAPI or JSON Schema version, when you must verify a claim before citing it, or when recording what was reviewed for a contract decision.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| RFC 9110, *HTTP Semantics* | STD 97, June 2022 | Methods, statuses, representations, conditional requests | Opened 2026-12-07 |
| RFC 9111, *HTTP Caching* | STD 98, June 2022 | `Cache-Control`, `Vary`, validators, invalidation | Opened 2026-12-07 |
| RFC 9457, *Problem Details for HTTP APIs* | July 2023 | Error media type and object model | Opened 2026-12-07 |
| RFC 6585, *Additional HTTP Status Codes* | April 2012 | `428`, `429`, `431`, `511` | Opened 2026-12-07 |
| RFC 8288, *Web Linking* | October 2017 | `Link` relations and pagination links | Opened 2026-12-07 |
| RFC 7396, *JSON Merge Patch* | October 2014 | `PATCH` merge semantics | Referenced |
| RFC 6902, *JSON Patch* | April 2013 | `PATCH` operation semantics | Referenced |
| OpenAPI Specification | v3.2.1, 10 September 2026 | Contract structure, operations, schemas | Opened 2026-12-07 |
| OpenAPI Specification | v3.0.4 | Schema-dialect comparison | Opened 2026-12-07 |
| JSON Schema | Draft 2020-12, 16 June 2022 | Validation and evolution keywords | Opened 2026-12-07 |
| OWASP API Security Top 10 | 2023 edition | Object/property authorization, consumption, inventory | Opened 2026-12-07 |
| IETF Idempotency-Key header | Internet-Draft | Retry key convention; not a standard | Opened 2026-12-07 |

## Version-dependent advice

- **OpenAPI 3.0 versus 3.1/3.2.** 3.0 uses `nullable: true` and a Draft 4-derived schema subset; 3.1 and 3.2 use JSON Schema 2020-12 and allow `type` arrays and `$ref` siblings. Name the dialect before recommending a keyword.
- **Problem details.** RFC 9457 obsoletes RFC 7807. New work cites 9457; the media type remains `application/problem+json`.
- **`PATCH` media type.** There is no single patch format. JSON Merge Patch (RFC 7396) and JSON Patch (RFC 6902) have different semantics; document which one the endpoint accepts.
- **Idempotency.** The `Idempotency-Key` header is an Internet-Draft, not a ratified standard. Treat it as a convention and implement the storage and conflict behavior yourself.
- **Pagination.** No HTTP standard mandates cursor versus offset. `Link` (RFC 8288) standardizes how a chosen relation is serialized, not the pagination model.

## Claim-to-source map

| Claim | Source |
|---|---|
| `GET` and `HEAD` are safe; `PUT` and `DELETE` are idempotent | RFC 9110 §9.2 |
| `201` should include `Location` when a resource is created | RFC 9110 §15.3.2 |
| `304` is returned for a matching conditional read | RFC 9110 §15.4.5 and §13 |
| `412` means a precondition failed; `428` means one is required | RFC 9110 §15.5.13; RFC 6585 §3 |
| `429` may include `Retry-After` and must not be stored by a cache | RFC 6585 §4 |
| Problem details use `application/problem+json` and a `type` URI | RFC 9457 §3 |
| `Link` header and relation-type registry | RFC 8288 §2.1 and §3.3; `deprecation` and `sunset` relations are defined by RFC 9745 and RFC 8594 |
| A shared cache must not reuse an authenticated response without an allowing directive | RFC 9111 §3.5 |
| OpenAPI documents are JSON objects, may be YAML, and use path templating | OpenAPI 3.2.1 §3 and §4.8 |
| Broken object-level authorization is the top API risk | OWASP API Security Top 10 2023, API1 |

## Recording new evidence

Record title, version or date shown on the page, section, URL and access date. Prefer the RFC Editor, the OpenAPI Initiative, the JSON Schema Organization and OWASP. Do not cite a search result, blog summary or generated snippet as primary evidence. Do not invent a standard version or publication date.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9111, *HTTP Caching*, June 2022. https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- RFC 7396, *JSON Merge Patch*, October 2014. https://www.rfc-editor.org/rfc/rfc7396.html — accessed 2026-12-07.
- RFC 6902, *JavaScript Object Notation (JSON) Patch*, April 2013. https://www.rfc-editor.org/rfc/rfc6902.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.0.4*. https://spec.openapis.org/oas/v3.0.4.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- IETF HTTPAPI, *The Idempotency-Key HTTP Header Field* (Internet-Draft). https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/ — accessed 2026-12-07.
