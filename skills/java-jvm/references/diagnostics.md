# Diagnostics

Use this reference to choose and read the evidence for a runtime problem. Capture the JDK, flags and time window with every artifact.

## Evidence matrix

| Question | Artifact | Command |
|---|---|---|
| What flags and collector are active? | Effective flags | `jcmd <pid> VM.flags -all`; `java -XX:+PrintFlagsFinal -version` |
| Where is heap/non-heap memory going? | Heap info, histogram | `jcmd <pid> GC.heap_info`; `jcmd <pid> GC.class_histogram` |
| Which objects are retained and by whom? | Heap dump | `jcmd <pid> GC.heap_dump /tmp/heap.hprof`; open in Eclipse MAT |
| Why are pauses long? | GC log, JFR GC events | `-Xlog:gc*:file=gc.log:time,uptime,level,tags`; `jfr print --events jdk.GarbageCollection` |
| Why is CPU high? | JFR execution/compilation samples | `jcmd <pid> JFR.start settings=profile duration=120s filename=diag.jfr` |
| Why are threads stuck? | Thread dumps, monitor events | `jcmd <pid> Thread.print` several times; `jfr print --events jdk.JavaMonitorEnter` |
| Why is startup slow? | JFR startup events | `-Xlog:startuptime`; JFR |
| Why did it crash? | `hs_err_pid*.log`, core | Read the failing frame, flags and signal |

## GC logs

Start with a single rotation-safe configuration:

```bash
java -Xlog:gc*:file=gc.log:time,uptime,level,tags -jar app.jar
```

Read:

- the collector banner and heap layout;
- young and mixed collection frequency and pause durations;
- heap occupancy before and after each collection (is the old generation trending up?);
- evacuation failures, to-space exhaustion, humongous allocations;
- concurrent-cycle time for G1/ZGC/Shenandoah.

A rising post-collection old-gen occupancy across collections is the classic leak signature. A high allocation rate with low live set suggests more young-gen space or allocation reduction, not a bigger old gen.

## JFR

JFR is the low-overhead default recorder. Start it at launch or on demand:

```bash
java -XX:StartFlightRecording=filename=app.jfr,settings=profile,dumponexit=true -jar app.jar
jcmd <pid> JFR.start name=diag settings=profile duration=120s filename=diag.jfr
jcmd <pid> JFR.dump name=diag filename=diag.jfr
jfr summary diag.jfr
jfr print --events jdk.GarbageCollection,jdk.GCHeapSummary,jdk.ExecutionSample diag.jfr
```

Useful event families: `jdk.GarbageCollection`, `jdk.GCHeapSummary`, `jdk.ExecutionSample`, `jdk.NativeMethodSample`, `jdk.JavaMonitorEnter`, `jdk.ThreadPark`, `jdk.SocketRead`/`jdk.SocketWrite`, `jdk.FileRead`/`jdk.FileWrite`, `jdk.Compilation`, `jdk.VirtualThreadPinned`, `jdk.ObjectAllocationSample`, `jdk.ClassLoad`.

Recordings may contain command lines, environment values, system properties and application data. JDK 27 adds in-process redaction (JEP 536); still treat a recording as sensitive and restrict who receives it.

## Thread dumps

```bash
jcmd <pid> Thread.print > td-1.txt
jstack <pid> > td-2.txt
kill -3 <pid>            # SIGQUIT on Linux; writes to the process output
```

Take at least three dumps five to ten seconds apart. Look for:

- `BLOCKED` threads waiting on one monitor and the owner of that monitor;
- deadlocks (the JVM prints "Found one Java-level deadlock");
- many `WAITING` threads in the same pool (pool starvation);
- virtual threads (`java.lang.VirtualThread`) and their carriers (`ForkJoinPool` workers);
- threads in `SocketRead` or `FileWrite` (I/O, not lock contention).

One dump is an anecdote. A repeated pattern across dumps is evidence.

## Heap analysis

```bash
jcmd <pid> GC.class_histogram
jcmd <pid> GC.heap_dump /tmp/heap.hprof
jmap -dump:live,format=b,file=/tmp/heap.hprof <pid>
# set these in advance so a dying process leaves evidence:
java -XX:+HeapDumpOnOutOfMemoryError -XX:HeapDumpPath=/tmp/heap.hprof -jar app.jar
```

Open the dump in Eclipse MAT (dominator tree, retained size, leak suspects) or VisualVM. Compare two dumps taken apart in time: the class whose retained size grows is the suspect, and the dominator tree gives the retaining path. `jhat` is no longer part of the modern JDK.

Treat heap dumps as production data: they contain live secrets and personal data. Restrict access and delete them after analysis.

## Container evidence

```bash
cat /sys/fs/cgroup/memory.max 2>/dev/null      # cgroup v2
cat /sys/fs/cgroup/memory/memory.limit_in_bytes 2>/dev/null  # cgroup v1
java -XshowSettings:system -version
jcmd <pid> GC.heap_info
ps -o rss= -p <pid>
```

Compare the cgroup limit, the heap limit, and RSS. The gap is metaspace, code cache, thread stacks, direct buffers, GC structures and the JVM itself.

## Honesty rules

- Label each artifact with JDK, flags, timestamp and environment.
- Distinguish what the artifact shows from what you infer.
- Never state that a recording, dump or benchmark was produced when it was not.
- If the process is gone and no dump exists, say so and propose prevention (`HeapDumpOnOutOfMemoryError`, continuous JFR) rather than inventing a diagnosis.
