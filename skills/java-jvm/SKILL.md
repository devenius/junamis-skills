---
name: java-jvm
description: "Use when a Java process misbehaves at runtime rather than in source: heap or metaspace growth, GC pauses, OutOfMemoryError, container OOM-kills, slow startup, JIT warm-up, class-loading or module errors, or when a thread dump, heap dump, JFR recording or GC log must be interpreted. Covers HotSpot memory areas, collectors (G1, ZGC, Shenandoah, Parallel, Serial), JIT tiers, JFR, thread/heap analysis and container awareness."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: java
  category: languages
  kind: capability
---

# Java JVM

## Purpose and activation

Use this capability when the question is about the running JVM rather than the source language or the build: where memory goes, why pauses happen, why the process is slow to start or warm up, why a container kills it, or what a dump or recording means.

The outcome is a diagnosis backed by evidence - a GC log, a JFR recording, a thread dump, a heap histogram or dump, and the exact flags and JDK that produced them - followed by the smallest configuration or code change that addresses the measured cause. Every numeric claim is either measured on this workload or attributed to a named source; none is invented.

Activate when:

- heap, RSS or metaspace grows over time, or an `OutOfMemoryError` is thrown;
- a Kubernetes pod is OOM-killed even though `-Xmx` looks small enough;
- pause time, throughput or CPU in GC is the complaint;
- startup or warm-up is slow and AOT/CDS/JIT options are being considered;
- a thread dump shows blocked, waiting or deadlocked threads;
- class loading, `NoClassDefFoundError`, `InaccessibleObjectException` or module-path errors dominate;
- a JFR recording, heap dump or GC log needs interpretation.

## When not to use

- **Records, sealed types, pattern matching, generics, exceptions or virtual-thread APIs as language design:** use `java-language`.
- **Maven/Gradle configuration, dependency conflicts, toolchains, test setup or packaging:** use `java-tooling`.
- **Choosing or configuring a JDK for the project:** start at `java` or `java-tooling`.
- **Spring Boot actuator, metrics endpoints or framework configuration:** use `spring-boot-operations` or `spring-boot-*`.
- **Kubernetes resource limits, probes, rollout or node pressure:** use `kubernetes` or `devops-*`; this capability covers only the JVM side of container awareness.
- **Database connection-pool exhaustion caused by slow queries:** use `database-performance` after the JVM evidence shows the pool, not the heap, is the constraint.
- **A general code review or refactor:** use `software-engineering-code-review` or `software-engineering`.
- **A live production incident:** stabilise and roll back with `reliability-*` first.

## Project discovery

Collect this before tuning anything.

| Area | Evidence to collect |
|---|---|
| JDK and VM | `java -version`; `java -XshowSettings:properties -version`; vendor, `java.vm.name`, `java.vm.version`; `jcmd <pid> VM.version`. |
| Flags | `jcmd <pid> VM.flags -all`, `java -XX:+PrintFlagsFinal -version`, `JAVA_TOOL_OPTIONS`, `JDK_JAVA_OPTIONS`, `_JAVA_OPTIONS`, container entrypoint, `MAVEN_OPTS`, `GRADLE_OPTS`. |
| Heap | `-Xms`, `-Xmx`, `-XX:MaxRAMPercentage`, `jcmd <pid> GC.heap_info`, total/free/used and generation/region layout. |
| Non-heap | `-XX:MaxMetaspaceSize`, `-XX:ReservedCodeCacheSize`, `-XX:MaxDirectMemorySize`, thread count and `-Xss`, class count. |
| Collector | `jcmd <pid> VM.flags` shows `UseG1GC`/`UseZGC`/`UseShenandoahGC`/`UseParallelGC`/`UseSerialGC`; `-Xlog:gc*` header names it. |
| Container | CPU/memory limits and requests, cgroup version, `java -XshowSettings:system -version`, `-XX:ActiveProcessorCount`, `-XX:MaxRAMPercentage`. |
| Evidence | Existing GC logs, JFR files, heap dumps, thread dumps, `hs_err_pid*.log`, `jcmd` output, and the time window of the incident. |
| Acceptance | The measurable target: pause ceiling, footprint, startup time, no OOM under a load test, a specific leak rate. |

