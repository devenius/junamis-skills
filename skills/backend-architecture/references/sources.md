# Backend architecture source register

## When to load this reference

Load when an architecture claim depends on a pattern definition, a publication date or an exact tool behavior; when recording what was opened for a review; or when re-checking advice before a split. A pattern name is not a source; the page or edition is.

## How to use the register

1. Match the claim to a row. If no row covers it, mark the claim unverified.
2. Check the edition against the framework and tool versions in the repository.
3. Open the page; do not cite from memory or from a summary.
4. Record the title, edition, version selector and access date in the review.
5. For a tool, record the command and the configuration file the repository actually uses.

## Register

| Source | Edition or date | Claim it supports | Accessed |
|---|---|---|---|
| The Twelve-Factor App, *Codebase* — <https://12factor.net/codebase> | Last updated 2017 | One codebase per deployable, many deploys | 2026-12-07 |
| The Twelve-Factor App, *Dependencies* — <https://12factor.net/dependencies> | Last updated 2017 | Explicit dependency declaration; no implicit system packages | 2026-12-07 |
| The Twelve-Factor App, *Processes* — <https://12factor.net/processes> | Last updated 2017 | Stateless, share-nothing processes; state in backing services | 2026-12-07 |
| The Twelve-Factor App, *Disposability* — <https://12factor.net/disposability> | Last updated 2017 | Fast startup and graceful shutdown for replicas and deploys | 2026-12-07 |
| Martin Fowler, *Patterns of Enterprise Application Architecture* — <https://martinfowler.com/eaaCatalog/> | Addison-Wesley, 2002; catalog 2003-03-05 | Layered architecture, Data Transfer Object, Unit of Work | 2026-12-07 |
| Martin Fowler, "Presentation Domain Data Layering" — <https://martinfowler.com/bliki/PresentationDomainDataLayering.html> | 2015-08-26 | Layer responsibilities and pass-through layer cost | 2026-12-07 |
| Martin Fowler, "Bounded Context" — <https://martinfowler.com/bliki/BoundedContext.html> | 2014-01-15 | Boundary language and model ownership | 2026-12-07 |
| Martin Fowler, "Strangler Fig" — <https://martinfowler.com/bliki/StranglerFigApplication.html> | Updated 2024-08-22 | Incremental replacement with a rollback path | 2026-12-07 |
| dependency-cruiser repository — <https://github.com/sverweij/dependency-cruiser> | Living documentation | Forbidden dependency rules for JavaScript and TypeScript | 2026-12-07 |
| Import Linter documentation — <https://import-linter.readthedocs.io/en/stable/> | Stable docs | Layered and independence contracts for Python | 2026-12-07 |
| ArchUnit User Guide — <https://www.archunit.org/userguide/html/000_Index.html> | Living documentation | Architecture rules for JVM code | 2026-12-07 |
| Madge — <https://github.com/pahen/madge> | Living documentation | Circular dependency detection for JavaScript and TypeScript | 2026-12-07 |
| OWASP ASVS — <https://owasp.org/www-project-application-security-verification-standard/> | 5.0.0, published 2025-05-30 | Authorization verification when a check moves | 2026-12-07 |
| Google SRE, *Site Reliability Engineering* — <https://sre.google/sre-book/table-of-contents/> | O'Reilly, 2017 | Cascading failures from shared dependencies and synchronous chains | 2026-12-07 |

## Version notes

- **Pattern sources are not versioned software.** PoEAA (2002) and the bliki entries describe patterns; the implementation in a framework may differ. Cite the pattern, then verify the framework behavior separately.
- **dependency-cruiser:** rule syntax and option names have changed across majors. Check the installed version and its migration notes before copying a config. This register references the repository, not a pinned release.
- **Import Linter:** contract types and configuration keys depend on the installed major. The `layers` contract is stable, but field names must be checked against the stable docs for the installed version.
- **ArchUnit:** the user guide tracks the current release; annotations and rule APIs may differ on older majors.
- **Madge:** circular detection depends on parser support for the language and module syntax. Verify the extension flags used by the project.
- **OWASP ASVS:** 5.0.0 restructured chapters from 4.x. Do not map an old chapter number to a 5.0.0 claim.
- **12factor.net:** "Last updated 2017". Treat it as principles, not as platform instructions for a specific runtime.

## Re-verification checklist

- [ ] The pattern claim matches the cited edition, not a later blog post.
- [ ] The tool command and config match the repository, not a tutorial.
- [ ] The rule was tested against a known violation and a known allowed edge.
- [ ] The framework and runtime versions were read from the manifest or version command.
- [ ] A data move has a backup, reconciliation query and rollback window.
- [ ] The authorization claim is verified against ASVS or the project policy, not inferred from layering.
- [ ] No benchmark or scaling number is quoted without a measurement and a date.

## Sources

- The Twelve-Factor App, *Codebase*, *Dependencies*, *Processes* and *Disposability*, last updated 2017 — <https://12factor.net/>. Accessed 2026-12-07.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, Addison-Wesley, 2002 — <https://martinfowler.com/eaaCatalog/>. Accessed 2026-12-07.
- Martin Fowler, "Presentation Domain Data Layering", 2015-08-26 — <https://martinfowler.com/bliki/PresentationDomainDataLayering.html>. Accessed 2026-12-07.
- Martin Fowler, "Bounded Context", 2014-01-15 — <https://martinfowler.com/bliki/BoundedContext.html>. Accessed 2026-12-07.
- Martin Fowler, "Strangler Fig", updated 2024-08-22 — <https://martinfowler.com/bliki/StranglerFigApplication.html>. Accessed 2026-12-07.
- dependency-cruiser — <https://github.com/sverweij/dependency-cruiser>. Accessed 2026-12-07.
- Import Linter — <https://import-linter.readthedocs.io/en/stable/>. Accessed 2026-12-07.
- ArchUnit User Guide — <https://www.archunit.org/userguide/html/000_Index.html>. Accessed 2026-12-07.
- Madge — <https://github.com/pahen/madge>. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30 — <https://owasp.org/www-project-application-security-verification-standard/>. Accessed 2026-12-07.
- Google SRE, *Site Reliability Engineering*, O'Reilly, 2017 — <https://sre.google/sre-book/table-of-contents/>. Accessed 2026-12-07.
