# Sources

All pages were opened on 2026-12-08. Versions are orientation points for the Spring Boot family, not the versions of any particular project.

| Source | Version / claim | URL | Checked |
|---|---|---|---|
| Spring Boot reference | Boot 4.2.0; requires Java 17+, supports 17–27; Spring Framework 7.1.0+; Maven 3.6.3+; Gradle 8.14+/9.x; Tomcat 11, Jetty 12.1; GraalVM 25 | https://docs.spring.io/spring-boot/system-requirements.html | 2026-12-08 |
| Spring Boot reference | Starters and naming; `spring-boot-starter-web` deprecated for `spring-boot-starter-webmvc`; `spring-boot-starter-webflux`, `-validation`, `-data-jpa`, `-security`, `-actuator`, `-test` | https://docs.spring.io/spring-boot/reference/using/build-systems.html | 2026-12-08 |
| Spring Boot reference | Property source precedence; config data order; `spring.config.import`; external file override | https://docs.spring.io/spring-boot/reference/features/external-config.html | 2026-12-08 |
| Spring Boot reference | `spring.profiles.active`/`default`/`include`/`group`; multi-document rules | https://docs.spring.io/spring-boot/reference/features/profiles.html | 2026-12-08 |
| Spring Boot reference | Auto-configuration; `--debug` conditions report; `spring.autoconfigure.exclude` | https://docs.spring.io/spring-boot/reference/using/auto-configuration.html | 2026-12-08 |
| Spring Boot reference | Actuator endpoints; only `health` exposed by default; `shutdown` disabled; access and exposure properties; sanitization | https://docs.spring.io/spring-boot/reference/actuator/endpoints.html | 2026-12-08 |
| Spring Boot reference | `@SpringBootTest`, web environments, slices, `@TestConfiguration`, context caching | https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html | 2026-12-08 |
| Spring Framework reference | Framework 7.1.0; JDK 17–27; Jakarta EE 11 baseline | https://docs.spring.io/spring-framework/ | 2026-12-08 |
| Spring Framework wiki | Version ranges: 7.x JDK 17–27; JDK 25 recommended for production | https://github.com/spring-projects/spring-framework/wiki/Spring-Framework-Versions | 2026-12-08 |
| Spring blog | Boot 4.2.0, 4.1.3 and 4.0.10 released 2026-11-19 | https://spring.io/blog/2026/11/20/spring-boot-4-1-3-available-now | 2026-12-08 |
| endoflife.date | Boot lines and support windows: 4.2 current, 4.1 supported, 4.0 OSS until 2026-12-31, 3.5 OSS ended 2026-06-30 | https://endoflife.date/spring-boot | 2026-12-08 |
| OpenJDK | JDK 27 GA 2026-09-15 | https://openjdk.org/projects/jdk/27/ | 2026-12-08 |
| Oracle | JDK 27 latest release; JDK 25 latest LTS | https://www.oracle.com/java/technologies/downloads/ | 2026-12-08 |

## Version caveats

- **Boot 4 versus Boot 3.** Boot 4 is built on Spring Framework 7.x and Jakarta EE 11. Boot 3.x examples that use `javax`, old starter names or removed APIs do not transfer. Boot 3.5 is out of open-source support but commercially supported.
- **Java baseline.** 17 is the minimum for Boot 4.2; 25 is the current LTS and 27 the latest non-LTS. Do not assume the newest JDK is installed, and do not assume an older JDK is acceptable because "it compiled".
- **Starter names.** Boot 4 reorganized starters. Always confirm with the dependency tree; a remembered name may be deprecated or may now pull a different stack.
- **Jackson.** Spring Data 4.2 documents Jackson 3 (`tools.jackson.databind`) as primary and Jackson 2 as deprecated. Check which mapper the project actually uses.
- **Support dates.** Endoflife.date and the Spring blog are secondary summaries; the vendor's own support page is authoritative for a contractual decision.
