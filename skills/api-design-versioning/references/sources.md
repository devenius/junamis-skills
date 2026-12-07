# Versioning sources

## When to load this reference

Load when a compatibility or retirement recommendation depends on a specific specification version, when you must verify a header's syntax before citing it, or when recording what was reviewed for a deprecation decision.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| RFC 9110, *HTTP Semantics* | STD 97, June 2022 | Resource behavior, statuses, conditional requests | Opened 2026-12-07 |
| RFC 9745, *The Deprecation HTTP Response Header Field* | Standards Track, March 2025 | `Deprecation` syntax, `deprecation` link relation, relationship to `Sunset` | Opened 2026-12-07 |
| RFC 8594, *The Sunset HTTP Header Field* | Informational, May 2019 | Sunset date semantics and scope | Opened 2026-12-07 |
| RFC 8288, *Web Linking* | Proposed Standard, October 2017 | `Link` relation types | Opened 2026-12-07 |
| RFC 9651, *Structured Field Values for HTTP* | September 2024 | Date syntax used by `Deprecation` | Opened 2026-12-07 |
| RFC 9457, *Problem Details for HTTP APIs* | July 2023 | Error compatibility | Opened 2026-12-07 |
| OpenAPI Specification | v3.2.1, 10 September 2026 | Schema diff, `deprecated`, operation evolution | Opened 2026-12-07 |
| JSON Schema | Draft 2020-12, 16 June 2022 | Additive and breaking schema changes | Opened 2026-12-07 |
| GraphQL specification | Living specification | Field/argument removal and `@deprecated` | Opened 2026-12-07 |
| Protocol Buffers language guide | proto3, living documentation | Field numbers, reserved ranges, wire compatibility | Opened 2026-12-07 |
| OWASP API Security Top 10 | 2023 edition | Version inventory and deprecated endpoints (API9) | Opened 2026-12-07 |

## Version-dependent advice

- **`Deprecation` syntax.** RFC 9745 uses a Structured Field date: `Deprecation: @1688169599`. Do not write an HTTP-date in this header. `Sunset` still uses an HTTP-date.
- **`Sunset` ordering.** RFC 9745 requires the `Sunset` timestamp not to be earlier than `Deprecation`. A contradiction is a bug, not a style choice.
- **OpenAPI deprecation.** `deprecated: true` marks an operation or schema; it does not remove it and does not define a date. Pair it with the HTTP headers and a changelog.
- **Protobuf.** Wire compatibility depends on field numbers and wire types, not field names. `reserved` prevents reuse but does not make a removed field safe to reinterpret.
- **GraphQL.** `@deprecated` keeps a field resolvable; removing it is a schema-breaking change for clients that still send the field.
- **Webhooks.** A schema change that alters serialization can break signature verification even when the JSON semantics are equivalent. Verify over the raw body.

## Claim-to-source map

| Claim | Source |
|---|---|
| `Deprecation` is an Item Structured Header whose value is a Date | RFC 9745 §2.1 |
| Deprecation does not change resource behavior | RFC 9745 §5 |
| `Sunset` is an HTTP-date hint and applies to the resource returning it | RFC 8594 §3 and §5 |
| `Sunset` must not be earlier than `Deprecation` | RFC 9745 §4 |
| `rel="deprecation"` and `rel="sunset"` are link relations | RFC 9745 §3; RFC 8594 §6 |
| Structured Field dates use `@` plus Unix seconds | RFC 9651 §3.3.7 |
| `Link` serializes typed relations | RFC 8288 §3 |
| OpenAPI marks operations deprecated without removing them | OpenAPI 3.2.1 §4.10 |
| Protobuf field numbers must not be reused; reserved ranges prevent reuse | Protobuf Language Guide, proto3 |
| Deprecated API versions expand the attack surface and inventory risk | OWASP API Security Top 10 2023, API9 |

## Recording new evidence

Record the title, version or date shown on the page, the section, the URL and the access date. Prefer the RFC Editor, the OpenAPI Initiative, the JSON Schema Organization, the GraphQL specification, the protobuf documentation and OWASP. Do not cite a blog summary or a generated snippet as primary evidence. Do not invent a publication date or a version number.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- RFC 8594, *The Sunset HTTP Header Field*, May 2019. https://www.rfc-editor.org/rfc/rfc8594.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- RFC 9651, *Structured Field Values for HTTP*, September 2024. https://www.rfc-editor.org/rfc/rfc9651.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- GraphQL Foundation, *GraphQL Specification*. https://spec.graphql.org/ — accessed 2026-12-07.
- Protocol Buffers, *Language Guide (proto3)*. https://protobuf.dev/programming-guides/proto3/ — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
