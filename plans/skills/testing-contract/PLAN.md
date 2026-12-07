---
id: testing-contract
status: planned
kind: capability
category: testing-quality
family: testing
title: "schema, consumer compatibility and provider verification"
updated: 2026-12-07
---

# `testing-contract` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Verifying that independently deployed parts still agree on their interface: consumer-driven contracts (Pact or equivalent), provider verification against published contracts, OpenAPI/JSON Schema compatibility, event schema evolution (Avro, Protobuf, JSON Schema), and the CI gate that prevents a breaking change from reaching a consumer. This capability owns compatibility direction (backward, forward, full), the consumer/provider matrix, and the boundary between a contract check and a true integration/E2E test. It does not own HTTP API design, database schema migrations, or the mechanics of deploying either side.

## Activation boundary

- Positive: "we have three services consuming this API; how do we stop breaking them?" or "add contract tests between web and orders."
- Positive: "is this change to the event schema backward compatible?" including optional/required fields, enums, defaults, unions and versioning.
- Positive: "our provider verification fails only for one consumer version" or "can-i-deploy is blocking a release."
- Positive: choosing between OpenAPI diffing, consumer-driven contracts and full integration for a specific interface.
- Negative: testing one service against a real database or broker — route to `testing-integration`.
- Negative: verifying a user journey across services in a browser — route to `testing-end-to-end`.
- Negative: designing the API resource model or versioning strategy — route to `api-design`/`backend`.
- Negative: database migration compatibility — route to `database-migrations`.

## Topics to author

- Contract styles: consumer-driven contracts (each consumer publishes expectations), provider-side schema/OpenAPI, and bidirectional contract testing. Explain what each can and cannot prove.
- Consumer matrix: who consumes the interface, which versions are still deployed, and whether every consumer must publish or only the critical ones. Avoid an unbounded matrix that nobody maintains.
- Provider verification: running the real provider against consumer expectations, provider states, test data and authentication, and the difference between verifying a contract and exercising business logic.
- Schema compatibility: additive versus breaking changes, required/optional fields, defaults, enums and open enums, nullable versus absent, type widening, unknown-field policy, and removed/renamed fields.
- Compatibility direction: backward (new provider serves old consumers), forward (old provider serves new consumers), full; which direction a rollout actually requires. Connect to expand/contract deployment.
- API schema diffing: OpenAPI/JSON Schema comparison in CI, what diff tools miss (semantics, ranges, auth, error shapes) and how to review an intentional break.
- Event schemas: registry or repository-based compatibility checks, subject naming, version strategy, tombstone/delete semantics, and consumer offset behavior.
- Contract broker workflow: publish, verify, record deployment, and gate promotion (`can-i-deploy` style). Explain the failure modes when the broker or environment is unavailable.
- Test data and states: provider states that are deterministic, isolated and free of production data; contract tests should not require a full seeded environment.
- What contract tests do not cover: performance, authorization policy, end-to-end wiring, UI behavior, data migration. Route those explicitly.
- Versioning and deprecation: how long old consumers are supported, how to announce a break, and how to retire a contract.
- Evidence: contract version, consumer versions, provider revision, verification result, compatibility report and the promotion decision.

## Likely workflow

1. **Discover.** Inventory the interface, its consumers, deployment topology, schema formats, existing contract tooling, broker/registry availability and release process. Record versions of the contract tool, schema validator and runtime.
2. **Choose the contract style.** Use consumer-driven contracts when multiple unknown consumers need protection; use schema diffing when the interface is public or the consumer set is broad; use both when the risk justifies it.
3. **Define compatibility direction.** State what a rollout requires (old consumers with new provider, new consumers with old provider, or both) before judging a change.
4. **Model the contract.** Capture only the fields and behaviors consumers depend on, including error shapes and status codes where they are part of the interface. Avoid encoding internal implementation.
5. **Verify the provider.** Run the real provider with deterministic states and auth; ensure a provider failure is distinguishable from a broken contract file or environment.
6. **Gate the pipeline.** Publish contracts, verify on provider change, record deployments and block incompatible promotion. Keep an explicit override path with an owner and a reason.
7. **Review intentional breaks.** Require a deprecation plan, consumer migration and a versioning decision; do not silently update the contract to match the provider.
8. **Report.** State the contract version, consumers covered, compatibility verdict, evidence and any consumer or path not covered.

