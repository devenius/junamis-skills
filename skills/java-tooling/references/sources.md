# Sources

All entries checked on **2026-12-08**. Tools evolve independently of the JDK; confirm the version pinned by the project.

| Source | Version / fact used | URL |
|---|---|---|
| Apache Maven - Dependency Mechanism | Published 2026-12-08; mediation, scopes, `dependencyManagement`, BOM `import`, Maven 4 BOM packaging | https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html |
| Gradle User Manual - Toolchains for JVM projects | Gradle 9.9.3; toolchain declaration, `--release`, source/target compatibility, auto-detection, provisioning, `javaToolchains` | https://docs.gradle.org/current/userguide/toolchains.html |
| JUnit User Guide | JUnit 6.1.3; Platform/Jupiter/Vintage; requires Java 17+ at runtime; Maven/Gradle support | https://docs.junit.org/current/user-guide/ |
| Testcontainers for Java | 2.0.5; Docker prerequisite; JUnit 4/5/Spock; core, modules and BOM | https://java.testcontainers.org/ |
| Oracle Java SE support roadmap | JDK 25 LTS, JDK 27 non-LTS | https://www.oracle.com/java/technologies/java-se-support-roadmap.html |

## Version caveats

- **Maven 3 versus Maven 4** differ in model version, lifecycle and BOM packaging. The site documents both lines; read the project's `mvnw -version`.
- **Gradle 9** differs from 7/8 in defaults, deprecations and configuration-cache behaviour.
- **JUnit 6** requires Java 17+ and follows the Jupiter model on the platform; JUnit 5 and 4 projects need a deliberate migration.
- **Testcontainers 2.x** differs from 1.x; use the BOM and the module documentation that matches the resolved version.
- **`jlink`/`jpackage` options** follow the installed JDK; check `jlink --help` and `jpackage --help`.
- **AOT cache options** changed across JDK 24-27; do not quote a flag without checking `java -XX:+PrintFlagsFinal -version` on the installed JDK.
- **GraalVM Native Image** is a separate toolchain from the JDK AOT cache; do not conflate them.

## How these sources were checked

The Maven dependency guide, Gradle toolchains page, JUnit user guide overview and Testcontainers for Java home were fetched directly and read on 2026-12-08. The support-roadmap fact was retrieved through the search index on the same date. Plugin-specific behaviour (Shade, Shadow, surefire, failsafe, jpackage, jlink) should be checked against the plugin documentation for the version the project pins.
