---
name: testing-contract
description: "Design and operate contract tests that keep independently deployed consumers and providers compatible: consumer-driven contracts, provider-schema and bidirectional checks, compatibility direction, provider states and CI promotion gates. Use when several services share an HTTP or event interface, a schema change may break a deployed consumer, or provider verification and can-i-deploy are failing. Does not own API design, integration provisioning or end-to-end journeys."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# Contract testing

Two services can each pass their own tests and still be incompatible. Contract testing makes the shared interface explicit, verifies it against the real provider, and blocks a change that a deployed consumer cannot survive. The hard part is not the tool: it is knowing which consumers exist, which direction compatibility must hold, and what the check still cannot prove.

## Purpose and activation

Activate when the task is to:

- stop breaking deployed consumers of an HTTP API, message topic or event stream;
- choose between consumer-driven contracts, a provider schema diff and a true integration test;
- judge whether a field, enum, default, nullability or error-shape change is compatible;
- add provider verification for a subset of consumers without an unbounded matrix;
- define provider states and authentication for verification without production data;
- repair a `can-i-deploy`-style gate, a stale contract or a provider-only failure;
- state what contract verification does not cover before a release.

Outcome: a named interface and consumer set, a contract style with reasons, a compatibility direction, provider verification evidence, a CI promotion gate and an explicit list of unverified risks.

## When not to use

- The task is checking one service against a real database, broker or container: use `testing-integration`.
- The task is a browser journey across services: use `testing-end-to-end`.
- The task is designing resources, status codes, error envelopes or a versioning policy: use `api-design-rest` or `api-design-versioning`.
- The task is a database migration or expand/contract schema rollout: use `database-migrations`.
- The task is deploying, rolling back or promoting an environment: use `devops-deployment`; this skill supplies the compatibility gate, not the pipeline mechanics.
- The task is designing roles, sessions or OAuth scopes: use `authentication` or `authentication-authorization`; this skill verifies the agreed auth shape.
- The task is installing or configuring a contract tool or broker: use its official documentation; installation is not this skill's contract.
- No consumer can be identified and no schema is versioned: stop and establish ownership before writing contracts.

## Project discovery

Record before choosing a style:

1. **Interface.** HTTP routes, GraphQL operations, gRPC methods or event subjects; the payload, status codes, headers, error shape and auth requirements.
2. **Consumers.** Every deployed client and service, its version, release cadence and whether it can change. Distinguish critical consumers from abandoned ones.
3. **Contract artifacts.** Consumer tests, published pacts, OpenAPI/JSON Schema/Avro/Protobuf files, a schema registry, generated clients and the current source of truth.
4. **Tooling and versions.** Contract library, broker or registry, schema validator and diff tool; read manifests and lockfiles rather than assuming a major.
5. **Provider topology.** Runtime, dependencies, test environment, startup cost, auth mechanism and whether the provider can run in CI.
6. **Compatibility policy.** What the rollout requires and who owns an intentional break, deprecation window and consumer migration.
7. **Pipeline.** Where contracts are published, where verification runs, how deployments are recorded and what blocks promotion today.
8. **Data constraints.** Which provider states exist, whether they use shared environments or personal data, and what synthetic data is available.

If the consumer set or compatibility policy cannot be established, say so. A contract that protects an unknown set of clients is a guess.

## Workflow

1. **Inventory the interface and consumers.** Write down each consumer, version and dependency. Remove services nobody runs before expanding the matrix.
2. **Choose the contract style.** Use the table below. Prefer consumer-driven contracts when a small set of consumers has concrete expectations; prefer schema diffing when the consumer set is broad, public or unknown; combine them when a break would be expensive.
3. **State compatibility direction.** Decide whether the rollout must let new providers serve old consumers (backward), old providers serve new consumers (forward), or both (full). Judge every change against that direction.
4. **Model only the consumer's dependency.** Capture fields, types, nullability, status codes, error discriminators and auth expectations the consumer actually uses. Do not encode internal implementation or the provider's full response by default.
5. **Define provider states.** Give each interaction a deterministic state, created through a supported seam, with ephemeral identities and no shared mutable environment. Include denied and not-found states where auth or existence is part of the contract.
6. **Verify against the real provider.** Run the provider at the revision under test with the contract's states and auth. Separate a contract mismatch from a broken state, missing dependency or environment failure in the report.
7. **Gate promotion.** Publish contracts on consumer change, verify on provider change, record deployments, and block incompatible promotion. Keep one documented override with an owner, reason and expiry.
8. **Review intentional breaks.** Require a deprecation plan, consumer migration evidence and a versioning decision. Never "fix" the contract by updating it to the provider's new output.
9. **Report.** State contract versions, consumers covered, provider revision, compatibility verdict, gate result and everything not verified.

