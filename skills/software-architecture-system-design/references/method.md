# Method

## When to load this reference

Load when running the design process end to end, when requirements are vague, or when a design document must be structured and reviewed.

## 1. Clarify the requirement

Before drawing anything, write:

- **Problem:** one paragraph in plain language. Who hurts, and why now?
- **Outcome:** the observable change that means success.
- **Actors:** people, roles and external systems, with what each needs.
- **Scope:** what is inside this design.
- **Non-goals:** what is deliberately excluded, so it is not silently assumed.
- **Functional requirements:** what the system must do, with acceptance criteria.
- **Quality attributes:** how well, as candidate scenarios.
- **Constraints:** platform, budget, deadline, compliance, existing contracts.
- **Ambiguities:** each with the question that resolves it and who can answer.

Separate must, should and nice to have. A design that satisfies ten nice-to-haves but misses one must is worse than a smaller design.

## 2. Context first, then containers

Follow the C4 levels from the outside in (see `diagrams.md`):

1. **System context.** The system as one box, its people and external systems. This is the diagram to argue about scope with stakeholders.
2. **Container.** The applications, data stores and queues inside, with responsibilities, technology and owners.
3. **Component or code.** Only when a specific question needs it. Most designs do not.

At each level, ask: what crosses the boundary, in which direction, carrying what data, under whose ownership?

## 3. Drivers as scenarios

Use source–stimulus–artifact–environment–response–measure. Rank three to five. For each driver, note:

- the current evidence (measurement, prototype, production data);
- the evidence still missing and how to get it;
- the sensitivity point (which choice strongly affects it);
- the trade-off point (which choice helps another driver and hurts this one).

Cross-reference `software-architecture-scalability` when a driver is about load, latency or cost.

## 4. Boundaries and ownership

A boundary is real only when it constrains change:

- one owner per data set, and one writer;
- an explicit contract with a versioning rule;
- a dependency direction that can be checked;
- a consistency model for every operation that crosses it;
- a failure mode: what the caller sees when the other side is down or slow.

Draw bounded contexts and their relationships (context map). Do not equate a context with a team or a service automatically; align them deliberately.

## 5. Option generation

Always include:

- **status quo / evolve current** (often the cheapest and most reversible);
- **do nothing**, when the problem might be tolerable;
- at least one alternative shape (coarser, finer, different data ownership, buy instead of build).

For each option, state the drivers it satisfies and those it trades away. A single-option design is not a decision.

## 6. Design artifact set

A complete design set contains:

| Artifact | Purpose |
|---|---|
| Design document | Problem, drivers, constraints, options, decision, consequences, risks, open questions |
| Context diagram | Scope and external relationships |
| Container diagram | Internal structure, technology, ownership, data flow |
| Quality-attribute scenarios | Ranked, measurable drivers |
| ADRs | One per significant decision, with alternatives and consequences |
| Failure and security notes | Failure domains, trust boundaries, open risks |
| Verification plan | Fitness functions, spikes, tests, review steps |

## 7. Review and iterate

Review is a conversation about decisions, not an audit. Present the drivers, walk the scenarios, collect risks and non-risks, assign owners, and record the outcome. Iterate when a driver, constraint or measured result changes, not for cosmetic polish.

## Design review checklist

- [ ] Problem, actors, scope and non-goals are explicit.
- [ ] Context and container diagrams exist, with a legend and consistent names.
- [ ] Every arrow is labelled and directional; every container names its technology and owner.
- [ ] Three to five quality-attribute scenarios have measures and are ranked.
- [ ] Each boundary has an owner, a contract and a consistency model.
- [ ] At least two options, including the status quo, were compared.
- [ ] Build-versus-buy is decided for each significant component, with an exit plan for bought parts.
- [ ] Failure domains and failure semantics are written.
- [ ] Trust boundaries and data classification appear before component choices.
- [ ] Decisions are recorded as ADRs with consequences and review triggers.
- [ ] Risks, assumptions and open questions have owners.
- [ ] At least one verification step is defined and, where possible, run.
- [ ] Cost and operational ownership are stated.
