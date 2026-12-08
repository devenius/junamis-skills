# Sources and verification

## When to load this reference

Load when citing the model's guidance, checking whether a statement is still current, or recording what was actually reviewed for a decision.

## Check date

All web sources below were opened on **2026-12-08**. Book sources are edition-level and were not re-read on that date; they are cited for the concept, not for a page number.

## Primary sources

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Eric Evans, *Domain-Driven Design* | 2003, Addison-Wesley | Book (no canonical free URL) | Ubiquitous language, bounded context, aggregate, domain events, context mapping |
| Vaughn Vernon, *Implementing Domain-Driven Design* | 2013, Addison-Wesley | Book | Strategic design, aggregates, context maps, event-driven modeling |
| Vaughn Vernon, "Effective Aggregate Design" | 2011–2012 | <https://dddcommunity.org/library/vernon_2011/> | Aggregate sizing, invariant ownership, referencing by ID, eventual consistency |
| Martin Fowler, "Bounded Context" | 15 Jan 2014 | <https://martinfowler.com/bliki/BoundedContext.html> | Language-driven boundaries, multiple canonical models, context maps |
| Simon Brown, C4 model | Site current 2026-12-08 | <https://c4model.com/introduction> | Context and container views of modeled boundaries |
| ADR organization | Site current 2026-12-08 | <https://adr.github.io/> | Recording decisions with context, consequences and status |
| Mark Richards, Neal Ford, *Fundamentals of Software Architecture* | 2020, O'Reilly | Book | Architecture characteristics, boundaries, trade-off framing |

## What was verified

- The Fowler bounded-context page was fetched and read on 2026-12-08; it defines bounded contexts as a strategic-design pattern driven by language and team differences.
- The Vernon aggregate essay index was fetched on 2026-12-08; it links the three parts and summarizes invariant-focused aggregate design.
- The C4 introduction and ADR home page were fetched on 2026-12-08.
- Book editions and authors were confirmed via search results; no text was quoted beyond common concepts.

## Caveats

- DDD terminology is used inconsistently across the literature. This skill follows Evans for strategic design and Vernon for aggregate sizing, and says so when the two could differ.
- Framework behavior (ORM identity, optimistic locking, event serialization) is version-dependent. Verify against the installed version; do not transfer defaults between major versions.
- No benchmark, case study or metric in this skill is invented or attributed to a source. Where a number would be needed, the skill asks for a project measurement instead.

## Related reading

- Evans' "Domain Language" resources for context mapping.
- Fowler's bliki entries on bounded context and ubiquitous language.
- Project ADRs for decisions already made in this codebase.
