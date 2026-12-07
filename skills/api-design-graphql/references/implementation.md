# GraphQL implementation guide

## When to load this reference

Load when GraphQL is already selected and you must produce the schema, resolver, authorization, batching, limit, error and introspection contracts.

## 1. Model the schema

GraphQL exposes a typed graph, not a database schema and not an RPC surface. Model the entities a consumer reasons about, the transitions it may perform and the relationships it may traverse.

| Domain fact | Schema shape | Avoid |
|---|---|---|
| A thing with a stable identity | Object type with an opaque `ID!` and a `node(id: ID!)` lookup | Exposing the primary key or a raw table |
| A one-to-many collection | A connection field with cursors and `pageInfo` | An unbounded list or a client-supplied `limit` only |
| A state transition | Mutation with an `Input` object and a payload type | A boolean-returning RPC or a status field update |

Nullability rules:

- Non-null (`!`) is a promise. If the resolver cannot produce the value, the error propagates to the nearest nullable parent, which may null a whole object or list.
- Use nullable fields where partial data is useful and a failure is local. Do not mirror database `NOT NULL` blindly; nullability is about response failure behaviour.

Identity rules:

- Prefer an opaque, globally unique ID. A global `node(id:)` field needs the same object-level authorization as a direct field.
- Never let a client supply an owner or tenant. Derive it from context and validate the object belongs to that scope.

Mutation shape:

```graphql
input CancelOrderInput { orderId: ID!, reason: String }
type CancelOrderPayload { order: Order, userErrors: [UserError!]! }
type Mutation { cancelOrder(input: CancelOrderInput!): CancelOrderPayload! }
```

Return the affected object plus typed user errors; do not return a bare boolean or signal a business rejection through an exception.

## 2. Resolver contract

A resolver is a function of `(parent, args, context, info)` that returns a domain value, a promise or a typed error. It is not a controller.

| Concern | Contract |
|---|---|
| Return value | The declared type or a promise for it; never a `Response`, status code or transport envelope |
| Context | Authenticated principal, tenant, request-scoped loaders, correlation ID and cancellation signal; built once per request |
| Input | Already coerced and validated by the execution engine; still validate business invariants and resource ownership |
| Errors | Raise a typed domain error carrying a code and safe message; the server maps it to a GraphQL error |
| Side effects | Mutations own their transaction boundary; query resolvers do not write |
| Ordering | Query siblings may run in parallel; mutation root fields run serially in document order |

Resolver anti-patterns:

- Passing the HTTP request into every resolver so each one parses headers or cookies again.
- Returning a database row and letting the default resolver expose every column.
- Catching every error and returning `null`, which hides failures and defeats null propagation.
- Building a new loader per field resolution instead of per request, which defeats batching.

## 3. Authorization

Authorization is part of the schema contract because a client can select any field, alias or node path.

| Layer | Rule | Test |
|---|---|---|
| Object | Verify ownership or tenant for every ID argument, node lookup and nested reference | Wrong-tenant caller cannot read or mutate the object |
| Field | Check the field that reads the protected value, including computed fields | Direct selection of the protected field is denied |
| Edge | Check the relationship, not only the node; an edge can reveal existence or membership | Caller cannot traverse an edge to a forbidden node |
| Mutation | Check permission for the transition, not only for the object type | Caller with read access cannot perform an admin-only transition |

Denied-result policy: choose one and document it. Null plus coded error keeps the rest of the response useful; a not-found error hides existence when that is sensitive; a forbidden error is appropriate only when existence is not secret. Do not alternate per resolver; a caller should be able to predict the outcome.

## 4. Batching and N+1

The N+1 problem appears when a list of `n` objects resolves a child that issues one data-source call per object. The contract fix is request-scoped batching plus caching.

```text
Request
  → PostLoader.load(postId) for each post
  → batch function receives [id1, id2, ... idN]
  → one query or service call with an IN clause or batch API
  → results returned in the same key order
```