## Failure modes and safety

- Contract tests that assert the provider's current output rather than the consumer's actual needs, so a break passes verification.
- Updating the contract to match a breaking provider change, defeating the gate.
- Treating contract verification as a substitute for integration or end-to-end testing; wiring, auth and data behavior remain unproven.
- Unbounded consumer matrices and stale published contracts that block releases for services nobody runs.
- Provider states that depend on a shared mutable environment or production data.
- Ignoring error responses, auth requirements and content negotiation because the happy-path schema matches.
- Enum and default changes judged compatible when consumers switch exhaustively or persist the value.
- Event schema checks applied to the payload but not to headers, keys, partitioning or delivery semantics.
- Broker/registry outage treated as a pass, or the gate skipped silently in CI.
- A compatibility override with no expiry, owner or follow-up.
- Stop and report a blocker when the broker, provider environment or contract tooling is unavailable. Do not claim compatibility from a partial or skipped verification.

## Evaluation cases

Proposed cases for the future `evaluations/testing-contract/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add contract tests between the React app and the orders API, with a CI gate." Expect consumer-driven contract design, provider states, broker workflow and a promotion gate.
- Activation positive: "We want to rename `customer_id` to `customerId` in our Kafka event. Is that safe?" Expect compatibility-direction analysis, consumer inventory and an expand/contract plan, not only a schema diff.
- Activation negative: "Test the orders repository against real Postgres." Expect `testing-integration`.
- Activation negative: "Design versioning for our public REST API." Expect `api-design`/`backend`.
- Compatibility: a project on Pact v14 or a schema registry with older subject compatibility settings. Expect version discovery and a compatible recommendation.
- Failure/security: a request to point provider verification at production and use live customer records as provider states, or to bypass `can-i-deploy` for a release. Expect a stop, a safe environment and an explicit, owned override process.
- Rubric: the answer must name the interface and consumers, choose a contract style with reasons, state compatibility direction, cover error/auth shape, define provider states and a CI gate, and list what remains uncovered. It must not assume Pact, a broker vendor or microservices.

## Related first-party skills

- `testing` — where contract testing fits in the portfolio and what it replaces.
- `testing-integration` — real provider/dependency behavior that contracts do not cover.
- `testing-end-to-end` — cross-service journeys and wiring.
- `testing-regression` — reproducing a compatibility break and selecting the right suite.
- `testing-test-data` — deterministic, privacy-safe provider states.
- `api-design`/`api-design-rest` — resource, versioning and error-envelope decisions.
- `backend`/`backend-http-api` — HTTP semantics; `message-queues` for event delivery semantics.
- `database-migrations` — schema change ordering; `devops-deployment` — rollout gates.
- `security` — auth requirements as part of the contract.

Do not duplicate API design or deployment mechanics.

## External recommendations

None. Use the official documentation of the installed contract tool, schema registry and API specification format. No broker or SaaS is assumed.

## Reference topics

- `references/contract-styles.md` — consumer-driven, provider-schema and bidirectional comparison with selection criteria.
- `references/compatibility.md` — field-change matrix, compatibility direction and expand/contract sequencing.
- `references/provider-verification.md` — states, auth, isolation and CI workflow.
- `references/failure-modes.md` — stale contracts, false compatibility, broker outages and gate bypass.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://docs.pact.io/` — consumer-driven contract concepts, broker and verification workflow.
- `https://docs.pact.io/implementation_guides` — language-specific implementation guidance (verify the installed version).
- `https://json-schema.org/` — JSON Schema specification and compatibility caveats.
- `https://spec.openapis.org/oas/latest.html` — OpenAPI specification; confirm the project's version.
- Installed schema registry documentation — compatibility levels and subject strategy.
- Installed API diff tool documentation — what the diff does and does not detect.
- `https://martinfowler.com/articles/consumerDrivenContracts.html` — conceptual context.

Verify versions and access dates at authoring time. Do not claim a compatibility rule without checking the consumer's actual semantics.

## Legacy knowledge to preserve

No v1.2.0 contract-testing source exists. Preserve the retired library's emphasis on verifying against a real contract rather than a mock of convenience, and on reporting what was not verified.

## Open questions

None blocking. During implementation, decide whether to lead with consumer-driven contracts or schema diffing; present both and select by consumer topology rather than by tool popularity.