Current release context at authoring time (2026-12-08): JDK 27 is the latest feature release (non-LTS, GA 2026-09-15); JDK 25 is the latest LTS (GA 2025-09-16), with 21, 17, 11 and 8 still widely deployed. Collector behaviour is version-dependent: G1 is the default in all environments from JDK 27 (JEP 523), ZGC is generational by default from JDK 23 (JEP 474), non-generational ZGC was removed in JDK 24 (JEP 490), and generational Shenandoah became final in JDK 25 (JEP 521). Confirm the JDK before quoting a default.

## Workflow

1. **Describe the symptom precisely.** OOM (which area?), pod kill (RSS or heap?), pause, throughput, startup, or a crash. Record the JDK and all flags.
2. **Capture the baseline.** GC log and a short JFR recording under representative load; a thread dump during the bad window; a heap histogram before a full dump.
3. **Separate heap from non-heap.** Heap dump or histogram for Java objects; metaspace/class count for loaders; direct buffers, code cache and thread stacks for the rest. RSS can exceed `-Xmx` legitimately.
4. **Check the container contract.** Compare limit, request, `-Xmx`/`MaxRAMPercentage` and actual RSS. Account for metaspace, code cache, stacks, direct memory, GC structures and the JVM itself.
5. **Identify the collector and its goal.** Read the GC log; do not switch collectors before understanding the current one. A collector change is an experiment with a baseline.
6. **Change one thing.** Flag, code or limit - not all three. Re-run the same workload and compare the same metrics.
7. **Report.** State the evidence, the conclusion, the change, the measured effect and what is still unmeasured.

### Evidence selection

| Symptom | First evidence | Then |
|---|---|---|
| Heap grows | `jcmd GC.class_histogram`, heap dump | Dominator tree in MAT; find the retaining path |
| Metaspace grows | `jcmd GC.class_histogram`, class-loader count | Look for repeated dynamic class generation, proxies or redeploys |
| Container OOM-kill | cgroup limit, RSS breakdown, `jcmd GC.heap_info` | Lower `-Xmx` or `MaxRAMPercentage`, bound direct memory and threads |
| Long GC pauses | `-Xlog:gc*` with time/uptime | JFR GC events; compare collector candidates on the same workload |
| High GC CPU / low throughput | GC log, allocation rate in JFR | Reduce allocation, enlarge heap, or change collector |
| Startup slow | `-Xlog:startuptime` or JFR startup events | CDS/AppCDS, AOT cache, class-data sharing, fewer startup classes |
| Warm-up slow | JFR compilation events, `-XX:+PrintCompilation` | Tiered thresholds, `TieredStopAtLevel`, AOT profiling on newer JDKs |
| Threads blocked | `jcmd Thread.print`, JFR monitor events | Find the lock owner; separate I/O wait from contention |
| Crash | `hs_err_pid*.log`, core | Read the failing frame, flags, and whether it is JVM, JNI or native |

## Correctness, security and operations

