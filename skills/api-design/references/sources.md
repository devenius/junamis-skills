# API design sources

## When to load this reference

Load when a recommendation depends on a specific specification version, when you must record what was actually reviewed, or when a claim about HTTP, OpenAPI, JSON Schema or API security needs a dated source instead of memory. Do not cite a row as reviewed until the page was opened.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| RFC 9110, *HTTP Semantics* | STD 97, June 2022 | Methods, status codes, representations, conditional requests, field semantics | Opened 2026-12-07 |
| RFC 9111, *HTTP Caching* | STD 98, June 2022 | Cacheability, `Vary`, validators, invalidation | Opened 2026-12-07 |
| RFC 9457, *Problem Details for HTTP APIs* | July 2023; obsoletes RFC 7807 | Error object, `application/problem+json`, extension members | Opened 2026-12-07 |
| RFC 8594, *The Sunset HTTP Header Field* | Informational, May 2019 | Retirement timestamp and `sunset` link relation | Opened 2026-12-07 |
| RFC 9745, *The Deprecation HTTP Response Header Field* | Standards Track, March 2025 | Deprecation date, `deprecation` link relation, relation to `Sunset` | Opened 2026-12-07 |
| RFC 8288, *Web Linking* | Proposed Standard, October 2017 | `Link` header, relation types, pagination links | Opened 2026-12-07 |
| RFC 6585, *Additional HTTP Status Codes* | April 2012 | `428`, `429`, `431`, `511` | Opened 2026-12-07 |
| OpenAPI Specification | v3.2.1, 10 September 2026 | HTTP contract description, operations, schemas, security schemes | Opened 2026-12-07 |
| JSON Schema | Draft 2020-12, 16 June 2022 | Schema vocabulary, validation, evolution semantics | Opened 2026-12-07 |
| OWASP API Security Top 10 | 2023 edition | Object/property authorization, resource consumption, inventory, unsafe consumption | Opened 2026-12-07 |
| GraphQL specification and GraphQL over HTTP | Living specification | GraphQL schema, execution and HTTP mapping | Referenced for sibling selection |
| gRPC documentation and status codes | Living documentation | Protobuf service contracts, deadlines, streaming, status model | Referenced for sibling selection |
| Standard Webhooks specification | Living specification | Signatures, timestamps, replay and retry conventions | Referenced for sibling selection |

## Version-dependent advice

- **OpenAPI.** 3.2.x and 3.1.x share JSON Schema 2020-12 semantics; 3.0.x uses a different Schema Object dialect. Do not copy a 3.1 example into a 3.0 document without checking nullable, `examples` and `$ref` sibling behavior.
- **Problem details.** RFC 9457 supersedes RFC 7807. The media type and core members are compatible, but the registry and type-URI guidance are newer. Cite 9457 for new work.
- **Deprecation.** RFC 9745 defines `Deprecation` as a Structured Field date. It is not the older `X-Deprecated` convention and it does not replace `Sunset`.
- **Idempotency-Key.** The IETF HTTPAPI header is an Internet-Draft, not a standard. Mark it as a draft and do not present it as universally implemented.
- **Pagination.** There is no single HTTP pagination standard. `Link` (RFC 8288) and cursor conventions are design choices; document the chosen one.

## Claim-to-source map

| Claim in this skill | Primary source |
|---|---|
| Methods are safe, idempotent or neither; unsafe methods can invalidate caches | RFC 9110 §9; RFC 9111 §4.4 |
| Problem details use `application/problem+json` and a stable `type` URI | RFC 9457 §3 |
| `Sunset` is an HTTP-date hint scoped to the resource that returns it | RFC 8594 §3 and §5 |
| `Deprecation` is a Structured Field date and does not change behavior | RFC 9745 §2 and §5 |
| `Link` carries typed relations such as `next`, `prev`, `deprecation`, `sunset` | RFC 8288 §3 and §4.2 |
| `429` may include `Retry-After`; `428` requires a conditional request | RFC 6585 §3 and §4 |
| OpenAPI documents are JSON objects and may be YAML; path templating and operation IDs are normative | OpenAPI 3.2.1 §4 |
| JSON Schema 2020-12 defines validation vocabularies and schema evolution behavior | JSON Schema 2020-12 |
| Broken object-level authorization is the top API risk | OWASP API Security Top 10 2023, API1 |

## Recording new evidence

When adding a source, record the title, version or date shown on the page, the exact section used, the URL and the access date. Prefer the RFC Editor, the OpenAPI Initiative, the JSON Schema Organization and OWASP. Do not cite a search result, a blog summary or a generated snippet as primary evidence. Do not invent version numbers or dates.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9111, *HTTP Caching*, June 2022. https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 8594, *The Sunset HTTP Header Field*, May 2019. https://www.rfc-editor.org/rfc/rfc8594.html — accessed 2026-12-07.
- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- GraphQL Foundation, *GraphQL*. https://graphql.org/learn/ — accessed 2026-12-07.
- gRPC Authors, *Documentation*. https://grpc.io/docs/ — accessed 2026-12-07.
- Standard Webhooks, *Specification*. https://www.standardwebhooks.com/ — accessed 2026-12-07.
