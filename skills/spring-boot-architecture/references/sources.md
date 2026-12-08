# Sources

Opened 2026-12-08. Versions orient the reader; always confirm against the installed project.

| Source | Version / claim | URL | Checked |
|---|---|---|---|
| Spring Boot reference | Boot 4.2.0; Java 17–27; Spring Framework 7.1.0+ | https://docs.spring.io/spring-boot/system-requirements.html | 2026-12-08 |
| Spring Boot reference | Externalized configuration precedence; config data order; imports | https://docs.spring.io/spring-boot/reference/features/external-config.html | 2026-12-08 |
| Spring Boot reference | Profiles, groups, includes, multi-document restrictions | https://docs.spring.io/spring-boot/reference/features/profiles.html | 2026-12-08 |
| Spring Boot reference | Auto-configuration, exclusions, conditions report | https://docs.spring.io/spring-boot/reference/using/auto-configuration.html | 2026-12-08 |
| Spring Boot reference | Testing: `@SpringBootTest`, slices, `@TestConfiguration`, context cache | https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html | 2026-12-08 |
| Spring Framework reference | 7.1.0; JDK 17–27; Jakarta EE 11; bean scopes; `@MockitoBean` | https://docs.spring.io/spring-framework/ | 2026-12-08 |
| Spring Framework wiki | Supported JDK ranges and production recommendation | https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-Versions | 2026-12-08 |
| Spring blog | Boot 4.2.0, 4.1.3, 4.0.10 released 2026-11-19 | https://spring.io/blog/2026/11/20/spring-boot-4-1-3-available-now | 2026-12-08 |
| endoflife.date | Boot support windows | https://endoflife.date/spring-boot | 2026-12-08 |
| OpenJDK | JDK 27 GA 2026-09-15 | https://openjdk.org/projects/jdk/27/ | 2026-12-08 |
| Oracle | JDK 25 is the latest LTS | https://www.oracle.com/java/technologies/downloads/ | 2026-12-08 |

## Version caveats

- Boot 4 is Jakarta-based and requires Spring Framework 7.1+; Boot 3 examples do not transfer.
- Java 17 is the floor, not the recommendation; JDK 25 is the current LTS.
- Beans, conditions and configuration binding are stable concepts, but annotation packages moved between Boot modules in version 4. Verify imports.
- `@MockitoBean` is the current replacement for older `@MockBean` usage.
- Support dates from aggregators are secondary; the vendor support page is authoritative.
