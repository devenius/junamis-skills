# API design selection matrix

## When to load this reference

Load when an API request is broad enough that several styles could apply, when you must justify why a style is **not** used, or when composing a surface that mixes synchronous calls with events or streaming. Do not load it to justify loading every child.

## Selection procedure

1. **Name the consumer and the interaction.** "Partner pulls invoice status over HTTPS" is scoped. "Modernize the API" is not.
2. **Separate the interactions.** A product may need reads, commands, bulk export, a live feed and event notifications. Each gets its own decision.
3. **Score against consumer capability.** Browser, mobile SDK, internal service mesh and third-party integrator can run different tooling. A style the consumer cannot call is not a candidate.
4. **Check the operational shape.** Cacheability, payload size, connection lifetime, retries, ordering and delivery guarantees narrow the choice before preference does.
5. **Record the non-selection.** For each adjacent style, write one sentence naming the property that rules it out for this interaction.
6. **Cap the set.** Two styles is common for a product; three needs a distinct consumer or interaction per style. Four is a smell.
7. **Hand off the detail.** The selected child owns the model, errors and contract; cross-domain skills own implementation, security and rollout.

## Interaction matrix

| Interaction | Default style | Why | Avoid when |
|---|---|---|---|
| Resource read by many clients, cacheable | REST | Stable URLs, HTTP caching, broad tooling, easy debugging | The client needs a deeply nested projection in one round trip |
| Create/update/delete with clear identity | REST | Method semantics, status codes, `Location`, conditional requests | The operation is a long-running workflow with no immediate resource |
| Client-shaped read over many related entities | GraphQL | One typed graph, field selection, fewer round trips | The consumer is a service with a fixed, high-volume call pattern |
| Internal service call with strict schema and deadlines | gRPC | Compact typed messages, streaming, deadline propagation, codegen | The caller is a browser without a gRPC-web bridge or a partner without tooling |
| Large file or bulk export | REST with streaming or signed URL | HTTP range, content disposition and object storage fit | The data is small enough for a normal JSON response |
| Provider-initiated notification after a fact | Webhooks | Decouples producer and consumer; retries and replay are possible | The consumer needs an immediate answer or controls the cadence |
| Live, low-latency feed | gRPC streaming, SSE or WebSocket | Server push with an explicit stream contract | A poll every few minutes meets the requirement |
| Long-running job | REST job resource plus polling or callback | Durable state, cancellable, observable | The work reliably completes inside one request budget |

## Child matrix

| Child | Select when | Do not select when |
|---|---|---|
| `api-design-rest` | Resources have identities; HTTP semantics, caching, OpenAPI and broad client support matter; errors must be uniform. | The interaction is a graph query, a high-volume internal RPC or an event stream. |
| `api-design-graphql` | Clients need field selection over a graph; the schema is the product contract; authorization and complexity can be governed centrally. | A single resource read/write would be simpler; the consumer cannot use GraphQL; caching must be HTTP-native. |
| `api-design-grpc` | Service-to-service, typed protobuf contract, deadlines, streaming or strict field-number evolution. | Browsers or partners cannot run the tooling; the contract is primarily human-facing. |
| `api-design-webhooks` | The provider notifies consumers about events; signature, replay and retry policy are required. | The consumer needs a synchronous response or the provider cannot retry safely. |
| `api-design-versioning` | External consumers exist and a breaking change, deprecation or schema evolution is being planned. | The surface is private, unreleased and free to change. |

## Non-selection rules

- **No GraphQL for one read.** A graph adds schema, resolver, complexity and authorization machinery; use REST unless field selection or graph shape changes the consumer outcome.
- **No gRPC for browsers.** Without a gRPC-web bridge the consumer cannot call it; an HTTP/JSON surface is the contract, whatever the internal transport.
- **No webhooks for commands.** A webhook reports something that already happened. If the consumer needs admission control or an immediate result, use a synchronous call.
- **No REST for an unbounded graph.** If every client stitches five resources and discards most fields, measure the round trips before defending REST.
- **No versioning ceremony for an unreleased internal API.** Version when a consumer cannot change with you.
- **No style without a contract artifact.** If there is no schema, error model and compatibility note, the selection is not finished.

## Worked example: mixed surface

Request: "Expose orders to our web app, a partner and our analytics pipeline; partners also need shipment notifications."

- Web app reads and checkout: `api-design-rest` for resource reads, `POST /orders` and idempotent payment commands.
- Partner integration: same REST resources, but `api-design-versioning` for a published compatibility promise, API keys and deprecation policy.
- Analytics pipeline: bulk export over REST with a signed URL and a cursor; add `api-design-grpc` only if the pipeline needs a low-latency service contract.
- Shipment notifications: `api-design-webhooks` for provider-initiated events, signatures and replay windows.
- Not selected: GraphQL (no client-shaped graph requirement), gRPC streaming (no live feed requirement), a second version prefix for internal callers.
- Cross-domain: `backend-http-api` for handler mechanics, `backend-validation` for input bounds, `security` for object authorization, `devops-deployment` for canary and rollback.

## Selection checklist

- [ ] Every consumer and must-not-break client is named.
- [ ] Each interaction has exactly one style and one owner.
- [ ] Each adjacent style has a non-selection reason tied to a consumer or operational property.
- [ ] The cross-cutting error, identity, authorization and compatibility rules are recorded once.
- [ ] The first slice includes failure, unauthorized and retry/replay paths.
- [ ] Verification names a contract check and a consumer-level scenario.
- [ ] No child is selected only because it is popular or already loaded.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- GraphQL Foundation, *GraphQL Specification* and *GraphQL over HTTP*. https://graphql.org/learn/ — accessed 2026-12-07.
- gRPC Authors, *gRPC documentation* and *Status Codes*. https://grpc.io/docs/ — accessed 2026-12-07.
- Standard Webhooks, *Standard Webhooks specification*. https://www.standardwebhooks.com/ — accessed 2026-12-07.
- Repository composition model, `docs/composition.md`, read 2026-12-07.
