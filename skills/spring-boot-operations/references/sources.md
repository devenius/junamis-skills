# Sources and version notes

## When to load this reference

Load when a Spring Boot operations claim depends on a version or date, when recording what was reviewed, or when the project's installed versions differ from the anchors. Do not cite a page that was not opened; record the access date and the version selector actually used.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Spring Boot project page | 4.2.0, 2026-11-19 | Current Boot release | Opened 2026-12-08 |
| Spring Boot, System Requirements | 4.2.0 | Java 17 minimum, up to Java 27, Spring Framework 7.1.0+ | Opened 2026-12-08 |
| Spring Boot, Production-ready Features | 4.2.0 | Actuator endpoints, health, metrics, tracing | Opened 2026-12-08 |
| Spring Boot, Graceful Shutdown | 4.2.0 | `server.shutdown`, lifecycle timeout | Opened 2026-12-08 |
| Spring Framework project page | 7.1.0 | Framework generation behind Boot 4.2 | Opened 2026-12-08 |
| Micrometer documentation | 1.18.0 line (1.17.x supported) | Meter types, Observation, registries | Opened 2026-12-08 |

## Version-dependent behavior

- **Java baseline.** Spring Boot 4.2.0 requires Java 17 and supports up to Java 27. Containers must run a supported JDK.
- **Framework generation.** Boot 4.2 pairs with Spring Framework 7.1 and Jakarta EE 11; Boot 3.x pairs with Spring Framework 6 and Jakarta EE 10. Property names and actuator defaults can differ.
- **Actuator defaults.** Default exposure, enabled endpoints and probe auto-enablement are version-specific. Read the installed version's reference and common-properties appendix.
- **Structured logging.** Format support and property names have changed across Boot 3.x minors and into 4.x; confirm the installed version.
- **Micrometer line.** Boot's BOM pins Micrometer; do not force a different Micrometer major without checking the Boot compatibility notes.
- **GraalVM.** Spring Boot 4.2.0 documents GraalVM 25+ for native images; verify before a native build.

## How to use sources

1. Prefer the running system and its effective configuration over documentation.
2. Cite the mechanism, not a copied snippet.
3. Separate documented behavior, observed behavior and assumption; label the third.
4. Do not cite a page you did not open; keep the claim unverified.
5. Record the access date.

## Sources

- Spring Boot 4.2.0, *System Requirements*. https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.
- Spring Boot project page, 4.2.0. https://spring.io/projects/spring-boot — accessed 2026-12-08.
- Spring Boot, *Production-ready Features*. https://docs.spring.io/spring-boot/reference/actuator/index.html — accessed 2026-12-08.
- Spring Boot, *Graceful Shutdown*. https://docs.spring.io/spring-boot/reference/web/graceful-shutdown.html — accessed 2026-12-08.
- Spring Framework project page, 7.1.0. https://spring.io/projects/spring-framework — accessed 2026-12-08.
- Micrometer documentation. https://micrometer.io/docs — accessed 2026-12-08.
