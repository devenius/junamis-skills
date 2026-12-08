# Sources and verification

## When to load this reference

Load when citing guidance, checking currency, or recording what was reviewed for a modular-monolith decision.

## Check date

Web sources marked "opened" were fetched and read on **2026-12-08**. Book sources are edition-level and were not re-read on that date.

## Primary sources

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Mark Richards, Neal Ford, *Fundamentals of Software Architecture* | O'Reilly, 2020 | Book | Modular monolith as a style, architecture characteristics |
| Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts* | O'Reilly, 2021 | Book | Decomposition, granularity and trade-offs |
| Sam Newman, *Monolith to Microservices* | O'Reilly, 2019 | <https://samnewman.io/books/monolith-to-microservices/> | Seams and extraction |
| Sam Newman, *Building Microservices* | 2nd ed., O'Reilly, 2021 | <https://samnewman.io/books/building_microservices_2nd_edition/> | What independent deployment actually requires |
| Martin Fowler, "MonolithFirst" | 3 Jun 2015 | <https://martinfowler.com/bliki/MonolithFirst.html> | Starting monolithic and splitting later (opened 2026-12-08) |
| Eric Evans, *Domain-Driven Design* | Addison-Wesley, 2003 | Book | Bounded contexts and modules |
| Simon Brown, C4 model | Site current 2026-12-08 | <https://c4model.com/introduction> | Context/container/component views |
| ADR organization | Site current 2026-12-08 | <https://adr.github.io/> | Recording the module map and rules |

## What was verified

- Fowler's "MonolithFirst" page was fetched and read on 2026-12-08; it argues for starting monolithic and learning boundaries before distributing.
- The C4 introduction and the ADR home page were fetched on 2026-12-08.
- Book editions, authors and publishers were confirmed via search results.
- Tool names (ArchUnit, NetArchTest, dependency-cruiser, import-linter, Packwerk, Spring Modulith, Nx) are cited as examples of enforcement categories, not as verified installations in this repository. Their versions and syntax must be checked against the project.

## Caveats

- Module systems, build tools and architecture-test libraries change between versions. Verify the installed version and rule syntax before writing configuration.
- No benchmark, case study or metric in this skill is invented or attributed to a source. Where a number is needed, the skill asks for a project measurement.
- "Modular monolith" is used as an architectural style, not a product or framework.

## Related reading

- Project ADRs and the current module map.
- Build-tool documentation for module dependencies.
- Architecture-test documentation for the chosen ecosystem.
