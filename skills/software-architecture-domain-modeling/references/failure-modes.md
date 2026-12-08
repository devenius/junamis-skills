# Failure modes, diagnosis and recovery

## When to load this reference

Load when a model is not behaving: the code fights the language, invariants are bypassed, aggregates are unwieldy, or a planned split keeps stalling. Each entry gives a symptom, a way to confirm it, and a recovery path.

## 1. Anemic model

- **Symptom**: classes hold fields and getters; all rules live in services; the same validation is repeated in controllers and jobs.
- **Confirm**: search for business conditions in more than one layer; try to construct an invalid object directly.
- **Recovery**: pick the highest-value rule, write its scenarios, move it into the type that owns the data, and delete the duplicates. Do not attempt a full rewrite.

## 2. God aggregate

- **Symptom**: loading one root pulls most of the system; every write contends on the same row; tests need dozens of fixtures.
- **Confirm**: count objects loaded per command, lock wait time, and how many invariants the root enforces.
- **Recovery**: list the invariants; keep truly atomic ones; move the rest to events or a process manager; reference other roots by ID.

## 3. Aggregate per table

- **Symptom**: one aggregate per database entity; a single business rule spans several roots and cannot be atomic; callers orchestrate transactions.
- **Confirm**: map each invariant to the aggregate that enforces it; if none does, the boundary is wrong.
- **Recovery**: redraw from invariants and use cases, not from the schema. Accept denormalization where the model needs it.

## 4. Invariant bypass

- **Symptom**: invalid states exist in production; imports, admin tools or batch jobs skip validation.
- **Confirm**: query for violations, inspect every write path, not only the UI.
- **Recovery**: enforce in the aggregate and at the database where feasible; fix or quarantine existing data; make bypass paths go through the model or an explicit, audited exception.

## 5. Shared model across contexts

- **Symptom**: one class with flags for every department; a change for one consumer breaks another; the glossary has "it depends".
- **Confirm**: list the fields used by each consumer; if they are disjoint, the model is two models.
- **Recovery**: separate the models, add a translation layer at the boundary, migrate consumers one at a time.

## 6. Event as hidden RPC

- **Symptom**: the producer cannot change without coordinating a specific consumer; events carry instructions; consumers fail when the producer is down.
- **Confirm**: ask what happens if the event is delivered twice, late, or to a new consumer.
- **Recovery**: publish facts with a documented schema; move orchestration to a process manager; make consumers idempotent.

## 7. Context map without direction

- **Symptom**: everyone depends on everyone; a shared "common" module grows without an owner.
- **Confirm**: draw the dependency graph; find cycles and shared modules with multiple owners.
- **Recovery**: assign upstream/downstream, introduce an anti-corruption layer, and set a rule for what may enter the shared kernel.

## 8. Glossary drift

- **Symptom**: experts say one word, code says another, reports use a third; onboarding requires tribal knowledge.
- **Confirm**: compare the glossary with class names, UI copy and event names.
- **Recovery**: make the glossary part of review; rename in small steps with aliases; add a term check to the definition of done.

## 9. Big-bang model rewrite

- **Symptom**: a parallel model is built for months with no production comparison, then switched in one release.
- **Confirm**: is there a seam, a shadow read, a comparison report or a rollback?
- **Recovery**: introduce the model behind an interface, run both paths, compare outputs, migrate incrementally, keep the old path until evidence is sufficient.

## 10. Over-modeling

- **Symptom**: many patterns for a domain with few rules; the model is harder to explain than the business.
- **Confirm**: count concepts that no scenario exercises.
- **Recovery**: delete unexercised abstractions; keep the simplest model that expresses the agreed examples.

## Reporting a blocked model

State: the question that cannot be answered, who owns it, what was assumed, what evidence exists, and what was not verified. Never invent a business rule to unblock a diagram. A labeled assumption is acceptable; a hidden one is a defect.
