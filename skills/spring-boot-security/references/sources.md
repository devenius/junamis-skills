# Sources and version notes

## When to load this reference

Load when a Spring Boot security claim depends on a version or date, when recording what was reviewed, or when the project's installed versions differ from the anchors. Do not cite a page that was not opened; record the access date and the version selector actually used.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Spring Security project page | 7.2.0, 2026-11-20 | Current Security release | Opened 2026-12-08 |
| Spring Boot project page | 4.2.0, 2026-11-19 | Current Boot release | Opened 2026-12-08 |
| Spring Boot, System Requirements | 4.2.0 | Java 17 minimum, up to Java 27, Spring Framework 7.1.0+ | Opened 2026-12-08 |
| Spring Framework project page | 7.1.0 | Framework generation | Opened 2026-12-08 |
| Spring Security reference | 7.2.x | Servlet configuration, authentication, authorization, OAuth2 | Opened 2026-12-08 |
| Spring Boot, Spring Security reference | 4.2.0 | Auto-configuration and actuator security | Opened 2026-12-08 |

## Version-dependent behavior

- **Java baseline.** Spring Boot 4.2.0 requires Java 17 and supports up to Java 27.
- **Spring Security generation.** 7.2.0 is current; 7.1 and 7.0 are supported, with 7.0 OSS support ending 2026-12-31. Spring Security 6.x is an older generation with different deprecations.
- **DSL removals.** Spring Security 7 removes APIs deprecated in 6, including `authorizeRequests`, `antMatchers`/`mvcMatchers` and `and()`. A 5.x or early-6.x snippet may not compile.
- **Default changes.** Default headers, CSRF defaults, session policy and the generated user password can change across majors. Confirm against the installed reference and the startup log.
- **Jakarta namespace.** Boot 3+ uses `jakarta.*`; Boot 2.x tutorials use `javax.*` and do not apply.

## How to use sources

1. Prefer the running app's behavior and effective configuration over documentation.
2. Cite the mechanism, not a copied snippet.
3. Separate documented behavior, observed behavior and assumption; label the third.
4. Do not cite a page you did not open; keep the claim unverified.
5. Record the access date.

## Sources

- Spring Security project page, 7.2.0. https://spring.io/projects/spring-security — accessed 2026-12-08.
- Spring Boot 4.2.0, *System Requirements*. https://docs.spring.io/spring-boot/system-requirements.html — accessed 2026-12-08.
- Spring Boot project page, 4.2.0. https://spring.io/projects/spring-boot — accessed 2026-12-08.
- Spring Framework project page, 7.1.0. https://spring.io/projects/spring-framework — accessed 2026-12-08.
- Spring Security reference. https://docs.spring.io/spring-security/reference/ — accessed 2026-12-08.
- Spring Boot, *Spring Security*. https://docs.spring.io/spring-boot/reference/web/spring-security.html — accessed 2026-12-08.
