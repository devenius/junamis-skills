# Sources

Opened 2026-12-08. Versions orient the reader; discover the installed stack.

| Source | Version / claim | URL | Checked |
|---|---|---|---|
| Spring Boot reference | Boot 4.2.0; Java 17–27; Spring Framework 7.1.0+ | https://docs.spring.io/spring-boot/system-requirements.html | 2026-12-08 |
| Spring Boot reference | Starters; `spring-boot-starter-web` deprecated for `spring-boot-starter-webmvc`; `-webflux`, `-validation`, `-restclient`, `-webclient` | https://docs.spring.io/spring-boot/reference/using/build-systems.html | 2026-12-08 |
| Spring Boot reference | `RestClient`/`WebClient` builders and HTTP client detection | https://docs.spring.io/spring-boot/reference/io/rest-client.html | 2026-12-08 |
| Spring Boot reference | Testing: `MockMvc`, `MockMvcTester`, `RestTestClient`, `WebTestClient`, slices, MVC precedence | https://docs.spring.io/spring-boot/reference/testing/spring-boot-applications.html | 2026-12-08 |
| Spring Framework reference | Error responses: RFC 9457, `ProblemDetail`, `ErrorResponse`, `ResponseEntityExceptionHandler`, `spring.mvc.problemdetails.enabled`, 7.1 instance change | https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-ann-rest-exceptions.html | 2026-12-08 |
| Spring Framework reference | Exceptions: `@ExceptionHandler`, advice precedence, media-type mapping | https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html | 2026-12-08 |
| Spring Framework reference | REST clients: `RestClient`, `WebClient`, `RestTemplate` deprecated in favor of `RestClient`, HTTP Service Clients | https://docs.spring.io/spring-framework/reference/integration/rest-clients.html | 2026-12-08 |
| Spring Data Commons reference | 4.2.0; `Pageable`/`Sort` defaults page=0, size=20; `@PageableDefault`; `PagedModel`; sort values are not validated | https://docs.spring.io/spring-data/commons/reference/repositories/core-extensions.html | 2026-12-08 |
| Spring Framework reference | 7.1.0; JDK 17–27; Jakarta EE 11 | https://docs.spring.io/spring-framework/ | 2026-12-08 |
| Spring blog | Boot 4.1.3 released 2026-11-19 | https://spring.io/blog/2026/11/20/spring-boot-4-1-3-available-now | 2026-12-08 |
| OpenJDK | JDK 27 GA 2026-09-15 | https://openjdk.org/projects/jdk/27/ | 2026-12-08 |
| Oracle | JDK 25 latest LTS | https://www.oracle.com/java/technologies/downloads/ | 2026-12-08 |

## Version caveats

- Spring Framework 7.1 supports `ProblemDetail`; the 7.1 change to the `instance` field affects clients that assumed the path was set.
- `RestTemplate` is deprecated in favor of `RestClient` in 7.1; do not start new code on it.
- Boot 4 starter names differ from Boot 3. Confirm with `dependency:tree`.
- Jackson 3 (`tools.jackson.databind`) is primary in this generation; Jackson 2 is deprecated. Mapper configuration differs between majors.
- Servlet APIs are `jakarta.servlet.*` in Boot 3 and 4.