- **Heap is not RSS.** The JVM also uses metaspace, code cache, thread stacks, direct buffers, GC metadata and shared libraries. Size the container for the whole process, not just `-Xmx`.
- **Container awareness is on by default** on modern JDKs (`UseContainerSupport`), but it only reads the limit; it does not enforce it. An explicit `-Xmx` overrides the percentage-based calculation and can exceed the cgroup limit.
- **Percentages beat absolute sizes in containers.** `-XX:MaxRAMPercentage` follows the limit; a hard `-Xmx` silently becomes wrong when the limit changes. Check the effective values with `PrintFlagsFinal`.
- **CPU limits affect GC, JIT and thread pools.** `Runtime.availableProcessors()` and the GC's worker count follow the container CPU limit on modern JDKs; still set `ActiveProcessorCount` when the platform under-reports.
- **The collector is a trade-off, not a ranking.** Serial and Parallel favour footprint and throughput on small or batch workloads; G1 balances pause and throughput; ZGC and Shenandoah target very low pauses at a cost in throughput and footprint. Measure on the real workload.
- **GC tuning is secondary to allocation.** A leak or an excessive allocation rate will defeat any flag combination. Fix the cause first.
- **JFR is the low-overhead default for evidence.** Start it with `-XX:StartFlightRecording` or `jcmd JFR.start`; keep recordings bounded and treat them as potentially sensitive (they can contain command lines, environment values and payload data). JDK 27 adds in-process redaction (JEP 536) - still review before sharing.
- **Heap dumps contain live secrets and personal data.** Treat them as production data, restrict access, and delete them after analysis.
- **Thread dumps are point-in-time.** Take several (for example three, five seconds apart) before concluding a deadlock or a hot lock.
- **A pinned virtual thread is a carrier problem.** Inspect with JFR (`jdk.VirtualThreadPinned`) and prefer `ReentrantLock` over `synchronized` in hot blocking sections where pinning is measured.
- **Never attach a debugger or dump a production process without approval.** `jcmd`, `jmap` and `jstack` can stop the world briefly or expose data.

Version-dependent advice: default collector (G1 everywhere in 27), ZGC generational mode (23+), Shenandoah generational (25), compact object headers (opt-in 25, default 27), AOT cache options (24+), JFR redaction (27), and virtual-thread pinning fixes (24+) all depend on the exact JDK. Confirm with `java -version` and `PrintFlagsFinal`.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| `-Xmx` above the container limit | Pod OOM-killed while the heap looks fine | Lower `-Xmx` / `MaxRAMPercentage`, bound direct memory and stacks, re-measure RSS |
| Wrong collector assumption | Team believes G1/Serial is active; flags say otherwise | Read `VM.flags`; never tune a collector that is not running |
| Tuning without a baseline | Different metrics before and after | Capture the same workload and metrics; report the delta or `unmeasured` |
| Heap dump of a dead process | Nothing to attach to | Rely on `-XX:+HeapDumpOnOutOfMemoryError` and `-XX:HeapDumpPath` set in advance |
| Metaspace leak after redeploys | Class count and metaspace rise per deployment | Find the retained class loader; fix the leak or restart as a documented stopgap |
| Direct-buffer OOM | `OutOfMemoryError: Direct buffer memory`, low heap use | Check `MaxDirectMemorySize`, NIO usage and leaks, not just heap |
| Thread stack exhaustion | `unable to create native thread` | Bound thread pools, reduce `-Xss` only with evidence, check the OS limit |
| Misread thread dump | One snapshot suggests a deadlock that is not real | Take several dumps; confirm with JFR monitor events or `ThreadMXBean.findDeadlockedThreads` |
| JFR overhead surprises | Continuous recording with a large setting | Use the `default` profile, bounded duration and size; measure |
| Unsupported flag after an upgrade | JVM refuses to start | Remove flags that were deprecated or removed; check release notes for the target JDK |

When a JDK, `jcmd`, container runtime or permission is unavailable, stop and report the blocker with the exact command attempted. Never claim a GC run, recording or dump analysis happened when it did not.

## Verification and completion criteria

```bash
java -version
java -XshowSettings:system -version            # container CPU/memory view
java -XX:+PrintFlagsFinal -version | grep -E 'Use.*GC|MaxHeapSize|MaxRAMPercentage|MaxMetaspaceSize'
jcmd <pid> VM.flags -all
jcmd <pid> GC.heap_info
jcmd <pid> GC.class_histogram
jcmd <pid> Thread.print > thread-1.txt         # repeat a few seconds apart
jcmd <pid> JFR.start name=diag settings=profile duration=120s filename=diag.jfr
jcmd <pid> GC.heap_dump /tmp/heap.hprof
jfr summary diag.jfr
jfr print --events jdk.GarbageCollection,jdk.GCHeapSummary diag.jfr
java -Xlog:gc*:file=gc.log:time,uptime,level,tags -jar app.jar
```

