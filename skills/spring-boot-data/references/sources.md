# Sources and version notes

## When to load this reference

Load when a Spring Boot persistence claim depends on a version or date, when recording what was reviewed, or when the project's installed versions differ from the anchors. Do not cite a page that was not opened; record the access date and the version selector actually used.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Spring Boot project page | 4.2.0, 2026-11-19 | Current Boot release | Opened 2026-12-08 |
| Spring Boot, System Requirements | 4.2.0 | Java 17 minimum, up to Java 27, Spring Framework 7.1.0+ | Opened 2026-12-08 |
| Spring Data JPA project page | 4.2.0 | Repository feature set | Opened 2026-12-08 |
| Hibernate ORM, Releases | 7.4 latest stable (7.4.18.Final, 2026-12-07); 8.0.0.CR2 development | ORM line, Jakarta Persistence 3.2, Spring Boot pairing | Opened 2026-12-08 |
| Spring Framework project page | 7.1.0 | Framework generation behind Boot 4.2 | Opened 2026-12-08 |
| Spring Boot, SQL Databases reference | 4.2.0 | DataSource, JPA, schema initialization | Opened 2026-12-08 |
| Spring Boot, Data Access how-to | 4.2.0 | Configure a DataSource, JPA, migrations | Opened 2026-12-08 |
| HikariCP (Maven Central listing) | 7.1.0, 2026-06-14 | Connection pool | Third-party listing, checked 2026-12-08 |
| Flyway / Liquibase | Flyway 13.x; Liquibase 5.x OSS | Migration tooling | Third-party listings, checked 2026-12-08 |

## Version-dependent behavior

- **Java baseline.** Spring Boot 4.2.0 requires Java 17 and supports up to Java 27. A project on Java 11 or older must move the JDK before Boot 4.
- **Framework generation.** Spring Boot 4.2 pairs with Spring Framework 7.1 and Spring Data JPA 4.x; older Boot 3.x projects use Spring Framework 6 and Spring Data JPA 3.x, and some property names and module coordinates differ.
- **Jakarta namespace.** Spring Boot 3+ and Hibernate 6+ use `jakarta.persistence.*`, not `javax.persistence.*`. Hibernate 7.4 targets Jakarta Persistence 3.2.
- **ORM pairing.** Hibernate 7.4 supports Spring Boot 4.1–4.2 according to its compatibility matrix; do not assume an arbitrary Hibernate version pairs with an arbitrary Boot version.
- **Defaults.** `ddl-auto`, `open-in-view` and pool defaults can change between majors. Read the installed version's common-properties appendix rather than quoting a default from memory.

## How to use sources

1. Prefer the project's own build file and effective configuration over documentation.
2. Cite the mechanism, not a copied snippet.
3. Separate documented behavior, observed behavior and assumption; label the third.
4. Do not cite a page you did not open; keep the claim unverified.
5. Record the access date.

## Sources

- Spring Boot 4.2.0, *System Requirements*. https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.
- Spring Boot project page, 4.2.0. https://spring.io/projects/spring-boot — accessed 2026-12-08.
- Spring Data JPA project page, 4.2.0. https://spring.io/projects/spring-data-jpa — accessed 2026-12-08.
- Hibernate ORM, *Releases*. https://hibernate.org/orm/releases/ — accessed 2026-12-08.
- Spring Framework project page, 7.1.0. https://spring.io/projects/spring-framework — accessed 2026-12-08.
- Spring Boot, *SQL Databases*. https://docs.spring.io/spring-boot/reference/data/sql.html — accessed 2026-12-08.
- Spring Boot, *Data Access how-to*. https://docs.spring.io/spring-boot/how-to/data-access.html — accessed 2026-12-08.
