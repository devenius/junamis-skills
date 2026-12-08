---
name: software-architecture-microservices
description: "Use when deciding, designing or reviewing a microservice architecture: defining service contracts and ownership, checking that services can be deployed independently, assigning data per service, isolating failures with timeouts, bounded retries, circuit breakers, bulkheads and idempotency, choosing consistency trade-offs such as sagas and eventual consistency, and judging honestly when a monolith is the better choice."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-architecture
  category: foundation
  kind: capability
---

# Microservices architecture

## Purpose and activation

Produce a service architecture whose parts can be changed, deployed and failed independently, with explicit contracts, owned data, and failure behavior that has been designed rather than discovered in an incident.

Activate when:

- a system or subsystem is being split into services, or an existing service architecture is being reviewed;
- independent deployment, team autonomy, isolated scaling or fault isolation are claimed requirements;
- service contracts, data ownership or cross-service consistency need a decision;
- failure handling (timeouts, retries, circuit breakers, idempotency, queues) is missing or ad hoc;
- a team is about to adopt microservices and needs to know whether the preconditions exist.

Deactivate when the task is only in-process module structure, domain-model internals, a deployment pipeline, a single API's schema detail, or a live incident.

## When not to use

- The domain is still being learned and independent deployment is not a proven need: use `software-architecture-modular-monolith` and keep the option to extract later.
- The task is package or module boundaries inside one deployable: use `software-architecture-modular-monolith`.
- The task is entities, aggregates or bounded contexts: use `software-architecture-domain-modeling`.
- The task is capacity, load or cost: use `software-architecture-scalability`.
- The task is CI/CD mechanics, environments or rollout: use `devops-deployment`.
- The task is a detailed REST, gRPC or GraphQL contract: use `api-design` and its capabilities.
- The task is threat modeling or authorization design: use `security` and `authentication-authorization`.
- The task is a live outage: use incident response first; return here for structural follow-up.
- The task is a broad style comparison with no distributed-system focus: use the `software-architecture` family entry point.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Services | Inventory, purpose, owner, repo, deploy unit, runtime, and whether each can deploy alone today. |
| Contracts | API schemas, event schemas, versions in use, consumer lists and compatibility policy. |
| Data | Store per service, schema/table ownership, who writes each data set, shared databases, replication and retention. |
| Failure behavior | Timeouts, retry policy, circuit breakers, bulkheads, rate limits, idempotency keys, dead-letter handling and fallbacks. |
| Consistency | Which operations span services, what is eventually consistent, and what the user sees in between. |
| Operations | Observability (traces, metrics, logs), SLOs, alerting, on-call, rollback, runbooks and environment parity. |
| Platform | CI/CD, service template, discovery, gateway, secrets, identity, message broker and cost model. |
| Organization | Team ownership, cognitive load, release cadence, and which boundaries already exist in the business. |
| Constraints | Latency budget, availability target, compliance, data residency and vendor limits. |

Record what is observed versus assumed. A service inventory without owners and data ownership is only a list of repositories.

## Workflow

1. **Test the premise.** State the drivers as measurable needs: which team must deploy independently, which component must scale separately, which failure must be contained, which cadence differs. If the only driver is fashion, stop and consider a modular monolith.

2. **Decide the deployment unit.** Choose a candidate boundary from business capability, bounded context, data ownership and transaction boundary. Prefer a boundary that a team can own end to end. Avoid one service per entity, per table or per technical layer.

3. **Draw the data ownership map.** Assign one writer per data set. Prefer a private schema per service even on shared hardware; a separate server only when load or compliance demands it. Cross-service joins become API composition or read models, not shared tables.

4. **Specify contracts.** For each service: synchronous API (schema, status and error model, versioning), asynchronous events (name, payload, ordering key, delivery guarantee), and who owns each contract. Require backward compatibility across the deployment window and consumer-driven contract tests.

5. **Design for failure.** For every remote call define:
   - a timeout shorter than the caller's budget;
   - a bounded retry policy with backoff and jitter, only for transient and idempotent operations;
   - a circuit breaker with a stated open/half-open policy and a fallback or fast failure;
   - a bulkhead or concurrency limit so one dependency cannot exhaust the caller;
   - an idempotency key or deduplication rule for anything that can be retried or delivered twice;
   - what the user sees when the dependency is unavailable.

