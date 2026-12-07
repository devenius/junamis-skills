# GraphQL design sources

## When to load this reference

Load when a GraphQL recommendation depends on a specific specification edition, server feature, draft status or date, or when recording what was reviewed for a schema decision. This register separates ratified specification text from working drafts and implementation behaviour.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| GraphQL Specification | September 2026 Edition, released 2026-11-12 | Type system, execution, response, introspection, validation | Opened 2026-12-07 |
| GraphQL Specification | October 2021 Edition | Older server comparison; pre-September-2026 features | Referenced |
| GraphQL over HTTP | Current Working Draft (2026) | Media types, GET/POST rules, status codes, partial success | Opened 2026-12-07 |
| GraphQL Foundation, *Security* | Page current 2026 | Trusted documents, depth, breadth, complexity, introspection, errors | Opened 2026-12-07 |
| GraphQL Foundation, *Authorization* | Page current 2026 | Field and object authorization guidance | Opened 2026-12-07 |
| GraphQL Foundation, *Pagination* | Page current 2026 | Connection model and cursor fields | Opened 2026-12-07 |
| OWASP GraphQL Cheat Sheet | Current page, 2026 | Query limits, batching attacks, access control, secure defaults | Opened 2026-12-07 |
| OWASP API Security Top 10 | 2023 edition | Object and property authorization, resource consumption | Opened 2026-12-07 |
| RFC 9110, *HTTP Semantics* | June 2022 | Methods, statuses, content negotiation | Opened 2026-12-07 |
| RFC 6585, *Additional HTTP Status Codes* | April 2012 | `429` and `Retry-After` where rate limits apply | Referenced |
| RFC 9457, *Problem Details for HTTP APIs* | July 2023 | Comparison only; GraphQL keeps its own error object | Referenced |

## Version-dependent advice

- **Specification edition.** The September 2026 edition is the latest release; a working draft dated November 2026 also exists. A server may implement an earlier edition. Name the edition and the server library version before relying on a feature.
- **`@oneOf` input objects.** Ratified in the specification but not necessarily supported by every server version. Verify the server and codegen before using it in a public contract.
- **Incremental delivery (`@defer`, `@stream`).** Support varies by server and client. Do not present it as universally available; verify the installed stack.
- **GraphQL over HTTP media types.** `application/graphql-response+json` is the response media type in the working draft; many clients still send `Accept: application/json`. Decide the compatibility stance explicitly.
- **Partial success status.** The working draft recommends a custom `294` status alongside `application/graphql-response+json`; clients that use that media type should read the body, not the status. Do not assume intermediaries preserve `294`.
- **Persisted documents.** Standardisation work is in progress; automatic persisted queries (APQ) are a community convention, not a ratified standard. Verify client/server protocol compatibility.
- **Introspection.** The specification defines the introspection system; disabling it is a server policy, not a specification feature. Behaviour and configuration differ by server.
- **Error `extensions`.** The specification reserves an extensions map but does not standardise codes. A team convention is required; do not cite an imagined universal code list.

## Claim-to-source map

| Claim | Source |
|---|---|
| A request is parsed and validated before execution | GraphQL Specification §5 and §6 |
| Query fields may execute in parallel; mutation root fields execute serially | GraphQL Specification §6.3.4 |
| A non-null field error propagates to the nearest nullable parent | GraphQL Specification §6.4.4 |
| The response may contain both `data` and `errors` | GraphQL Specification §7.1.1 |
| Introspection exposes `__schema` and `__type` | GraphQL Specification §4 |
| A `GET` must not execute a mutation | GraphQL over HTTP §4.3 |
| `application/graphql-response+json` is the GraphQL response media type | GraphQL over HTTP §3.1 and §5.1 |
| Validation failure should return `422`; parse failure `400` | GraphQL over HTTP §5.4 |
| Trusted documents are persisted documents approved by the provider | GraphQL Foundation, *Security* |
| Depth, breadth and batch limits defend against cyclic and batch attacks | GraphQL Foundation, *Security*; OWASP GraphQL Cheat Sheet |
| Broken object-level authorization is the top API risk | OWASP API Security Top 10 2023, API1 |

## Recording new evidence

Record the title, the edition or draft status shown on the page, the section, the URL and the access date. Prefer the GraphQL specification site, the GraphQL Foundation, the GraphQL-over-HTTP repository and OWASP. Do not cite a search result, a vendor blog or a generated snippet as primary evidence. Do not invent a specification edition, feature support, CVE or benchmark.

When a claim depends on the server library rather than the specification, record the library version and the page that documents the option. A specification guarantee and a server implementation detail are not interchangeable.

## Sources

- GraphQL Specification Project, *GraphQL Specification, September 2026 Edition*, released 2026-11-12. https://spec.graphql.org/September2026/ — accessed 2026-12-07.
- GraphQL Specification Project, *GraphQL Specification, October 2021 Edition*. https://spec.graphql.org/October2021/ — accessed 2026-12-07.
- GraphQL Specification Project, *GraphQL over HTTP* (Working Draft). https://graphql.github.io/graphql-over-http/draft/ — accessed 2026-12-07.
- GraphQL Foundation, *Security*. https://graphql.org/learn/security/ — accessed 2026-12-07.
- GraphQL Foundation, *Authorization*. https://graphql.org/learn/authorization/ — accessed 2026-12-07.
- GraphQL Foundation, *Pagination*. https://graphql.org/learn/pagination/ — accessed 2026-12-07.
- GraphQL Foundation, *Response*. https://graphql.org/learn/response/ — accessed 2026-12-07.
- OWASP, *GraphQL Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
