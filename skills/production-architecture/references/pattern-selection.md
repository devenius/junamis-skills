# Pattern selection

Use this reference when you must choose a production topology, compare alternatives, or decide that no change is justified. Patterns describe roles and trade-offs, not products.

## 1. Start from the requirement

Write four lines before comparing anything:

- **Outcome:** what users must be able to do.
- **Load:** requests or jobs per unit time, data size, growth.
- **Failure tolerance:** what may be unavailable, for how long, and who accepts the risk.
- **Constraint:** budget, team size, skills, compliance, deadline.

If failure tolerance is unstated, the honest answer is "unknown" and the comparison is blocked, not passed. A pattern chosen without a target is taste.

## 2. The smallest sufficient topology

Move down this ladder only when the level above cannot meet the requirement:

1. **Remove the requirement's dependency** from the critical path (cache, degrade, async).
2. **Single host** with a clear backup and restart story.
3. **Single host, hardened** with private admin access, proxy, workers and resource limits.
4. **Split state from compute** (managed or separate database host).
5. **Redundant hosts** behind a load balancer with health-based failover.
6. **Multi-zone or multi-region** with a real failover process and on-call.

Each step adds cost, failure modes and operational burden. Record the trigger that would justify the next step instead of pre-building it.

## 3. Family-level patterns

### Single-host production stack

- **Use when:** a small product or team, one operator, predictable load, minutes of downtime acceptable, tight budget.
- **Do not use when:** an SLO requires host-loss survival, multiple teams need isolation, or regulated multi-tenant data needs separation.
- **Core tension:** simplicity versus availability. One host is easy to reason about and is a single point of failure.
- **Trigger to leave:** host loss exceeds the acceptable outage, or one workload starves another.

### Private management plane

- **Use when:** admin surfaces span hosts or must not be public.
- **Do not use as the only control:** a private network is not authentication.
- **Core tension:** convenience versus dependence on the access layer.
- **Trigger to change:** an admin service is reachable without auth, or the access layer becomes a single point of failure.

### Data and observability plane

- **Use when:** you need database administration, metrics, logs, traces, backup or HA.
- **Do not use when:** a single host needs only a lightweight agent; match the tool to the question.
- **Core tension:** insight versus cost and retention risk.
- **Trigger to change:** you cannot answer "is it healthy?" or "can we restore?" with evidence.

### Environment separation

- **Use when:** more than one environment or application exists.
- **Do not use for:** a throwaway prototype with no production data.
- **Core tension:** fidelity versus safety of production data.
- **Trigger to change:** production credentials or data appear in a lower environment.

## 4. Comparison matrix

Score each alternative, including "keep the current shape", on the same axes:

| Axis | Question |
|---|---|
| Requirement fit | Does it meet outcome, load and failure tolerance? |
| Simplicity | How many components, networks and credentials does it add? |
| Failure behavior | What breaks, how is it detected, how does it recover? |
| Security | Does it enlarge the trust surface or the blast radius? |
| Operability | Who runs it, updates it, pages on it, and can remove it? |
| Cost | Money, attention and opportunity cost. |
| Reversibility | How hard is it to undo, and is data compatible on the way back? |
| Lock-in | How much is specific to one provider or product? |
| Evidence | What is proven versus assumed? |

A pattern that wins on capability but loses on operability is usually the wrong choice for a small team. State that explicitly.

## 5. Non-use cases

Record where a pattern is wrong, not only where it is right:

- Single host when the SLO requires surviving host loss.
- High availability when there is no on-call path to use the failover.
- A private network offered as authentication for an admin panel.
- An observability stack larger than the system it observes.
- Environment separation that copies production data into staging.
- A proxy or queue added where the application already solves the problem.

## 6. Redesign triggers

A pattern is a hypothesis. Name the observable that would falsify it:

- sustained CPU, memory or disk above the headroom threshold;
- host or zone loss exceeding the accepted outage;
- a queue backlog that does not drain;
- a restore that fails or exceeds the RTO;
- an admin surface reachable without authentication;
- credential rotation that requires downtime;
- one team's workload starving another;
- cost above the budget for the value delivered.

When a trigger fires, revisit the decision record; do not silently grow the pattern.

## 7. Reporting

For each option give: one-sentence description, requirement fit, main cost, main failure mode, reversibility and what would have to be true for it to win. End with a recommendation, the rejected alternatives and the trigger that changes the answer.