Rules:

- One loader instance per request and tenant. Sharing across requests leaks data and defeats cache isolation.
- The batch function must preserve key order and return one result per key, including `null` for missing rows.
- Cap keys per batch; split large batches rather than issuing an unbounded `IN` list.
- Cache within the request only. A cross-request cache needs explicit invalidation and tenant-safe keys.
- Verify with a realistic selection such as `posts(first: 50) { author { name } }`, counting calls or spans, not by reading code.

## 5. Demand control

Set limits before execution, where possible, and enforce execution timeouts as a backstop.

| Control | What it measures | Failure it prevents |
|---|---|---|
| Depth | Maximum field nesting | Cyclic or deeply nested selections |
| List nesting | Maximum nested list depth separately | Exponential data growth |
| Breadth/aliases | Top-level fields and repeated aliases | Shallow but wide amplification |
| Batch size | Operations or queries per HTTP request | Batching brute-force and bypass of request limits |
| Page size | Maximum `first`/`last`, with a default | One field returning an unbounded set |
| Complexity/cost | Weighted field cost per operation | Expensive shallow selections |

Static analysis cannot price every resolver. Document the weights, measure hot operations, and revisit the budget when a resolver becomes expensive.


## 6. Error model

GraphQL separates request errors from execution errors.

| Situation | Response shape | Transport status (GraphQL over HTTP draft) |
|---|---|---|
| JSON malformed | No GraphQL result | `400` |
| Document unparseable | No `data`, `errors` populated | `400` |
| Validation failure | No `data`, `errors` populated | `422` |
| Operation cannot be determined | No `data` | `422` |
| Execution error, nullable field | `data` with `null` field plus `errors` | `200` (or the draft's `294` for partial success) |
| Execution error, non-null propagation | `data` may be `null` at a parent plus `errors` | `2xx` while data is present |
| Authentication/authorization rejection | Documented error result | `401`/`403` where no partial data is possible |
| Mutation over `GET` | No execution | `405` with `Allow` |
| Unsupported content type | No execution | `415` |

Error entries carry a safe `message`, `locations`, `path` and an `extensions` map with a stable `code`. Clients branch on the code, never on prose. Log the cause; never return a stack trace, SQL, internal host or another tenant's identifier.

## 7. Persisted and trusted documents

- **Persisted documents** replace a full query string with a server-known identifier, usually a hash, and allow an allowlist.
- **Trusted documents** are persisted documents approved through code review and deployed with the client. They suit first-party clients.
- Automatic persisted queries (APQ) are a client/server convention, not a ratified standard. Verify both sides support the same protocol.
- Persisted documents are not authorization. A replayed approved operation still needs per-object and per-field checks.
- Reject unknown document IDs explicitly; do not silently fall back to executing the supplied document under an allowlist policy.

## 8. Introspection policy

| Consumer and environment | Policy | Note |
|---|---|---|
| First-party, production, trusted documents | Disable introspection and GraphiQL; keep schema docs in the developer portal | Obscurity is supplementary, not a control |
| Partner or public schema with a discovery promise | Allow introspection, with rate limits and authorization as needed | The schema is public by contract |
| Internal tooling | Allow for an approved identity or network path | Tooling is not a reason to open the public surface |

Disabling introspection does not stop field guessing or error suggestions; mask suggestions and errors and rely on authorization.

## Sources

- GraphQL Specification Project, *GraphQL Specification, September 2026 Edition*, 2026-11-12. https://spec.graphql.org/September2026/ — accessed 2026-12-07.
- GraphQL Specification Project, *GraphQL over HTTP* (Working Draft). https://graphql.github.io/graphql-over-http/draft/ — accessed 2026-12-07.
- GraphQL Foundation, *Security*. https://graphql.org/learn/security/ — accessed 2026-12-07.
- OWASP, *GraphQL Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/GraphQL_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API1 and API3. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.
