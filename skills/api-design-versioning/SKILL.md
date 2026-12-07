---
name: api-design-versioning
description: "Use when an API needs a compatibility policy, a versioning mechanism, a breaking-change classification, a safe schema evolution, a deprecation and Sunset plan, contract tests that catch regressions, or a rollout that retires an old version without surprises. Covers REST, GraphQL, gRPC and webhook surfaces; it designs the policy and evidence, not the server implementation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: api-design
  category: product-integrations
  kind: capability
---

# API versioning and compatibility

## Purpose and activation

Keep an API usable while it changes. The deliverable is a written compatibility promise, a change classification, a chosen version mechanism, an evolution and deprecation plan with dates, contract tests in CI, and a rollout and retirement sequence with a rollback.

Activate when:

- an external consumer cannot upgrade in lockstep with the provider;
- a field, type, enum, default, status code or error meaning is about to change;
- a team asks whether a change is breaking;
- two versions are served and nobody knows who still uses the old one;
- a deprecation notice was sent but usage did not fall;
- a schema registry, protobuf field number or GraphQL schema needs an evolution rule;
- a version is being retired and the safe sequence is unclear.

The task belongs here when the question is **what compatibility is promised, how it is preserved and how an old surface is retired**. It does not belong here when the question is what the new resource or schema should be.

## When not to use

- **Choosing REST, GraphQL, gRPC or webhooks.** Use `api-design`; this skill applies the chosen contract's compatibility rules.
- **Designing the new resource, operation or schema.** Use `api-design-rest`, `api-design-graphql`, `api-design-grpc` or `api-design-webhooks`; this skill governs the change, not the target shape.
- **Server implementation of routing, negotiation or dual serving.** Use `backend-http-api` and `backend-architecture`; this skill defines the contract and the required behavior.
- **Deployment, canary and rollback mechanics.** Use `devops-deployment`; this skill supplies the version gates and retirement criteria.
- **Incident response for a broken release.** Use `reliability-incident-response`; restore service, then resume the compatibility review.
- **Internal, unreleased APIs.** Version only when a consumer cannot change with the provider; ceremony without consumers is waste.
- **Authorization or data-residency policy.** Use `security`; this skill records only what changes in the contract.

## Project discovery

Record evidence before recommending a mechanism or a removal.

| Area | Evidence to collect |
|---|---|
| Surface and contract | REST/OpenAPI, GraphQL schema, protobuf files, webhook event schema; the exact versions and where the source of truth lives. |
| Versions in the wild | Every served version, its identifier, launch date and current consumer count. |
| Consumers | Known clients and SDKs, their release cadence, whether they pin versions, and which cannot change. |
| Usage telemetry | Requests by version, operation, client and API key; error rates; last-seen dates for inactive keys. |
| Published promise | Existing support window, notice period, deprecation policy, contractual or regulatory constraints. |
| Change in flight | The exact schema diff, status/error changes, default changes and data migration. |
| Tooling | Schema registry, protobuf compatibility checker, GraphQL schema diff, OpenAPI diff, contract-test harness. |
| Rollout path | Gateways, feature flags, blue/green, canary, dual-write, database support for both shapes. |
| Acceptance | The compatibility check, consumer fixture, telemetry threshold and retirement evidence. |

If the consumer inventory or usage telemetry is missing, do not schedule a removal. "Probably unused" is not evidence.

## Workflow

1. **Define the promise.** State what compatibility means per surface: which changes are allowed without notice, how much notice a breaking change gets, and how long a retired version stays available.
2. **Inventory versions and consumers.** List served versions, consumer counts, SDK versions and last-seen activity. Identify the must-not-break clients.
3. **Classify the change.** Use the tables below. For each changed element, decide compatible, conditionally compatible or breaking, and record the reason. Do not classify by version number.
4. **Choose the mechanism.** Select none, additive-only, media type, URI path, query parameter, header or date-based versioning per surface. Record the tradeoff; do not add a version prefix by reflex.
5. **Evolve the schema.** Apply the field and type rules for the surface: add optional fields, never reuse names or numbers, reserve removed identifiers, stage enum and default changes.
6. **Plan deprecation.** Announce with `Deprecation` and `Link rel="deprecation"`, set `Sunset` when a retirement date exists, publish a migration guide and contact the consumers with measured usage.
7. **Add contract tests.** Diff the schema, run backward-compatibility checks, validate consumer fixtures and test the old and new behavior in CI.
8. **Roll out and retire.** Serve both shapes, canary, watch adoption telemetry, keep a rollback, then remove the old path only after the notice period and a final usage check.
9. **Report.** Record the classification, mechanism, dates, evidence and anything not verified.

