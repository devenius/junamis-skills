# GraphQL failure modes

## When to load this reference

Load when a GraphQL API is slow, returns the wrong shape, leaks data or behaves differently under a malicious selection. Each row names the evidence to collect before changing the schema or the server, so the fix addresses the contract rather than one symptom.

## Diagnostic table

| Failure | Symptom | Evidence to collect | Recovery |
|---|---|---|---|
| N+1 fan-out | Latency and query count rise with page size | Trace spans per resolver; data-source call count for one list-with-children selection | Add a request-scoped batch loader with bounded batches; re-measure |
| Loader cache leak | One tenant sees another tenant's field | Loader instance lifetime and cache key; tenant in context | Key by tenant and request; never reuse a loader across requests |
| Over-deep query | One request stalls the process | Document depth, list depth, execution duration, cost | Enforce depth and list-nesting limits before execution; add a timeout |
| Alias amplification | A shallow document issues hundreds of expensive calls | Top-level field and alias counts; resolver counts | Limit aliases/top-level fields; add cost analysis |
| Batch bypass | A batched request exceeds per-request rate limits | Operations per HTTP request and total cost | Cap operations per request; price the whole batch |
| Missing field authorization | A caller reads a protected value through another path | Which resolver returns the value; selection used | Check on the field and every node/edge path; add a negative selection test |
| Object-ID trust | Changing an ID reveals another object | Resolver's ownership/tenant filter | Authorize the object in the resolver; return not found or denied by policy |
| Introspection assumption | Someone claims the schema is hidden, so it is safe | Environment introspection policy and error verbosity | Treat introspection as supplementary; enforce authorization and mask errors |
| Error leakage | `errors[].message` contains SQL, a stack trace or an internal host | Serialized error response; server log for the same request | Mask in production; keep detail in logs with a correlation ID |
| Non-null cascade | One failed child nulls the whole object or list | Schema nullability along the failing path; response `data` | Revisit nullability; return code-bearing errors on nullable fields |
| Partial response treated as failure | Client discards useful data because `errors` is present | Response has both `data` and `errors` | Document partial-success handling; branch on `path` and `extensions.code` |
| Request error with data | Validation failure returns a `data` key | Response shape for parse/validation cases | Return request errors without `data`; align transport status |
| Stale persisted document | Client sends an ID the server no longer knows | Document ID, deploy version, allowlist state | Deploy schema and allowlist together; reject unknown IDs explicitly |
| Schema drift | SDL and runtime behaviour disagree | Published SDL vs introspection or generated diff | Generate or diff in CI; one schema source of truth |
| Non-null input added | Old clients fail validation after a deploy | Schema diff for input fields | Make new input optional with a safe default, or version the operation |
| Enum expansion surprise | Client crashes on an unknown enum value | Client enum handling; schema diff | Treat enums as open where clients may lag; document unknown handling |

## Error taxonomy to agree before debugging

| Class | Produced by | Has `data`? | Client action |
|---|---|---|---|
| Transport failure | Proxy, TLS, malformed HTTP | No GraphQL response | Retry or fail at the transport layer |
| Parse error | Document cannot be parsed | No | Fix the document |
| Validation error | Document invalid against the schema | No | Fix the document or variables |
| Operation selection error | Missing or ambiguous operation name | No | Send exactly one named operation |
| Variable coercion error | Variables do not match definitions | No | Fix the variables |
| Resolver/domain error | A field failed during execution | Yes, possibly partial | Inspect `path` and `extensions.code`; retry only if the code says so |
| Authorization error | Policy denied the field or object | Depends on field nullability | Do not retry; fix access |
| Rate/cost rejection | Demand control | No execution | Back off or reduce the operation |

If the team cannot say which class a failure belongs to, the error contract is incomplete. Fix the contract before tuning the server.

## Review checklist

- Every resolver that accepts an ID checks ownership or tenant.
- Every protected field checks authorization at the field, not only at the parent.
- Lists are connections or have a documented maximum; `first` is bounded.
- Depth, breadth/alias, batch, page-size, cost and timeout limits are configured and tested.
- A realistic list-with-children selection is traced and issues a bounded number of calls.
- Loaders are per request and per tenant; batch size is capped.
- Errors carry a stable `extensions.code`; production messages are masked.
- Nullability matches the intended partial-failure behaviour.
- Persisted/trusted document policy is explicit, and unknown IDs are rejected or handled deliberately.
- Introspection and GraphiQL policy matches the consumer contract and environment.
- The schema diff is reviewed as a compatibility change, not only as code.

## Recovery order

1. Stop the harm: rate-limit or disable the offending operation, or roll back the schema deploy.
2. Preserve evidence: the document, variables (redacted), cost, trace, error response and server log for one request.
3. Classify: demand, authorization, data access, error contract or compatibility.
4. Apply the smallest contract fix; do not add a second limit that hides an unbounded resolver.
5. Add a regression test that fails on the original document or scenario.
6. Re-measure and record what was not checked.

## Sources

- GraphQL Specification Project, *GraphQL Specification, September 2026 Edition* (validation, execution, response and error sections), 2026-11-12. https://spec.graphql.org/September2026/ — accessed 2026-12-07.
- GraphQL Specification Project, *GraphQL over HTTP* (request errors, execution errors, partial success and status guidance; Working Draft), accessed 2026-12-07. https://graphql.github.io/graphql-over-http/draft/
- GraphQL Foundation, *Security* (depth, breadth, complexity, trusted documents, error masking), accessed 2026-12-07. https://graphql.org/learn/security/
- GraphQL Foundation, *Response* and *Error Handling*, accessed 2026-12-07. https://graphql.org/learn/response/
- OWASP, *GraphQL Cheat Sheet* (batching attacks, access control, introspection, excessive errors), accessed 2026-12-07. https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html
- OWASP, *OWASP API Security Top 10 — 2023*, API1, API3 and API4, accessed 2026-12-07. https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- RFC 9110, *HTTP Semantics*, June 2022 (status codes and method semantics used by GraphQL over HTTP). https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
