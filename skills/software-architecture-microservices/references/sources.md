# Sources and verification

## When to load this reference

Load when citing guidance, checking currency, or recording what was reviewed for a microservice decision.

## Check date

Web sources marked "opened" were fetched and read on **2026-12-08**. Book sources are edition-level and were not re-read on that date.

## Primary sources

| Source | Version / date | URL | Used for |
|---|---|---|---|
| Sam Newman, *Building Microservices* | 2nd ed., O'Reilly, 2021 | <https://samnewman.io/books/building_microservices_2nd_edition/> | Independent deployability, service boundaries, communication, data, failure, operations |
| Sam Newman, *Monolith to Microservices* | O'Reilly, 2019 | <https://samnewman.io/books/monolith-to-microservices/> | Migration, seams and decomposition |
| Martin Fowler, James Lewis, "Microservices" | 2014 | <https://martinfowler.com/articles/microservices.html> | Definition, decentralized data, design for failure |
| Martin Fowler, "MonolithFirst" | 3 Jun 2015 | <https://martinfowler.com/bliki/MonolithFirst.html> | When to start monolithic (opened 2026-12-08) |
| Martin Fowler, "MicroservicePremium" | 2015 | <https://martinfowler.com/bliki/MicroservicePremium.html> | The cost of microservices versus complexity |
| Martin Fowler, "Circuit Breaker" | 6 Mar 2014 | <https://martinfowler.com/bliki/CircuitBreaker.html> | Breaker states and monitoring (opened 2026-12-08) |
| Chris Richardson, "Database per service" | Site current 2026-12-08 | <https://microservices.io/patterns/data/database-per-service.html> | Data ownership and its consequences (opened 2026-12-08) |
| Chris Richardson, "Saga" | Site current 2026-12-08 | <https://microservices.io/patterns/data/saga.html> | Cross-service consistency and compensation (opened 2026-12-08) |
| Microsoft, "Circuit Breaker Pattern" | Page updated 2026-11-24 | <https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker> | Closed/open/half-open behavior, considerations (opened 2026-12-08) |
| Michael Nygard, *Release It!* | 2nd ed., Pragmatic Bookshelf, 2018 | Book | Stability patterns: circuit breaker, bulkhead, timeout, fail fast |
| Mark Richards, Neal Ford, *Fundamentals of Software Architecture* | O'Reilly, 2020 | Book | Architecture characteristics and style trade-offs |
| Simon Brown, C4 model | Site current 2026-12-08 | <https://c4model.com/introduction> | Context/container views of services |
| ADR organization | Site current 2026-12-08 | <https://adr.github.io/> | Recording the decision and its consequences |

## What was verified

- Fowler's "MonolithFirst" and "Circuit Breaker" pages were fetched and read on 2026-12-08.
- The microservices.io "Database per service" and "Saga" pages were fetched on 2026-12-08; both describe data ownership and its consistency consequences.
- The Azure Architecture Center circuit-breaker page was fetched on 2026-12-08 and reports an update date of 2026-11-24.
- C4 and ADR home pages were fetched on 2026-12-08.
- Book editions, authors and publishers were confirmed via search results.

## Caveats

- Product defaults for timeouts, retries, breaker implementations and broker delivery semantics change between versions. Verify against the installed versions; this skill deliberately gives policy shapes, not vendor defaults.
- No benchmark, case study, cost figure or failure statistic in this skill is invented or attributed to a source. Where a number is needed, the skill asks for a project measurement.
- "Microservices" is used for a style, not a product. Guidance here does not assume a particular framework, broker or cloud.

## Related reading

- Project ADRs and service catalogue.
- Reliability and deployment documentation for the actual platform.
- The primary pages above for the canonical wording of each pattern.
