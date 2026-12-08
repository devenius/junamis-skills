# Sources

All entries were checked on **2026-12-08**. Versions are a snapshot; re-verify before quoting a default.

| Source | Version / fact used | URL |
|---|---|---|
| Oracle Java SE support roadmap | JDK 27 non-LTS (GA 2026-09-15), JDK 25 LTS (GA 2025-09-16), JDK 21/17/11/8 LTS, next LTS 29 (2027) | https://www.oracle.com/java/technologies/java-se-support-roadmap.html |
| JDK release list | Quarterly CPU dates; vendor end-of-support table | https://www.java.com/releases/ |
| Java SE 27 Language Changes Summary | Records 16, sealed 17, patterns 21, module imports 25, compact source files 25, flexible constructor bodies 25; primitive patterns preview in 27 | https://docs.oracle.com/en/java/javase/27/language/java-language-changes-summary.html |
| JDK 25 JEP list | Scoped values (506), module imports (511), compact source files (512), flexible constructors (513), structured concurrency 5th preview (505), compact object headers (519), generational Shenandoah (521), AOT (514/515), JFR (518/520) | https://openjdk.org/projects/jdk/25/ |
| JDK 27 JEP list | G1 default everywhere (523), compact headers default (534), JFR redaction (536), primitive patterns 5th preview (532), structured concurrency 7th preview (533) | https://openjdk.org/projects/jdk/27/ |
| HotSpot Garbage Collection Tuning Guide | Collector roles, generational scavenging, ergonomics | https://docs.oracle.com/en/java/javase/26/gctuning/introduction-garbage-collection-tuning.html |
| HotSpot VM Technology Overview | Interpreter plus adaptive JIT compiler, hot-spot detection | https://docs.oracle.com/en/java/javase/26/vm/java-virtual-machine-technology-overview.html |
| Java SE Monitoring and Management Guide | JMX, platform MXBeans for class loading, compilation, GC, memory and threads | https://docs.oracle.com/en/java/javase/26/management/overview-java-se-monitoring-and-management.html |
| Java Troubleshooting Guide | Diagnostic tools, memory-leak and JFR workflows | https://docs.oracle.com/en/java/javase/26/troubleshoot/general-java-troubleshooting.html |

## Version caveats

- **LTS is a vendor commitment.** The same major version has different support windows at Oracle, Eclipse Temurin, Amazon Corretto, Azul, Microsoft and Red Hat. Check the vendor actually used.
- **Feature gating is by effective language level**, not by the installed JDK. A JDK 25 toolchain compiling with `--release 17` rejects Java 21 syntax.
- **Preview APIs are JDK-specific.** Primitive patterns and structured concurrency changed across previews; never present a preview snippet as stable.
- **Runtime defaults change between majors.** G1 became the default in all environments in JDK 27; ZGC became generational by default in JDK 23. Always confirm with `-XX:+PrintFlagsFinal` on the installed JDK.
- **Tooling versions move independently** of the JDK: Maven, Gradle, JUnit and Testcontainers each have their own compatibility range.

## How these sources were checked

Roadmap, release-list and JEP facts were retrieved through the search index and release pages on 2026-12-08. The language-changes summary, GC tuning, VM overview, management and troubleshooting pages were fetched directly and read on the same date. Do not cite a page as reviewed unless it was actually opened for the claim in question.
