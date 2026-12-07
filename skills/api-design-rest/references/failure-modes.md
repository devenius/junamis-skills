# REST failure modes

## When to load this reference

Load when a REST surface behaves in a way the contract did not promise: a consumer breaks after a release, a status or error cannot be interpreted, paging loses rows, OpenAPI disagrees with the service, or a caller reaches data it should not. Each row names the evidence to collect and the smallest recovery.

## Resource and method failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Paths read like functions | `/getOrder`, `/order/create` | Route table and handler names | Re-model as nouns; move the verb to the method or a command subresource |
| `GET` changes state | Side effect in a read handler | Request that repeats and observes a write | Move the effect to `POST`/`PUT`; add a repeat-read test |
| `POST` used for replacement | No `PUT` design | Duplicate rows on retry | Introduce conditional `PUT` or keyed `POST`; migrate consumers |
| `PATCH` accepts arbitrary JSON | Merge semantics undefined | Patch document and resulting state | Name JSON Merge Patch or JSON Patch; reject unknown shapes |
| Delete behavior changes | `204` and `404` mixed across endpoints | Repeated-delete responses | Pick one rule per surface and document it |
| Nested path without scoping | Child ID is globally addressable | Cross-parent request succeeds | Nest only where the parent scopes authorization; otherwise use a top-level resource |
| Resource leaks storage fields | ORM entity serialized directly | Response versus response schema | Introduce a DTO; test that internal keys are absent |

## Status and error failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Client cannot tell validation from auth failure | `200 {error}` or `500` for both | Status and body for each failure | Map each domain error to one status and problem type |
| `detail` changes break clients | Machine data in human text | Client parser and fixtures | Move data to typed extensions; keep `detail` advisory |
| Problem `status` differs from the HTTP status | Body built without response context | Origin and gateway response | Generate from the response; test through the gateway |
| Two error formats on one surface | Legacy and new handlers coexist | Captured responses by route | Choose one model; adapt old routes at the boundary |
| `429` has no retry guidance | Header omitted | 429 response | Add `Retry-After` and a documented limit |
| `503` used for a local bug | Catch-all error handler | Logs and response | Return `500`; reserve `503` for unavailability or overload |
| Error echoes the request body | Validation message includes the payload | Response with a password or token | Redact; return a field pointer and safe message only |

## Collection failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Duplicate rows across pages | Offset over a changing set | Two pages captured during an insert | Switch to a keyset cursor with `(sortKey, id)` |
| Missing rows across pages | Sort is not unique or cursor is exclusive incorrectly | Boundary rows around the cursor | Add a unique tie-breaker; define inclusive/exclusive boundary |
| Cursor is forgeable | Cursor is raw JSON or a database ID | Decoded cursor | Sign or encrypt it; validate sort fields and expiry |
| Deep offset times out | Large scan | Query plan by offset | Cap offset; move to keyset or an export job |
| Page exceeds the maximum silently | Limit capped without a signal | Response metadata | Document capping or return a problem; never lie about the size |
| Unknown filter ignored | Parser drops unrecognized keys | Request with a typo | Reject unknown filters or document ignore behavior |
| `total` is wrong | Count races with data | Count versus page contents | Label as an estimate or compute from a snapshot |

## OpenAPI and drift failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| Document lists a removed field | Hand edit after generation | Diff between schema and response | Regenerate or validate in CI; make one side authoritative |
| Generated client fails to compile | Breaking schema change in a minor release | Generated diff and consumer build | Revert or version the change; fix the release gate |
| Linter passes, runtime rejects | Schema dialect mismatch (3.0 vs 3.2) | `openapi` field and failing keyword | Correct the dialect; test with the same toolchain as consumers |
| Examples contain real data | Copied from production | Example payload | Replace with synthetic values; add a secret scan |
| Missing problem responses | Only `200` documented | Operations without `4xx`/`5xx` | Add the shared problem schema to every operation |
| `operationId` duplicates | Copy-paste between paths | Linter output | Make IDs unique; regenerate clients |

## Authorization and data failures

| Symptom | Likely cause | Evidence | Recovery |
|---|---|---|---|
| ID swap reads another tenant | Object-level check missing or after fetch | Two-tenant request and query | Scope the query by tenant/owner; return `404`; add a negative test |
| Field visible to the wrong role | Operation-level auth only | Serialized payload per role | Omit or null restricted fields; enforce at serialization |
| Forbidden returns `403` where existence is sensitive | Inconsistent non-disclosure policy | Responses for existing versus absent objects | Choose one convention and apply it |
| Cache serves one user's data to another | `Cache-Control: public` on authenticated data | CDN headers and a two-user request | Use `private`/`no-store`; add `Vary` where needed |
| Rate limit bypassed through a proxy | Limit enforced only in one instance | Multi-instance test | Move the counter to a shared store; document the scope |

## Diagnostic sequence

1. Reproduce with the consumer's exact request, headers and credential scope.
2. Capture the status line, response headers, body, `requestId` and the matching server log.
3. Compare with the written contract and the OpenAPI operation; note which one is wrong.
4. Classify the failure: model, method, representation, status/error, collection, schema drift, authorization or implementation.
5. Fix the owning layer. Do not change the status code to hide a missing authorization check.
6. Add a regression test at the consumer boundary and record what was not exercised.

## Stop conditions

Stop and report `blocked` when the consumer set is unknown, the contract has no owner, the authorization model is undefined, or the OpenAPI dialect cannot be established. Do not claim a contract or drift check passed unless it ran.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9111, *HTTP Caching*, June 2022. https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012. https://www.rfc-editor.org/rfc/rfc6585.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API1, API3 and API4. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