### Contract style selection

| Style | What it proves | Best when | Cannot prove |
|---|---|---|---|
| Consumer-driven (pact-style) | The provider satisfies each published consumer expectation | A known set of consumers can publish and maintain contracts | Behavior no consumer described; wiring, auth policy, data migration |
| Provider schema (OpenAPI/JSON Schema/registry) | The provider's declared interface is internally consistent and diffable | The consumer set is broad, public or partly unknown | That any particular consumer tolerates the change |
| Bidirectional | Consumer expectations and provider schema agree | High-risk interface with both artifacts available | Runtime behavior beyond the modeled interaction |
| Full integration or E2E | Real wiring, auth, serialization and deployment config | The risk is composition, not the interface shape | Compatibility across every deployed consumer version |

### Compatibility direction

| Direction | Meaning | Typical rollout |
|---|---|---|
| Backward | New provider still serves old consumers | Provider deploys first; consumers migrate later |
| Forward | Old provider still serves new consumers | Consumers deploy first; provider catches up |
| Full | Both old and new combinations work | Rolling mixed-version fleet, or a rollback must stay safe |

Write the direction down before judging a change. An additive field is usually backward compatible but can break a strict forward consumer; a removed field is the reverse.

### Fast field-change screen

| Change | Default reading | Check before declaring safe |
|---|---|---|
| Add an optional response field | Usually backward compatible | Consumer rejects unknown fields; strict generated models |
| Remove or rename a field | Breaking | Every consumer version still deployed |
| Make an optional field required | Breaking for producers; may be safe for consumers | Which side produces the value |
| Add an enum value | Often compatible | Consumers switch exhaustively or persist the value |
| Remove an enum value | Breaking if any producer or stored row still uses it | Data, not only code |
| Change a type or format | Breaking unless widening is explicit | Parser, precision, timezone and locale |
| Change a default | Silent behavior change | Consumers relying on the old default |
| Change an error shape or status | Part of the contract | Error discriminators, retries and client branches |
| Change auth or scopes | Breaking | Every consumer's credential and role |

Contract tests do not prove performance, authorization policy, end-to-end wiring, UI behavior or data migration. Route those explicitly.

## Correctness, security, performance and operability

**Correctness.** Verify the consumer expectation, not the provider's current output. Assert status, headers, body shape and error discriminator that the consumer branches on. A provider refactor that preserves the contract must pass; a contract update that merely matches a break must fail review.

**Security.** Provider states must use synthetic identities and isolated tenants. Never point verification at production, copy live customer records or commit broker tokens. Treat auth requirements, forbidden responses and tenant boundaries as contract surface; a happy-path schema match does not prove them.

**Performance.** Keep verification bounded: one provider startup per suite where possible, states that do not rebuild the world, and a consumer matrix pruned to deployed versions. Contract tests are not load tests; do not infer capacity from them.

**Operability.** Make a failure say whether the contract, the provider state, the environment or the broker failed. Record the provider revision and contract version in the result. A broker outage is unknown, not a pass. An override must expire and name its owner.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Contract mirrors provider output | Every provider change passes after a contract update | Review contracts as consumer-owned expectations; reject self-fulfilling updates |
| Unbounded consumer matrix | Slow CI and failures for versions nobody deploys | Record deployments; archive contracts for retired consumers |
| Stale published contract | Gate blocks a release for an old consumer version | Confirm deployment state, then retire or re-verify deliberately |
| Provider state uses shared staging | Passes locally, fails intermittently in CI | Create state per interaction in an isolated environment |
| Verification proves business logic | Test asserts detailed internal outcomes | Keep contract scope to the interface; move logic to integration tests |
| Error and auth paths omitted | Only the success schema is checked | Add denied, not-found and malformed-response interactions |
| Enum change judged compatible | Consumer switch or stored value breaks | Inventory exhaustive consumers and persisted data |
| Event payload checked, delivery ignored | Key, headers, ordering or partitioning drift | Model the consumed envelope, not only the value schema |
| Broker or registry unavailable | Gate cannot compute a verdict | Fail closed, retry, or use the documented fallback; never record a pass |
| Gate bypassed silently | Release proceeds without a compatibility result | Require an explicit override with owner and expiry; audit it |
| Production data in provider states | Personal data in fixtures or logs | Stop; replace with synthetic state and rotate exposed credentials |

