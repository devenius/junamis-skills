# Trade-offs and decision tables

## When to load this reference

Load when comparing options rather than applying a rule: monolith versus services, sync versus async, granularity, consistency model, or migration strategy. Tables are starting points; the drivers and constraints decide.

## 1. Monolith, modular monolith or microservices

| Option | Strength | Cost | Choose when |
|---|---|---|---|
| Simple monolith | Fast to build and debug, one deploy, strong transactions | Coupling, one failure domain, one scaling unit | Small team, unclear domain, short horizon |
| Modular monolith | In-process boundaries, one deploy, still simple ops | Discipline must be enforced, one runtime | Domain being learned, team wants speed, extraction likely later |
| Microservices | Independent deploy, scaling and failure isolation per service | Distributed data, latency, platform, on-call, versioning | Boundaries proven, teams can own services, operations mature |
| Event-driven services | Temporal decoupling, buffering, multiple consumers | Eventual consistency, ordering, replay, schema evolution | Async workloads, many reactions to the same fact |

Decision test: name the requirement that a monolith cannot meet. "It feels modern" is not one. Count the operational units you can actually staff.

## 2. Communication style

| Style | Strength | Cost | Use when |
|---|---|---|---|
| Synchronous request/response | Immediate answer, simple to reason about | Coupling, latency, cascading failure | The caller needs the result now |
| Asynchronous messaging | Decoupling, buffering, retries | Eventual consistency, ordering, duplicates | Work can complete later, bursts must be absorbed |
| Event notification | Producer stays ignorant of consumers | Hard to see the whole flow | Many independent reactions |
| Command message | Explicit intent, one handler | Caller knows the target | A specific action must be requested |
| Streaming | High volume, replay, many consumers | Operations and schema burden | Analytics, pipelines, event sourcing |

Default to sync for the user's immediate answer and async for everything that can wait or fan out.

## 3. Service granularity

| Granularity | Strength | Cost |
|---|---|---|
| Coarse (few services) | Fewer hops, simpler ops, easier consistency | Less independence, larger blast radius |
| Medium (capability-sized) | Balanced ownership and operations | Needs clear boundaries |
| Fine (nano-services) | Maximum theoretical isolation | Chatty, many deploys, no owner, high platform cost |

Start coarse. Split when a proven reason appears: a team needs its own cadence, a component needs its own scaling, or a failure must be contained.

## 4. Consistency

| Model | User experience | Cost | Use when |
|---|---|---|---|
| Strong, local transaction | Immediate and correct | Bounds the aggregate/service size | The invariant must never break |
| Saga with compensation | Status visible, eventual result | Compensation design, partial states | Multi-service workflow |
| Eventual read model | Fast reads, possibly stale | Staleness, rebuild | Queries across owners |
| Distributed transaction | Atomic across services | Availability, coupling, limited support | Almost never across service boundaries |

State the divergence window and what the user sees during it. "Eventually consistent" without a bound is not a design.

## 5. Saga coordination

| Option | Strength | Cost |
|---|---|---|
| Choreography | Loose coupling, no coordinator | Implicit flow, cycles, hard debugging |
| Orchestration | Explicit flow, easier recovery | A coordinator to build, deploy and own |
| Process manager | Handles timeouts and humans | More state and operations |

Use orchestration for complex or long-running flows; choreography for simple, few-step reactions.

## 6. Data migration

| Option | Strength | Cost |
|---|---|---|
| Shared database first, then split | Fast initial extraction | Ownership ambiguity, hidden coupling |
| Dual write | Both paths updated | Inconsistency, need reconciliation |
| Change data capture | Low disruption, ordered stream | Operational complexity, schema coupling |
| Strangler facade | Reversible, incremental | Facade maintenance, latency |
| Big-bang cutover | Simple end state | Highest risk, no rollback |

Prefer a reversible step with reconciliation over a clean diagram.

## 7. Resilience settings

| Setting | Too low | Too high | Anchor |
|---|---|---|---|
| Timeout | False failures under load | Resource exhaustion | Caller latency budget |
| Retry count | Transient failure escapes | Retry storm | Idempotency plus backoff |
| Breaker threshold | Flaps on noise | Slow to protect | Failure rate over a window |
| Open duration | Hammers recovering dependency | Long degraded period | Dependency recovery time |
| Concurrency limit | Underutilization | One dependency exhausts the process | Measured capacity per dependency |

## 8. Decision record

Record: drivers, options (including "stay monolithic"), chosen option, consequences, owner, review trigger and evidence that would reopen it. Do not reduce the choice to a weighted score with invented weights; name the attributes that dominate and the condition under which the ranking changes.
