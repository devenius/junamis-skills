# Sources

All entries checked on **2026-12-08**. Language features are gated by the effective level, so pair these sources with the project's `--release` or toolchain setting.

| Source | Version / fact used | URL |
|---|---|---|
| Java SE 27 Language Changes Summary | Records 16, sealed 17, patterns 21, unnamed patterns 22, module imports 25, compact source files 25, flexible constructor bodies 25; primitive patterns preview in 27 | https://docs.oracle.com/en/java/javase/27/language/java-language-changes-summary.html |
| JDK 25 JEP list | `ScopedValue` final (506), structured concurrency 5th preview (505), module imports (511), compact source files (512), flexible constructors (513) | https://openjdk.org/projects/jdk/25/ |
| JDK 27 JEP list | Structured concurrency 7th preview (533), primitive patterns 5th preview (532) | https://openjdk.org/projects/jdk/27/ |
| Oracle Java SE support roadmap | JDK 25 LTS, JDK 27 non-LTS, JDK 29 next LTS | https://www.oracle.com/java/technologies/java-se-support-roadmap.html |
| JDK release list | Update cadence and vendor support | https://www.java.com/releases/ |

## Feature-gate caveats

- **Records (16), sealed (17), record patterns and switch patterns (21), unnamed patterns (22), `ScopedValue` (25), module imports (25)** are final, but unavailable below their release.
- **Virtual threads (21)** are final; **structured concurrency** is still a preview API in 27 and its API shape changed across previews.
- **Primitive type patterns** are still a preview in 27 (JEP 532); they require `--enable-preview` and are JDK-locked.
- **`synchronized` pinning of virtual threads** was removed in JDK 24 (JEP 491); on 21-23 it still applies.
- **Generics are erased** in all supported releases; Valhalla's value classes and primitive generics are not assumed to have shipped.
- **String templates** were previewed and then withdrawn; do not recommend them.

## How these sources were checked

The Oracle language-changes summary was fetched directly and read on 2026-12-08. The JEP facts were retrieved from the OpenJDK release pages through the search index on the same date. The Java Language Specification (https://docs.oracle.com/en/java/javase/27/docs/specs/jls/index.html) is the normative authority for semantics; this file records where a feature was introduced, not the full specification.
