# Trade-offs and review

## When to load this reference

Load when ranking quality attributes, comparing design options, writing the decision records a design produces, or facilitating a design review.

## 1. Turn adjectives into ranked drivers

A useful quality-attribute scenario has six parts: source, stimulus, artifact, environment, response and measure. Example shape, not a project claim: "During a 3x peak, checkout requests from mobile clients complete with p95 under the target and error rate under the target."

- Keep three to five drivers. More usually means the problem is not framed.
- Rank them. Everything cannot be first.
- Mark each **must**, **should** or **nice to have**.
- If a target has no number and no observation method, it is a preference. Keep it, but do not let it justify an expensive structure.

## 2. Compare options honestly

For each option, including the status quo, record:

| Dimension | Question |
|---|---|
| Driver fit | Which ranked attributes does it satisfy, and which does it trade away? |
| Failure behaviour | What fails, how far does it spread, is recovery rehearsed? |
| Consistency | Where do invariants live, which operations cross a boundary, what does the user see during partial failure? |
| Delivery | Build, migrate, dual-run, train; time to first value. |
| Operations | On-call, observability, upgrades, backups, platform services, cost at current and projected load. |
| Team fit | Ownership, cognitive load, whether the organization can staff the boundaries. |
| Reversibility | Cost to undo, option value, the smallest experiment that reduces uncertainty. |

Weighted scoring can organize discussion, but invented weights hide disagreement. Instead, name the attributes that dominate and the condition under which the ranking flips. Record dissenting views.

## 3. Sensitivity and trade-off points

- **Sensitivity point:** one component or choice strongly affects one quality attribute. Example: the database choice determines both durability and the recovery time.
- **Trade-off point:** one choice helps one attribute and hurts another. Example: caching improves latency and hurts freshness.

List both. They are where risk concentrates and where a prototype pays for itself.

## 4. Trade-off records (ADRs)

Record a decision when it is architectural: it constrains structure, interfaces, data ownership, deployment, a quality attribute or cost, and is expensive to reverse. One record, one decision.

A complete record contains:

- status (`Proposed`, `Accepted`, `Rejected`, `Deprecated`, `Superseded`);
- context and forces, including constraints;
- at least two viable options, with the reason each was rejected;
- the decision in one or two sentences;
- consequences: what becomes easier, what becomes harder, what is ruled out, new risks, follow-up work;
- owner or deciders, date and review trigger.

Use `software-architecture-architecture-decisions` for the lifecycle, template and conflict handling. A design document may summarize decisions, but the ADR is the durable record.

## 5. Failure domains

For each domain (node, zone, region, database, queue, tenant, dependency), write:

- what is lost when it fails;
- who is affected, and how much;
- whether the system degrades or fails;
- detection, recovery and data-loss window;
- the cost of the isolation that protects it.

Isolate only the failure domains with a credible blast radius and an owner. Isolation you cannot operate is a liability.

## 6. Structured design review (ATAM-lite)

A discussion aid, not a certification:

1. Present business drivers and the proposed design.
2. Walk the ranked scenarios.
3. For each, identify sensitivity points and trade-off points.
4. List risks, non-risks and assumptions.
5. Record risk themes and an owner for each follow-up.
6. Decide: proceed, proceed with conditions, or revisit.
7. Revisit only when a driver, constraint or measured result changes.

Do not claim a formal ATAM or a rigorous evaluation was performed unless it was.

## 7. Build versus buy

Decide per significant component with the table in the skill. Always include:

- the lifetime cost of operating what you build (people, upgrades, on-call, security patching);
- the exit cost of what you buy (data export, contract term, migration effort);
- who owns the integration either way.

A "buy" without an exit plan is hidden lock-in. A "build" without an owner is a future orphan.

## 8. Verification

- [ ] Each driver has a scenario, a measure and current evidence.
- [ ] Missing evidence is named with how to get it.
- [ ] Every significant choice has an ADR with negative consequences.
- [ ] Failure domains and recovery are written.
- [ ] A fitness function or review check exists per driver.
- [ ] The review outcome and owners are recorded.
- [ ] No measurement or review is reported as done unless it was.
