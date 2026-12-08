# Method and design techniques

## When to load this reference

Load when you are actually shaping services: finding boundaries, assigning data, writing contracts, setting resilience policy, designing a cross-service workflow, auditing independent deployability or sequencing a migration. The main skill states the workflow; this file supplies the detail.

## 1. Boundary discovery

Use several independent signals and keep boundaries where they agree:

- **Language and rules**: a bounded context with its own vocabulary and invariants.
- **Data**: a data set with one clear writer and a consistency boundary.
- **Transactions**: work that must be atomic stays together.
- **Change cadence**: parts that change for different reasons or on different schedules.
- **Team ownership**: a team that can own build, run and on-call end to end.
- **Failure domain**: a component whose failure must not take down the rest.
- **Scaling**: a component with a genuinely different load profile.

Do not split by technical layer, by entity or by database table. A useful test: can you state the service's job in one sentence without "and"? If not, it may be two services or one.

## 2. Data ownership

For every data set record: owner service, writer, readers, schema, retention, classification, backup and restore owner.

Options when one database server must be shared:

| Option | Isolation | Overhead | Use when |
|---|---|---|---|
| Private tables per service | Weak but enforceable by grants | Lowest | Early migration, small team |
| Schema per service | Clear ownership | Low | Default on shared hardware |
| Database server per service | Strongest | Highest | Compliance, load or failure isolation |

Enforce with database users and grants, not convention. Cross-service queries become API composition or a read model maintained from events.

## 3. Contracts

For each interface define:

- **Sync**: method/path or RPC name, request and response schema, error model, status codes, timeout, idempotency, auth, versioning and deprecation policy.
- **Async**: event name, meaning, payload, schema version, ordering key, delivery guarantee, retention, consumer list and duplication policy.

Rules: contracts are owned by the producer but tested by consumers; additive change first; never repurpose an existing field; publish a schema registry or equivalent catalogue; keep a compatibility window across the deployment.

## 4. Resilience policy

Set the caller's budget first, then derive the rest:

1. **Budget**: the latency the caller can afford for this dependency, including its own work.
2. **Timeout**: less than the budget, and shorter than the caller's own timeout. Every hop has one.
3. **Retries**: only transient errors, only idempotent operations, bounded attempts, exponential backoff with jitter, and a cap on total time. Retries multiply load; state the amplification.
4. **Circuit breaker**: failure threshold, open duration, half-open trial count, and what happens when open (fail fast, cached value, degraded feature, queue).
5. **Bulkhead**: concurrency or connection limit per dependency so one slow dependency cannot exhaust the process.
6. **Rate limit**: protect the callee and the caller; return a clear signal.
7. **Idempotency**: key per logical operation, stored with the result, unique constraint as the last line of defense.
8. **Fallback**: what the user sees, and whether it is correct or only available.

Test each policy by injecting latency and errors, not by reading the configuration.

## 5. Cross-service workflows

| Approach | How it works | Strength | Cost |
|---|---|---|---|
| Saga, orchestration | A coordinator sends commands and tracks state | Explicit flow, easier to reason about | Coordinator is a component to own |
| Saga, choreography | Services react to each other's events | Loose coupling, no central point | Hard to see the whole flow, cyclic reactions |
| Process manager | Stateful long-running coordinator | Handles humans and timeouts well | More state to operate |
| Eventual read model | Project events into a query store | Fast reads, decoupled | Staleness and rebuild cost |
| Two-phase commit | Distributed transaction | Strong atomicity | Availability, coupling, poor support |

For each workflow document: steps, local transaction per step, compensating action per step, idempotency, timeout, terminal states, who can see the status, and how a stuck saga is repaired. Prefer the smallest number of steps that satisfies the business rule.

## 6. Independent-deployability audit

For each service, answer yes/no with evidence:

- builds and tests from its own repository or module without another service's source;
- deploys without releasing another service;
- owns its schema and can migrate it independently;
- has no mandatory synchronous call that must be released in lockstep;
- can roll back without rolling back a peer;
- has its own on-call owner and dashboard.

Any "no" is a finding. Common causes: shared database, shared library with breaking changes, coordinated schema migration, a shared release train, or a synchronous chain with no fallback.

## 7. Migration sequence

When moving from a monolith:

1. Pick a seam with low coupling and a clear owner.
2. Add tests around the behavior at the seam in the monolith.
3. Introduce an internal interface and route calls through it.
4. Extract behind a facade or anti-corruption layer; keep the monolith path.
5. Move data with a defined owner and a synchronization strategy (dual write or change data capture, with reconciliation).
6. Shadow or compare outputs; cut over with a feature flag.
7. Delete the old path only after evidence and a rollback window.
8. Repeat, or stop when the remaining monolith is coherent.

Do not start with the hardest capability. Do not extract without a rollback.

## 8. Observability and operations

- Propagate a correlation/trace id across sync and async boundaries.
- Emit per-service request rate, errors, duration, saturation and dependency health.
- Define user-journey SLOs and error budgets, not only per-service uptime.
- Alert on symptoms (burn rate), not on every internal counter.
- Keep runbooks per service: deploy, rollback, dependency failure, queue backlog, data restore, on-call escalation.
- Back up and restore-test per data owner; a backup nobody restored is a hope.