### Change classification

| Change | REST/HTTP | GraphQL | gRPC/protobuf | Webhooks |
|---|---|---|---|---|
| Add an optional response field | Compatible | Compatible | Compatible, new field number | Compatible if consumers ignore unknown fields |
| Add an optional request field with a safe default | Compatible if old servers ignore it | Compatible | Compatible | Compatible |
| Remove or rename a field | Breaking | Breaking | Breaking; never reuse the number | Breaking |
| Change a type or unit | Breaking | Breaking | Breaking; wire type change | Breaking |
| Make an optional field required | Breaking | Breaking for inputs | Breaking for inputs | Breaking |
| Add an enum value | Compatible for tolerant readers | Compatible for tolerant readers | Compatible if unknown values handled | Compatible for tolerant readers |
| Remove an enum value | Breaking | Breaking | Breaking | Breaking |
| Change a default, sort order or page size | Breaking in effect | Breaking in effect | Not applicable | Breaking in effect |
| Change an error code or status meaning | Breaking | Breaking | Breaking | Breaking |
| Add a new operation or type | Compatible | Compatible | Compatible | Compatible |
| Deprecate without removal | Compatible with notice | Compatible with notice | Compatible with notice | Compatible with notice |

A change is breaking when an existing consumer can observe different behavior without changing its code. The provider's compiler is not the test.

### Versioning mechanism

| Mechanism | Example | Strength | Cost |
|---|---|---|---|
| No version, additive only | Same URL, compatible evolution | Simplest; no routing matrix | Requires strict discipline and contract tests |
| URI path | `/v1/orders` | Obvious, easy to route and document | Duplicated routes; version becomes part of identity |
| Media type | `Accept: application/vnd.example.v2+json` | Keeps identity stable; content negotiation is standard | Harder for browsers, caches and casual consumers |
| Custom header | `X-API-Version: 2` | Stable URL | Easy to omit; proxies and caches may vary |
| Query parameter | `?version=2` | Easy to test | Pollutes cache keys and links; easy to forget |
| Date-based | `2026-12-07` | Aligns with a change calendar | A date is not a semantic promise; needs a change log |

Choose one primary mechanism per surface. A version identifier is not a substitute for a compatibility promise; it only selects behavior.

## Correctness, security, performance and operability

- **Compatibility is observable behavior.** Field presence, types, units, defaults, sort order, status codes and error meanings all count. A schema diff that ignores behavior is incomplete.
- **Never reuse identifiers.** Retired field names, protobuf numbers and enum values stay reserved forever; reuse silently corrupts old readers.
- **Deprecation does not change behavior.** `Deprecation` is a hint, not a shutdown; `Sunset` advertises when the resource may become unresponsive. Both need a migration path.
- **Notice needs a channel.** A header only reaches callers who inspect responses. Pair it with direct contact, docs and a changelog for must-not-break consumers.
- **Removal needs evidence.** Request counts by version and key, not ticket silence. Inactive keys may still be production integrations.
- **Security fixes can justify an exception.** A vulnerability may require faster retirement; document the exception, the risk and the compensating control.
- **Contract tests must run on every change.** A check that runs quarterly will not stop the release that breaks a consumer.
- **Rollback is part of the plan.** Keep the old schema and route deployable until the new one has demonstrated adoption.
- **Do not leak consumer data in telemetry.** Version dashboards need counts, not payloads or personal identifiers.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Version by reflex | `/v1` exists but no policy says what `v2` means | Write the promise and classification first; keep the prefix only if it selects behavior |
| Breaking change labeled minor | Old SDK fails after a patch release | Revert or add a compatibility layer; add a schema diff gate |
| Field number reuse | Old protobuf readers decode the wrong type | Reserve the number; add a new field; never reuse |
| Enum reuse | Removed value now means something else | Reserve the value; add a new one; version a closed enum |
| Deprecation without adoption | Usage flat after the notice | Measure by key; contact the long tail; extend the date rather than break silently |
| Sunset date passes with live traffic | Consumers fail on a date they missed | Restore the route, re-notice, set a new date; do not blame the header |
| Contract test uses mocks | Test passes, production breaks | Validate against the real artifact or a recorded consumer contract |
| Dual serving diverges | `v1` and `v2` return different business results | Share one domain core; adapt only the representation |
| Retirement without rollback | Old route deleted and a consumer appears | Keep a redirect or a read-only bridge for a defined window |
| Version matrix explosion | Many versions with no owner | Cap supported versions; publish a support window and retire on schedule |

