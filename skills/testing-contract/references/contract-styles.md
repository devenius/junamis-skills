# Contract styles

## When to load this reference

Load when choosing how to protect an interface, deciding which consumers must publish contracts, or explaining what a contract check can and cannot prove. Use it with `testing-contract`; compatibility rules live in [compatibility](compatibility.md) and verification mechanics in [provider verification](provider-verification.md).

## 1. The three styles

| Style | Artifact | Direction of truth | Verification |
|---|---|---|---|
| Consumer-driven | Consumer-generated expectations, usually one contract per consumer | Consumer expectation constrains the provider | Provider replays each interaction against its real implementation |
| Provider schema | OpenAPI, JSON Schema, Avro, Protobuf or a registry subject | Provider declaration is the published interface | Schema lint, diff and registry compatibility check |
| Bidirectional | Consumer expectations plus a provider schema, compared in both directions | Both artifacts must agree | Consumer contract verification and schema comparison |

None of these is a substitute for running the real system. They protect the shape of an interface, not the wiring, deployment, authorization policy or data migration behind it.

## 2. What each style proves

**Consumer-driven contracts** prove that the provider still satisfies the specific requests and responses a named consumer depends on. They are strongest when the consumer set is known and each consumer can publish and maintain its expectations. They become noise when consumers publish generated snapshots of the provider's full response, because the contract then asserts the implementation rather than a need.

**Provider schema checks** prove that the declared interface parses, follows its own rules and has not changed in a way the chosen compatibility level forbids. They protect unknown or broad consumer sets well, but they only prove that the declaration is consistent. A schema can be compatible and still break a client that depends on an undocumented field or error string.

**Bidirectional checks** compare consumer expectations with the provider schema and fail when the two disagree. They catch the case where a consumer relies on a field the provider never declared, and the case where a provider removes something a consumer publishes. They cost more to maintain and only work when both artifacts are trustworthy.

## 3. Choosing by topology

| Situation | Default | Why |
|---|---|---|
| A few internal services with concrete clients | Consumer-driven | Each client's real expectation is the contract |
| Public API with many unknown clients | Provider schema plus a compatibility diff | You cannot collect contracts from every client |
| Partner integration with a pinned client | Consumer-driven for the partner, schema for everyone else | The pinned client is the expensive failure |
| High-value internal API with both artifacts available | Bidirectional | Catches undeclared dependencies and removals |
| Event stream with several consumers and a registry | Registry compatibility plus consumer checks for critical readers | Registry catches schema evolution; consumers catch semantic use |
| Single consumer that deploys with the provider | Cheapest integration or E2E test | A contract ceremony adds little over a real test |
| No versioning, no owner, no consumer inventory | Stop and establish ownership | Contracts without an owner rot into fiction |

Do not adopt consumer-driven contracts merely because a tool exists. The maintenance cost is the consumer matrix, not the library.

## 4. Scoping the consumer matrix

1. List every deployed consumer with its version and release cadence.
2. Mark consumers that cannot change quickly, parse strictly or persist the value.
3. Keep contracts for deployed and release-blocking consumers only.
4. Archive or delete contracts for retired services; record why.
5. Give each contract an owner and a last-verified date.
6. Review the matrix when a service is retired, split or moved to another team.

An unbounded matrix is a reliability problem: a gate that blocks releases for a service nobody runs teaches teams to bypass the gate.

## 5. Modeling an interaction

Capture what the consumer actually uses:

- the request method, path, query parameters and required headers;
- the response status and headers the consumer branches on;
- the body fields, types, nullability and enums the consumer reads;
- the error discriminator and status the consumer handles;
- the auth requirement and the role or tenant used;
- for events, the subject, key, headers and value fields the consumer reads.

Do not capture the provider's entire response, internal identifiers, database state or fields no consumer reads. A contract that is a copy of the provider response cannot fail for the right reason.

| Include | Exclude |
|---|---|
| Fields the client renders, stores or branches on | Internal audit columns |
| Status codes and error types the client handles | Stack traces and SQL detail |
| Auth scheme and required role | The provider's full permission model |
| Event key and consumed headers | Broker-internal metadata the consumer ignores |
| Nullability and enum values used | Every value the provider could ever emit |

## 6. Broker and registry workflow

A typical workflow, with names varying by tool:

1. **Publish** consumer contracts on merge, tagged with the consumer version and branch.
2. **Verify** the provider against the contracts for versions that are deployed or about to deploy.
3. **Record deployment** of each application version to each environment.
4. **Gate promotion** by asking whether the provider version is compatible with every consumer version in the target environment.
5. **Retire** contracts when the consumer is no longer deployed.

The gate must fail closed when the broker or registry cannot answer. A cached "compatible" result from an earlier run is not evidence for the current revision. If the tool cannot record deployments, say so and use an explicit version matrix instead of pretending the gate is authoritative.

## 7. Event schemas

Events add dimensions that a request/response schema check misses:

| Dimension | Question |
|---|---|
| Subject and version | Which subject does the consumer read, and which version is compatible? |
| Key | Does the consumer depend on key format, partitioning or ordering? |
| Headers | Are trace, content-type or schema-id headers consumed? |
| Value schema | Are fields added, removed, renamed or retyped? |
| Tombstone/delete | Does a null value mean delete, and does every consumer handle it? |
| Defaults | Does an absent field mean the old default or missing data? |
| Replay | Can an old event still be read after the schema change? |

Use the registry's compatibility level as a floor, not a complete proof. Confirm that consumers tolerate unknown fields, default changes and enum additions where the schema language permits them.

## 8. Selection record

For the chosen style, write down:

- interface and owner;
- consumers and versions covered;
- artifact location and version;
- compatibility direction;
- environments where verification runs;
- what remains uncovered;
- review date and retirement plan.

If any line is unknown, it is a risk to report, not a detail to omit.

## Sources

- Pact, *Documentation* (consumer-driven contracts and broker workflow; checked 2026-12-07): https://docs.pact.io/
- Pact, *Implementation guides* (checked 2026-12-07; verify the installed library major): https://docs.pact.io/implementation_guides
- Martin Fowler, *Consumer-Driven Contracts* (checked 2026-12-07): https://martinfowler.com/articles/consumerDrivenContracts.html
- OpenAPI Initiative, *OpenAPI Specification v3.2.1* (checked 2026-12-07): https://spec.openapis.org/oas/latest.html
- JSON Schema Organization, *JSON Schema Draft 2020-12* (checked 2026-12-07): https://json-schema.org/draft/2020-12
- Confluent, *Schema Registry schema evolution* (compatibility levels; checked 2026-12-07): https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html
