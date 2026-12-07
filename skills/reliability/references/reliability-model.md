# Reliability model

Use this reference when you must turn "make it reliable" into measurable targets and a ranked set of failure modes.

## 1. Define the service boundary

Write one paragraph that names:

- the user journey or contract being protected;
- the entry point and the success condition;
- the dependencies on the critical path;
- what is explicitly out of scope.

A boundary that includes everything produces an SLO nobody can act on. Prefer one journey per SLO.

## 2. Build the SLI

An SLI is a ratio: good events divided by valid events, measured over a window.

| Part | Question | Example |
|---|---|---|
| Good event | What counts as served correctly? | HTTP 2xx/3xx within 400 ms |
| Valid event | What is legitimately in scope? | Requests to `/checkout`, excluding health probes |
| Window | Over what period? | Rolling 28 days |
| Source | Where is it measured? | Load-balancer logs, not client samples |

Rules:

- Measure at the point closest to the user that you control. Server-side latency hides network failure.
- Exclude synthetic probes and health checks from the user SLI; measure them separately.
- State the aggregation. A daily average hides a fifteen-minute outage; prefer per-window ratios and burn rate.
- If the data cannot be collected yet, the SLI is `unmeasured`, not zero.

## 3. Set the SLO and error budget

1. Start from user tolerance and business cost, not from the current number. "What would make a customer leave or a contract be breached?"
2. Convert to a target over the window: 99.9% of 28 days allows about 40 minutes of full unavailability, or proportionally more partial failure.
3. Compute the error budget: `1 - SLO` times valid events. The budget is the currency for change.
4. Agree the policy: what happens when the budget is exhausted — freeze risky releases, prioritise reliability work, or accept and record the risk. Without a policy the budget is decoration.
5. Record the owner and review date. An SLO without an owner drifts.

Do not copy an industry number into a project. A 99.99% target on a single-instance database is a promise the architecture cannot keep.

## 4. Failure mode taxonomy

Walk each category against the architecture. For each hit, record detection, impact, containment and owner.

| Category | Typical cause | First question |
|---|---|---|
| Dependency failure | Third-party API down, slow or rate-limiting | Is it on the critical path, and is there a fallback? |
| Saturation | CPU, memory, connections, queue depth, disk | What is the first resource to saturate, and what happens then? |
| Bad release | Code, config, flag or dependency change | Can it be reverted, and is the artifact retained? |
| Data corruption | Bug, partial write, bad migration, operator error | Is the damage bounded, and can it be reconstructed? |
| Queue or backlog | Consumer down, poison message, throughput mismatch | Does the backlog drain, or does it grow without bound? |
| Expiry | Certificate, token, credential, DNS record | Is expiry monitored before it bites? |
| Zone or region loss | Infrastructure failure | Does traffic shift, and does the survivor have capacity? |
| Human error | Manual command, wrong environment, skipped step | Which gate or dry run would have caught it? |
| Shared fate | Co-located services, one database, one DNS zone | Which "independent" components fail together? |

Rank by user impact times likelihood, then by detection delay. A rare failure detected in seconds is cheaper than a common one detected by customers.

## 5. Blast radius

For each mechanism, state how much can fail at once:

- one request, one user, one tenant, one shard, one zone, one region, everything;
- whether the failure is contained by a timeout, bulkhead, queue or cell;
- whether recovery requires the same system that failed.

A recovery path that depends on the failed component is not a recovery path.

## 6. Degradation ladder

Choose the least destructive behaviour that preserves the core journey:

1. Serve from cache with a stated staleness bound.
2. Disable a non-critical feature by flag.
3. Serve a reduced but correct response.
4. Queue the work and acknowledge asynchronously.
5. Shed low-priority traffic to protect high-priority traffic.
6. Fail fast with an honest error and a retry hint.

Never degrade by skipping authorization, validation, encryption or audit logging. If the only available degradation is unsafe, fail instead.

## 7. Retry and timeout budget

- Every network call has a deadline shorter than its caller's.
- Retries are bounded, jittered, and limited to idempotent operations or operations with an idempotency key.
- Total retry amplification is capped per request path: three layers of three retries is twenty-seven attempts.
- A circuit breaker or load shedder protects the dependency and the caller.
- On recovery, ramp traffic gradually; an immediate full retry of the backlog can re-fail the dependency.

## 8. Review checklist

- [ ] One journey per SLO, with a named owner.
- [ ] SLI measured at a controlled point, excluding probes.
- [ ] Error budget policy written and used in a real decision.
- [ ] Critical dependencies have deadlines, retry policy and fallback.
- [ ] Failure modes ranked with detection and containment.
- [ ] Degradation options tested and safe.
- [ ] Recovery does not depend on the failed component.
- [ ] Assumptions labelled, and unmeasured values marked as such.