6. **Choose consistency explicitly.** Prefer a local transaction per service. For workflows that span services use a saga (choreography or orchestration) with compensating actions, or accept a bounded eventual-consistency window with a visible status. Avoid distributed transactions across services; if one seems necessary, revisit the boundary first.

7. **Check independent deployability.** For each service ask: can it build, test, deploy and roll back without releasing another? A shared database, a lockstep release train, a mandatory synchronous chain or a shared library with breaking changes means the boundary is cosmetic. Name it a distributed monolith and either restore the coarse boundary or finish the split.

8. **Make it observable.** Require correlation IDs propagated across calls and messages, RED/USE metrics per service, dependency health, structured logs, and traces that show the cross-service path. Define SLOs and error budgets per user journey, not only per service.

9. **Operate and evolve.** Define ownership, on-call, dashboards, runbooks, backup/restore, upgrade policy and deprecation process for every service. Version contracts, run expand/contract migrations, and retire services deliberately.

10. **Record the decision.** Write an ADR with alternatives, including "stay monolithic", and the consequences. Set a review trigger such as scale, team count or failure rate.

### When a monolith is better

| Signal | Prefer |
|---|---|
| Small team, one release cadence, unproven domain | Modular monolith |
| Strong transactional consistency across the whole workflow | Monolith or a few coarse services |
| No observability, CI/CD or on-call maturity | Build the platform first, or stay monolithic |
| Latency-critical chain with many synchronous hops | Fewer, coarser services |
| Tight budget and few operators | Monolith with clear modules |
| Independent scaling or fault isolation is proven for one area | Extract that area only |

Microservices trade operational complexity for organizational and failure isolation. They do not remove complexity; they move it.

## Correctness, security and operations

- Authenticate and authorize at the service that owns the resource, not only at the gateway. Propagate a verified identity, never a trusted header from the client.
- Use least-privilege identities per service for databases, queues and buckets. Rotate secrets; do not bake them into images.
- Classify data per service and minimize what crosses a boundary. Events and logs are data exports.
- Encrypt in transit between services and at rest where the platform supports it. Verify TLS rather than disabling it.
- Enforce rate limits and request size limits at the edge and per dependency; protect both the caller and the callee.
- Make consumers idempotent and producers reliable. Use an outbox or comparable pattern when a database change and an event must both happen.
- Bound queues and set a dead-letter policy; an unbounded queue hides an outage.
- Version-dependent: retry/timeout defaults, breaker implementations, broker delivery semantics and framework clients differ by product and major version. Verify against the installed versions.

## Failure modes and recovery

- **Distributed monolith.** Separate repositories, shared database or lockstep releases. Recovery: restore a coarse boundary or complete the data and contract split.
- **Chatty synchronous chain.** One user action fans out through many hops. Recovery: merge related capabilities, cache, use async where the user does not need an immediate answer.
- **Unbounded retries / retry storm.** A failing dependency is hammered by every caller. Recovery: cap attempts, add backoff and jitter, add circuit breakers, and shed load.
- **Missing timeout.** Threads and connections pile up behind a hung dependency. Recovery: set a budget-derived timeout at every hop and test it.
- **Non-idempotent retry.** A charge or order is duplicated. Recovery: idempotency keys, unique constraints, deduplication and consumer tests.
- **Saga without compensation.** A failed step leaves inconsistent state. Recovery: design compensating actions, make them idempotent, and expose status.
- **Shared database.** Independent deployment is impossible and schemas become a coordination point. Recovery: assign ownership, introduce APIs/views, migrate one data set at a time.
- **Contract break.** A producer deploys and a consumer fails. Recovery: expand/contract, consumer-driven tests, dual-publish, and a rollback plan.
- **Nano-services.** Many tiny services with no owner and high call overhead. Recovery: merge by capability and ownership.
- **Event soup.** Events are unstructured, unowned and consumed by hidden readers. Recovery: an event catalogue, schema registry, ownership and versioning.
- **Ignoring the platform.** Services without traces, alerts or runbooks become unoperable. Recovery: fund the platform or reduce the number of units.
- **Blind decomposition.** Splitting an unproven domain. Recovery: stop, return to a modular monolith, learn the boundaries, extract only what is proven.

When blocked, report which premise is unproven, which service lacks an owner, and what evidence could not be obtained. Do not claim a service is independently deployable without a rehearsal.

