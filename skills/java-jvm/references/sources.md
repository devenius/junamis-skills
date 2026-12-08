# Sources

All entries checked on **2026-12-08**. Re-verify collector defaults on the JDK actually installed.

| Source | Version / fact used | URL |
|---|---|---|
| Oracle Java SE support roadmap | JDK 27 non-LTS (2026-09-15), JDK 25 LTS (2025-09-16), JDK 21/17/11/8 LTS | https://www.oracle.com/java/technologies/java-se-support-roadmap.html |
| JDK release list | Quarterly update cadence and vendor support table | https://www.java.com/releases/ |
| HotSpot Garbage Collection Tuning Guide | Collector roles, generational scavenging, compaction, ergonomics | https://docs.oracle.com/en/java/javase/26/gctuning/introduction-garbage-collection-tuning.html |
| HotSpot VM Technology Overview | Interpreter plus adaptive compiler, hot-spot detection, server VM | https://docs.oracle.com/en/java/javase/26/vm/java-virtual-machine-technology-overview.html |
| Java SE Monitoring and Management Guide | Platform MXBeans: class loading, compilation, GC, memory pools, threading; JMX and JConsole | https://docs.oracle.com/en/java/javase/26/management/overview-java-se-monitoring-and-management.html |
| Java Troubleshooting Guide | Diagnostic tools, memory-leak workflow, JFR performance workflow | https://docs.oracle.com/en/java/javase/26/troubleshoot/general-java-troubleshooting.html |
| JDK 25 JEP list | Shenandoah generational final (521), compact object headers (519), AOT profiling (515), JFR cooperative sampling and method tracing (518, 520) | https://openjdk.org/projects/jdk/25/ |
| JDK 27 JEP list | G1 default in all environments (523), compact headers by default (534), JFR in-process redaction (536) | https://openjdk.org/projects/jdk/27/ |

## Collector and default caveats

- **JDK 27** made G1 the default in all environments. Before that, the ergonomics could select Serial on small machines.
- **JDK 23** made ZGC generational by default; **JDK 24** removed the non-generational mode.
- **JDK 25** made generational Shenandoah a final feature.
- **JDK 27** enables compact object headers by default; JDK 25 had them opt-in.
- Default heap sizing in containers follows a percentage of the cgroup limit, but an explicit `-Xmx` overrides it. Read `PrintFlagsFinal`.
- Platform MXBean counters (GC count/time, memory pools, thread CPU) are the supported programmatic view; they do not replace a recording for attribution.

## How these sources were checked

The GC tuning, VM overview, management and troubleshooting pages were fetched directly and read on 2026-12-08. The roadmap and JEP facts were retrieved through the search index and release pages on the same date. JEP numbers are cited from the OpenJDK release pages; confirm the exact option on the installed JDK with `jcmd <pid> VM.flags -all` or `java -XX:+PrintFlagsFinal -version`.