## Verification and completion criteria

Use the project's real commands and record the output:

- Consumer contract generation or schema lint for every changed consumer.
- Provider verification against the revision under test, with each named state and auth path.
- Compatibility verdict for the stated direction, including at least one denied or malformed interaction.
- Mutation check: introduce a breaking field change and confirm the gate fails, then restore.
- Stale-contract check: confirm every published contract maps to a deployed consumer version or a retirement decision.
- Promotion check: the gate blocks an incompatible version and permits a compatible one.

Complete when:

- the interface, consumer versions and compatibility direction are named;
- the chosen style is justified and its blind spots are stated;
- provider states are deterministic, isolated and privacy-safe;
- error, auth and negative paths are covered where they are part of the contract;
- the intentional-break process has an owner, deprecation plan and expiry;
- the gate result is evidence, not an assumption, and any skipped verification is reported as unknown.

## Related first-party skills

Load only what the task needs.

| Skill | Load when | Boundary |
|---|---|---|
| `testing` | Contract testing competes with other levels in the portfolio | Strategy and level economics |
| `testing-integration` | Real provider dependencies, containers or migrations are the risk | Provisioning and isolation |
| `testing-end-to-end` | The gap is wiring, auth handshake or a cross-service journey | Deployed-topology behavior |
| `testing-test-data` | Provider states need factories or synthetic fixtures | Data lifecycle |
| `testing-regression` | Reproducing a reported compatibility break | Failure reproduction |
| `api-design-rest` | The HTTP contract itself needs design or review | Resource, status and error model |
| `api-design-versioning` | A break needs a deprecation or versioning policy | Compatibility policy |
| `backend-http-api` | Headers, content negotiation or status semantics are in question | Server implementation |
| `database-migrations` | A data or schema change drives the interface change | Migration ordering |
| `devops-deployment` | The gate must attach to a rollout or rollback | Deployment mechanics |
| `security-privacy` | Provider state data classification or retention is unclear | Privacy policy |
| `message-queues-design` (planned) | Event delivery, ordering or key semantics matter | Messaging design |

## External recommendations

None. Use the official documentation for the installed contract tool, schema registry and specification format. No broker, vendor or SaaS is assumed, required or bundled.

## Sources

- Pact, *Documentation* (consumer-driven contracts, broker and verification; checked 2026-12-07): https://docs.pact.io/
- Pact, *Implementation guides* (language-specific APIs; verify the installed library major; checked 2026-12-07): https://docs.pact.io/implementation_guides
- Pact Broker, *can-i-deploy* (promotion gate concept; verify the installed CLI; checked 2026-12-07): https://docs.pact.io/pact_broker/can_i_deploy
- Martin Fowler, *Consumer-Driven Contracts* (checked 2026-12-07): https://martinfowler.com/articles/consumerDrivenContracts.html
- OpenAPI Initiative, *OpenAPI Specification v3.2.1* (checked 2026-12-07): https://spec.openapis.org/oas/latest.html
- JSON Schema Organization, *JSON Schema Draft 2020-12* (checked 2026-12-07): https://json-schema.org/draft/2020-12
- Apache Software Foundation, *Avro documentation* (schema evolution; checked 2026-12-07): https://avro.apache.org/docs/
- Confluent, *Schema Registry schema evolution* (compatibility levels; checked 2026-12-07): https://docs.confluent.io/platform/current/schema-registry/fundamentals/schema-evolution.html
- RFC 9457, *Problem Details for HTTP APIs*, July 2023 (error-shape contract; checked 2026-12-07): https://www.rfc-editor.org/rfc/rfc9457.html

Version-dependent note: contract-library APIs, broker CLI flags, registry compatibility defaults and schema formats change by major. Record the installed versions before copying an example or claiming a behavior.

## Reference map

| File | Load when |
|---|---|
| [Contract styles](references/contract-styles.md) | Choosing between consumer-driven, provider-schema and bidirectional checks, and scoping the consumer matrix |
| [Compatibility](references/compatibility.md) | Judging a field, enum, error or event change, or sequencing an expand/contract rollout |
| [Provider verification](references/provider-verification.md) | Defining states, auth, isolation and the publish-verify-promote workflow |
| [Failure modes](references/failure-modes.md) | A gate, provider verification or stale contract is failing or contested |
| [Sources](references/sources.md) | Checking a version, date or specification claim before citing it |
