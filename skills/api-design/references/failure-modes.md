# API contract failure modes

## When to load this reference

Load when a contract change or review has a cross-boundary symptom: a consumer breaks after a "safe" release, two clients disagree about an error, a schema validates but integration fails, or a style decision is being defended with preference instead of evidence. Each row names the cause, the evidence to collect and the recovery.

## Selection and boundary failures

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| Browser client cannot call the new API | gRPC or a protocol the consumer cannot negotiate | Consumer runtime, available transports, proxy support | Add an HTTP/JSON facade or choose REST; keep one contract source |
| Every client makes five calls and discards fields | REST chosen for a graph-shaped need | A real client trace with request count and payload sizes | Measure round trips; consider a projection, compound document or GraphQL |
| Events are polled every second | Webhooks available but not used, or delivery was unreliable | Event volume, delivery log, consumer retry behavior | Define webhook retries and replay; keep polling as a documented fallback only |
| A style is used for one endpoint and abandoned | Style chosen per team preference | Interaction inventory, consumer list, maintenance owner | Re-select by interaction; do not run two styles without a distinct consumer |
| GraphQL used for a single read | Fashion or "future flexibility" | Schema size, number of clients, actual query shapes | Replace with the simpler HTTP resource; keep the schema only if field selection is real |

## Contract and error failures

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| Client cannot distinguish two failures | Errors differ per endpoint or use prose only | Captured responses for validation, auth, conflict and dependency failure | Adopt one problem type per condition; map status and stable code |
| Client parses `detail` and breaks on a wording change | Machine data placed in human text | Client code and fixtures | Move machine data into a typed extension; keep `detail` advisory |
| `status` in the body disagrees with the status line | Hand-built error object | Gateway and origin response traces | Generate the body from the response context; test through the proxy |
| Error response leaks SQL, stack or hostname | Exception passed through | Error payloads from a staging failure | Log detail server-side; return a stable safe message; add a leak test |
| Unknown field rejected by an old client | Additive change still broke a strict consumer | Consumer parser version and error | Document additive evolution; give consumers a tolerant-reader requirement |
| Validation accepted an unknown field | Schema is permissive or strips silently | Request schema, mass-assignment test | Reject or explicitly whitelist; derive server-owned fields |

## Identity, authorization and data failures

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| Caller reads another tenant's object by changing an ID | Object-level authorization missing or applied after fetch | The query, the ownership check, a two-tenant request | Filter by tenant/owner in the data read; return not found; add negative test |
| Field visible to a role that should not see it | Authorization only at operation level | Response for each role, field-level policy | Omit or null restricted fields; test the serialized payload |
| IDs are reused after deletion | Sequence or recycled natural key | Deletion and creation traces | Use opaque non-reused IDs; document reference stability |
| Enum change breaks a client | New value not in the client's closed set | Consumer enum handling and telemetry | Add values only with a tolerant-reader contract; version a closed enum |
| Deep filter causes a slow query or timeout | Filter grammar passed to storage unbounded | Query plan, filter input, latency percentiles | Whitelist and bound filters; add limits and indexes |

## Collection and pagination failures

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| Duplicate or missing rows while paging | Offset pagination over a changing set | Two consecutive pages during a write | Switch to a keyset cursor with a unique tie-breaker |
| Deep page becomes slow | Large offset scan | Query plan and latency by page depth | Cap offset, use keyset, or move to export |
| `total` changes between pages | Exact count on a live dataset | Count query and timestamps | Label the count as an estimate or remove it |
| Invalid cursor silently returns page one | Cursor parsing falls back | Request/response for tampered and expired cursors | Return `400` with a problem type; never guess |
| Page size unbounded | No maximum or ignored client value | Request with a huge limit | Enforce a maximum and document truncation |

## Compatibility and change failures

| Symptom | Likely cause | Evidence to collect | Recovery |
|---|---|---|---|
| "Minor" release breaks an old SDK | Change was breaking under the published policy | Diff of schema, status codes and defaults; consumer error | Revert or add a compatibility layer; classify before merge |
| Old version disappears without notice | No inventory or retirement process | Gateway logs by version, support tickets | Restore the route, publish deprecation and sunset, add telemetry |
| Consumer misses deprecation | Notice lived in a changelog nobody reads | Response headers, docs, contact list | Send `Deprecation`/`Sunset` headers and a migration guide |
| Contract and implementation drift | Schema generated once, then hand-edited | CI diff between schema and running service | Make one source of truth; fail CI on drift |
| Contract test passes but production fails | Test used mocks with a different schema | Test fixture versus deployed schema | Validate against the real artifact or a recorded contract |

## Diagnostic sequence

1. Reproduce with the consumer's actual request and credential scope, not an admin token.
2. Capture the status line, headers, body and correlation ID together.
3. Compare the observed behavior with the written contract; if none exists, write the current behavior down first.
4. Classify: selection, representation, error, authorization, collection, compatibility or implementation.
5. Fix the smallest layer that owns the defect; do not rewrite the style to hide a status-mapping bug.
6. Add a regression test at the consumer boundary and record what remains unverified.

## Stop conditions

Stop and report `blocked` when the consumer set is unknown, a must-not-break client has no owner, the authorization model is undefined, or the change cannot be classified against a compatibility policy. Do not invent a consumer requirement or claim a contract test passed without running it.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- RFC 9111, *HTTP Caching*, June 2022. https://www.rfc-editor.org/rfc/rfc9111.html — accessed 2026-12-07.
- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API1, API3, API5 and API9. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
