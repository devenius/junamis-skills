# JVM structure and collectors

Use this reference when you need to reason about where memory lives, how a class becomes live, how code becomes fast, or which collector fits a workload. Verify all flags on the installed JDK with `java -XX:+PrintFlagsFinal -version`.

## Class loading

HotSpot uses a hierarchy of loaders with parent-first delegation:

| Loader | Loads | Notes |
|---|---|---|
| Bootstrap | Core modules such as `java.base` | Implemented in the VM; appears as `null` parent |
| Platform | Other Java SE modules | Replaces the pre-9 extension loader |
| Application (system) | The classpath / application module path | `ClassLoader.getSystemClassLoader()` |
| Custom | Plugins, app servers, build tools, proxies | Delegation first, then `findClass` |

Key consequences:

- A class is identified by its binary name **plus its defining loader**. Two loaders can define the same class name as distinct types, producing `ClassCastException` or `LinkageError` that look nonsensical.
- Classes are unloaded only when their defining loader becomes unreachable. A leaked loader retains its classes, static fields and class metadata in metaspace.
- `NoClassDefFoundError` usually means the class was present at compile time but not at run time, or its static initializer failed. `ClassNotFoundException` means it was never found on the path or module path.
- Since Java 9, `--add-opens` and `--add-exports` are reflective escapes around strong encapsulation, not fixes.

## Runtime data areas

The JVM specification defines the PC register, JVM stack, heap, method area, run-time constant pool and native method stacks. In HotSpot:

| Area | Contents | Main controls | Failure |
|---|---|---|---|
| Heap | Objects and arrays; generations or regions depending on collector | `-Xms`, `-Xmx`, `-XX:MaxRAMPercentage` | `OutOfMemoryError: Java heap space` |
| Metaspace | Class metadata, method data, constant pools (method area) | `-XX:MaxMetaspaceSize`, `-XX:MetaspaceSize` | `OutOfMemoryError: Metaspace` |
| Thread stack | Frames, locals, operand stack, per thread | `-Xss` | `StackOverflowError`, native thread OOM |
| PC / native stacks | Per-thread execution state | Platform-dependent | - |
| Code cache | JIT-compiled native code | `-XX:ReservedCodeCacheSize` | Compilation disabled, "CodeCache is full" |
| Direct memory | `ByteBuffer.allocateDirect`, NIO, some libraries | `-XX:MaxDirectMemorySize` | `OutOfMemoryError: Direct buffer memory` |

Heap generations (in generational collectors): young (Eden plus survivor spaces) and old (tenured). G1 and ZGC instead divide the heap into regions and evacuate live objects between them. Object age, promotion and humongous objects are collector-specific.

## Collectors

| Collector | Flag | Character | When to consider |
|---|---|---|---|
| Serial | `-XX:+UseSerialGC` | Single-threaded, small footprint | Tiny heaps, short-lived processes, constrained containers |
| Parallel | `-XX:+UseParallelGC` | Stop-the-world, parallel, throughput-oriented | Batch and CPU-bound jobs that tolerate pauses |
| G1 | `-XX:+UseG1GC` | Region-based, concurrent marking, pause goal | Default choice for most services; default server-class since 9 and default everywhere since 27 |
| ZGC | `-XX:+UseZGC` | Concurrent, region-based, very low pauses | Large heaps and strict pause requirements; generational default since 23 |
| Shenandoah | `-XX:+UseShenandoahGC` | Concurrent compaction, low pauses | Low-pause alternative on supported builds; generational mode final in 25 |
| Epsilon | `-XX:+UseEpsilonGC` | No-op allocator, no collection | Short tests of allocation and footprint only |

Notes:

- The CMS collector was removed in JDK 14. Do not recommend it.
- G1's `-XX:MaxGCPauseMillis` is a soft goal, not a guarantee; the collector adjusts young sizing to try to meet it.
- ZGC and Shenandoah trade throughput and memory overhead for pause time. Measure on the workload.
- A GC log is the ground truth: `-Xlog:gc*:file=gc.log:time,uptime,level,tags`.

## JIT tiers

HotSpot starts in the interpreter, profiles, and compiles hot code:

1. **Interpreter** - every method starts here.
2. **C1 (client compiler)** - fast compilation, lighter optimization, tiers 1-3.
3. **C2 (server compiler)** - aggressive optimization, tier 4, using profile data.
4. **Tiered compilation** - enabled by default, moves code through the tiers.

Related mechanisms: on-stack replacement (OSR) for hot loops, deoptimization when a speculative assumption fails, inlining heuristics, escape analysis, and the code cache that holds generated code. `-XX:TieredStopAtLevel=1` speeds startup at the cost of peak performance. `-XX:+PrintCompilation` and JFR compilation events show what was compiled and when.

Class-data sharing (CDS/AppCDS) and the newer AOT cache (Project Leyden, JDK 24+) reduce startup and warm-up by pre-processing class metadata and profiling data; they are build-time artifacts and must be regenerated when the application or JDK changes.

## Container awareness

Modern HotSpot reads cgroup limits and adjusts:

- default maximum heap from the container memory limit (percentage-based);
- `Runtime.availableProcessors()` and GC/JIT worker counts from the CPU limit;
- `-XshowSettings:system` displays what the JVM detected.

Relevant flags: `-XX:MaxRAMPercentage`, `-XX:InitialRAMPercentage`, `-XX:MinRAMPercentage`, `-XX:ActiveProcessorCount`, and `-XX:-UseContainerSupport` (do not disable it). An explicit `-Xmx` overrides the percentage calculation and can exceed the limit once non-heap memory is counted.

## Reading a process

```bash
jcmd <pid> VM.version
jcmd <pid> VM.flags -all
jcmd <pid> GC.heap_info
jcmd <pid> GC.class_histogram
jcmd <pid> Thread.print
jcmd <pid> VM.system_properties
```

These are point-in-time views. Combine them with a JFR recording before drawing conclusions.