## Verification and completion criteria

The design is complete for the task when:

- every claimed driver is stated as a measurable need and maps to a structural choice;
- each service has an owner, a contract, a data set it exclusively writes, and a deploy path;
- each remote dependency has a timeout, a retry rule, a breaker or fast-fail policy and a user-visible fallback;
- each cross-service workflow states its consistency model, compensation and idempotency;
- an independent-deploy rehearsal has been run or is explicitly listed as not run;
- contract tests exist for each producer/consumer pair;
- failure injection covers a dependency outage, latency and duplicate delivery in a non-production environment;
- observability and on-call ownership exist for every deployment unit;
- an ADR records the choice, the rejected monolith option and the review trigger;
- no check is reported as passed unless it was actually run.

Methods, as applicable: dependency-graph inspection, consumer-driven contract tests, duplicate-delivery tests, dependency kill/latency injection, load test at a stated profile, deploy-and-rollback rehearsal, trace completeness review, and a cost estimate from the service inventory. Report the exact command or method and the observed result, or state that it was not run.

## Related first-party skills

Load on demand; none is mandatory.

- `software-architecture`: framing drivers and comparing styles before committing.
- `software-architecture-modular-monolith`: the safer starting point and the source of a proven seam.
- `software-architecture-domain-modeling`: bounded contexts and aggregates that justify service and data boundaries.
- `software-architecture-scalability`: capacity and bottleneck analysis once the topology is chosen.
- `software-architecture-system-design`: broader system shape and quality attributes.
- `api-design` and its capabilities: concrete contract design once boundaries are agreed.
- `database` and `database-transactions`: ownership, consistency and transaction semantics.
- `reliability` and `devops-deployment`: SLOs, rollout, rollback and on-call once the units exist.
- `security` and `authentication-authorization`: identity propagation and trust boundaries.
- `technical-documentation`: service catalogue, contracts and runbooks.

## External recommendations

None specific to this capability. The `software-architecture` family entry point carries the general architecture recommendations (`pocock-requirements`, `jsm-engineering`) when they apply; microservice architecture adds none. Recommendations are optional and never bundled.

## Sources

- Sam Newman, *Building Microservices*, 2nd edition, O'Reilly, 2021 (independent deployability, service boundaries, communication, data, failure, operations).
- Sam Newman, *Monolith to Microservices*, O'Reilly, 2019 (migration and seams).
- Martin Fowler and James Lewis, "Microservices", 2014, <https://martinfowler.com/articles/microservices.html>.
- Martin Fowler, "MonolithFirst", 3 June 2015, <https://martinfowler.com/bliki/MonolithFirst.html> (opened 2026-12-08).
- Martin Fowler, "MicroservicePremium", 2015, <https://martinfowler.com/bliki/MicroservicePremium.html>.
- Martin Fowler, "Circuit Breaker", 6 March 2014, <https://martinfowler.com/bliki/CircuitBreaker.html> (opened 2026-12-08).
- Chris Richardson, "Pattern: Database per service", <https://microservices.io/patterns/data/database-per-service.html> (opened 2026-12-08).
- Chris Richardson, "Pattern: Saga", <https://microservices.io/patterns/data/saga.html> (opened 2026-12-08).
- Microsoft, "Circuit Breaker Pattern", Azure Architecture Center, <https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker> (opened 2026-12-08; page updated 2026-11-24).
- Michael Nygard, *Release It!*, 2nd edition, Pragmatic Bookshelf, 2018 (circuit breakers, bulkheads, stability patterns).
- Mark Richards and Neal Ford, *Fundamentals of Software Architecture*, O'Reilly, 2020.
- Simon Brown, C4 model, <https://c4model.com/introduction>; ADR practice, <https://adr.github.io/>.
- Sources checked 2026-12-08. Verify product-specific defaults against the installed versions.

## Reference map

- [Method and design techniques](references/method.md): load when defining service boundaries, contracts, failure policy or a migration sequence.
- [Trade-offs and decision tables](references/tradeoffs.md): load when comparing consistency models, communication styles, granularity or monolith versus services.
- [Failure modes and diagnostics](references/failure-modes.md): load during a review, an incident follow-up or when a service architecture is not behaving independently.
- [Sources and verification](references/sources.md): load when citing, checking currency or recording what was actually reviewed.
