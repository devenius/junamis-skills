# Failure modes, diagnosis and recovery

## When to load this reference

Load during a service-architecture review, after an incident, or when a split is not delivering the independence it promised. Each entry lists a symptom, how to confirm it, and a recovery.

## 1. Distributed monolith

- **Symptom**: many repositories but every release is coordinated; one shared database; a deploy of A requires B.
- **Confirm**: try to deploy one service alone in a staging environment. Inspect schema ownership and release tags.
- **Recovery**: either merge back into a coarse boundary or complete the split: assign data, version contracts, remove lockstep dependencies, rehearse independent deploys.

## 2. Chatty synchronous chain

- **Symptom**: one user action calls five services in series; latency is the sum; one slow hop stalls everything.
- **Confirm**: trace a real request; count hops and measure each.
- **Recovery**: merge tightly coupled capabilities, cache, parallelize independent calls, move non-essential work to async, and set budgets per hop.

## 3. Retry storm

- **Symptom**: a failing dependency receives multiplicative traffic; recovery takes longer than the outage.
- **Confirm**: retry amplification equals attempts per caller times callers; look for synchronized retries without jitter.
- **Recovery**: cap attempts, exponential backoff with jitter, circuit breakers, load shedding, and a per-dependency concurrency limit.

## 4. Missing timeout

- **Symptom**: threads, connections or memory grow during a dependency slowdown; the whole process becomes unresponsive.
- **Confirm**: inspect client defaults; many libraries wait indefinitely.
- **Recovery**: set a timeout at every hop derived from the caller budget; test with injected latency.

## 5. Non-idempotent retry

- **Symptom**: duplicate charges, orders or emails after a timeout.
- **Confirm**: replay the same request twice; check for a unique constraint or idempotency store.
- **Recovery**: idempotency key per logical operation, stored result, unique constraint as a backstop; make consumers deduplicate.

## 6. Shared database

- **Symptom**: services read each other's tables; a schema change breaks several teams.
- **Confirm**: database grants and query logs by service.
- **Recovery**: assign a writer per data set, expose an API or view, migrate consumers one at a time, then revoke access. Do not start with a database server split.

## 7. Contract break

- **Symptom**: a producer deploys and a consumer fails in production.
- **Confirm**: compare the consumer's expectations with the deployed schema; check whether a compatibility test exists.
- **Recovery**: roll back or dual-publish, add consumer-driven contract tests, adopt expand/contract and a deprecation policy.

## 8. Saga without compensation

- **Symptom**: a failed step leaves an order paid but not reserved, with no repair path.
- **Confirm**: enumerate each step's failure and the state left behind.
- **Recovery**: design compensating actions, make them idempotent, expose saga status, add a repair runbook and an operator tool.

## 9. Event soup

- **Symptom**: many events with unclear owners and consumers; a payload change breaks unknown readers.
- **Confirm**: try to list all consumers of one event. If you cannot, the contract is unowned.
- **Recovery**: an event catalogue with owner, meaning, schema and consumers; versioning; a schema registry; retire duplicate events.

## 10. Nano-services

- **Symptom**: dozens of tiny services, each with a deploy pipeline and no clear owner; call overhead dominates.
- **Confirm**: count services per team and calls per user action.
- **Recovery**: merge by capability and ownership; keep splits only where independence is real.

## 11. Ignoring the platform

- **Symptom**: services without traces, dashboards, alerts, runbooks or backups; on-call is ad hoc.
- **Confirm**: ask for the trace of one request and the rollback procedure for one service.
- **Recovery**: fund the platform (template, CI/CD, observability, secrets, on-call) or reduce the number of units. Independence without operability is not independence.

## 12. Blind decomposition

- **Symptom**: a greenfield domain is split before its rules and boundaries are understood; constant cross-service refactoring.
- **Confirm**: how often has functionality moved between services?
- **Recovery**: stop splitting, consolidate into a modular monolith, learn the boundaries, and extract only what is proven.

## 13. Security drift at the boundary

- **Symptom**: services trust headers from the network; one service can read every other's data; long-lived shared credentials.
- **Confirm**: inspect network policy, identity, database grants and secret scope.
- **Recovery**: per-service identity and least privilege, mTLS or verified tokens, authorization at the resource owner, secret rotation, and a review of what crosses each boundary.

## Reporting a blocked or partial result

State: which claim is unverified, which service lacks an owner or contract, which rehearsal could not be run, and what evidence is missing. Never report an independent deploy as verified without a rehearsal. Never report a failure-injection result that was not observed.