Complete when:

- the JDK, VM and all effective flags are recorded;
- the symptom is classified (heap, non-heap, container, GC, JIT, threads, class loading, crash);
- the diagnosis cites evidence produced on this process, not a generic default;
- the change is single-purpose and re-measured against the same workload;
- the target (pause, footprint, startup, no OOM) is met or the remaining gap is stated;
- any production action had approval and a rollback path;
- remaining risk and the next check are listed, and no unrun check is reported as passed.

## Related first-party skills

- `java` - family entry for JDK/version discovery and routing; load it when the problem spans language, runtime and build.
- `java-language` - when the fix is in source: executor choice, virtual threads, structured concurrency, exception handling or type design.
- `java-tooling` - when flags are set by Maven/Gradle, toolchains, surefire/failsafe or packaging rather than by the runtime.
- `spring-boot-operations`, `spring-boot-*` - actuator, metrics, health and framework-level configuration.
- `observability-*` - metrics, traces, logs and SLOs around the JVM evidence.
- `kubernetes`, `docker`, `devops-*` - limits, probes, images and rollout.
- `database-performance`, `database-reliability` - when pool or query behaviour, not the JVM, is the constraint.
- `reliability-incident-response`, `reliability-rollback` - during a live incident.
- `software-engineering-debugging`, `software-engineering-code-review` - general diagnosis and review discipline.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to the JVM. The HotSpot documentation, the JVM specification and the JDK tool specifications are the authorities. No external skill is required, bundled or silently applied.

## Sources

- Oracle Java SE support roadmap and JDK release list: JDK 27 (non-LTS, 2026-09-15), JDK 25 LTS (2025-09-16), JDK 21/17/11/8 LTS. Accessed 2026-12-08. https://www.java.com/releases/ and https://www.oracle.com/java/technologies/java-se-support-roadmap.html
- HotSpot Garbage Collection Tuning Guide: collector roles, generational scavenging, ergonomics. Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/26/gctuning/introduction-garbage-collection-tuning.html
- HotSpot Virtual Machine Technology Overview: interpreter and adaptive compiler, JIT hot-spot detection. Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/26/vm/java-virtual-machine-technology-overview.html
- Java SE Monitoring and Management Guide: JMX, platform MXBeans (class loading, compilation, GC, memory, threads). Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/26/management/overview-java-se-monitoring-and-management.html
- Java Troubleshooting Guide: diagnostic tools, memory-leak and JFR workflows. Accessed 2026-12-08. https://docs.oracle.com/en/java/javase/26/troubleshoot/general-java-troubleshooting.html
- JDK 25 JEP list: ZGC generational context, Shenandoah generational (JEP 521), compact object headers (JEP 519), AOT profiling (JEP 515), JFR sampling/tracing (JEP 518, 520). Accessed 2026-12-08. https://openjdk.org/projects/jdk/25/
- JDK 27 JEP list: G1 default everywhere (JEP 523), compact object headers by default (JEP 534), JFR in-process redaction (JEP 536). Accessed 2026-12-08. https://openjdk.org/projects/jdk/27/

## Reference map

| File | Load when |
|---|---|
| [JVM structure and collectors](references/jvm.md) | Reasoning about class loading, heap/metaspace/stack, collector choice or JIT tiers |
| [Diagnostics](references/diagnostics.md) | Capturing and reading JFR, GC logs, thread dumps, heap histograms and heap dumps |
| [Failure modes and recovery](references/failure-modes.md) | Handling OOM classes, container kills, crashes and misleading evidence |
| [Sources](references/sources.md) | Checking which page or release note supports a claim, or recording discovery evidence |