The diagnostic catalogue with evidence and recovery lives in [failure modes](references/failure-modes.md).

## Verification and completion criteria

Run the project's checks and distinguish **passed**, **failed** and **not run**:

- **Schema diff:** the CI job detects removed fields, narrowed types, new required inputs, reused numbers and removed enum values.
- **Backward compatibility:** the old consumer fixture, generated client or recorded contract still validates against the new surface.
- **Behavioral compatibility:** defaults, sort order, pagination and error codes are unchanged or deliberately versioned.
- **Deprecation headers:** `Deprecation` and `Sunset` appear with valid dates; `Sunset` is not earlier than `Deprecation`.
- **Telemetry:** usage by version and key is visible and can prove adoption or the absence of traffic.
- **Rollout:** the old and new versions can run together; a canary and a rollback are defined.
- **Retirement:** the notice period elapsed, usage is below the agreed threshold and the old route is removed with a documented date.

Complete when the compatibility promise and mechanism are written, every change in flight is classified with evidence, deprecation has dates and a channel, contract tests run in CI, and retirement has a measured criterion and a rollback. A version number without a policy is not completion.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `api-design` | The surface style or cross-cutting contract is unresolved | Style and contract decisions |
| `api-design-rest` | The change is in resources, statuses, errors or OpenAPI | REST contract and OpenAPI |
| `api-design-graphql` | The schema, resolver contract or deprecation directive is involved | GraphQL evolution |
| `api-design-grpc` | Protobuf fields, numbers, reserved ranges or service versions are involved | Protobuf compatibility |
| `api-design-webhooks` | Event schema, signatures or delivery versions are involved | Event contract |
| `backend-architecture` | Dual serving, adapters or a multi-deployable split is required | Process and module boundaries |
| `backend-http-api` | Routing, content negotiation or version dispatch must be implemented | Server mechanics |
| `devops-deployment` | Canary, rollout, feature flags and rollback are needed | Deployment |
| `backend-testing` | Contract tests need a harness or CI layer | Test implementation |
| `security` | A vulnerability forces an accelerated retirement | Risk decision |
| `testing` (planned), `observability` (planned) | Strategy or usage telemetry is missing | Name the gap, do not invent |

## External recommendations

None. Compatibility and retirement follow the IETF HTTP specifications, the OpenAPI and JSON Schema specifications, and first-party guidance; no external skill is required, bundled or implied. First-party fallback: this skill, its references and the selected contract skill.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022. https://www.rfc-editor.org/rfc/rfc9110.html — accessed 2026-12-07.
- RFC 9745, *The Deprecation HTTP Response Header Field*, March 2025. https://www.rfc-editor.org/rfc/rfc9745.html — accessed 2026-12-07.
- RFC 8594, *The Sunset HTTP Header Field*, May 2019. https://www.rfc-editor.org/rfc/rfc8594.html — accessed 2026-12-07.
- RFC 8288, *Web Linking*, October 2017. https://www.rfc-editor.org/rfc/rfc8288.html — accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023. https://www.rfc-editor.org/rfc/rfc9457.html — accessed 2026-12-07.
- OpenAPI Initiative, *OpenAPI Specification v3.2.1*, 10 September 2026. https://spec.openapis.org/oas/latest.html — accessed 2026-12-07.
- JSON Schema Organization, *JSON Schema Draft 2020-12*, 16 June 2022. https://json-schema.org/draft/2020-12 — accessed 2026-12-07.
- OWASP, *OWASP API Security Top 10 — 2023*, API9. https://owasp.org/API-Security/editions/2023/en/0x11-t10/ — accessed 2026-12-07.

The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Writing the policy, classifying changes, choosing a mechanism and evolving REST, GraphQL, protobuf and event schemas |
| [Deprecation, contracts and rollout](references/deprecation-and-rollout.md) | Planning notice, `Deprecation`/`Sunset`, contract tests, dual serving and retirement |
| [Failure modes](references/failure-modes.md) | A version or retirement symptom needs a cause, evidence and a recovery path |
| [Sources](references/sources.md) | Confirming the exact RFC, OpenAPI or JSON Schema version and date behind a claim |
