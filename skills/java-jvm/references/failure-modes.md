# Failure modes and recovery

Runtime failures, their signatures and the safe recovery. Confirm the JDK and flags before acting.

## OutOfMemoryError classes

| Message | Area | First evidence | Recovery |
|---|---|---|---|
| `Java heap space` | Heap | Heap dump, histogram | Find the retained set; fix the leak or justify a larger heap with a measured live set |
| `GC overhead limit exceeded` | Heap | GC log (near-100% GC time) | Same as heap; do not disable the check as a fix |
| `Metaspace` | Class metadata | Class count, loader list | Find the retained loader (redeploy, proxy, script engine) |
| `Compressed class space` | Class metadata | Same | Same; check `CompressedClassSpaceSize` |
| `Direct buffer memory` | Off-heap NIO | Direct-buffer metrics, heap low | Bound `MaxDirectMemorySize`, fix leaks |
| `unable to create native thread` | Threads/stacks | Thread count, `ulimit -u`, container PID limit | Bound pools, reduce thread count, raise the OS limit with a reason |
| `Requested array size exceeds VM limit` | Heap | Stack trace | The allocation itself is wrong |

## Container kills and crashes

- **Exit code 137 / SIGKILL**: often the cgroup OOM killer. Compare limit, `-Xmx`, RSS and non-heap usage. Lower the heap or the percentage; bound direct memory and thread count.
- **Exit code 1 with `hs_err_pid*.log`**: read the signal, the failing frame, the compiler (`C2` bugs are rare but real), and whether JNI or native code is on the stack. Preserve the log; do not guess from the exit code alone.
- **Killed during startup**: the heap initial size (`-Xms`) or `MaxRAMPercentage` may exceed the limit before the application even runs.

## Collector symptoms

| Symptom | Possible cause | Next step |
|---|---|---|
| Long young pauses | High allocation or survivor copying | Allocation profile; young sizing; collector comparison |
| Long mixed/full pauses | Old-gen pressure, humongous objects, evacuation failure | Heap dump, region/occupancy log, consider a different collector |
| Low throughput, high GC CPU | Heap too small or allocation rate too high | Measure live set; increase heap or reduce allocation |
| Pause spikes after upgrade | New default (for example G1 everywhere in 27, compact headers) | Compare flags and a recording before/after; test explicitly |
| Frequent ZGC cycles | Allocation rate or heap sizing | Same allocation work; ZGC is not a leak fix |

## Threads and locks

- **Deadlock**: confirmed by the JVM's own detection or `ThreadMXBean.findDeadlockedThreads`. Fix lock ordering or use a timeout.
- **Pool starvation**: many threads blocked on the same resource. Bound and isolate pools; add timeouts.
- **Pinned virtual thread**: measured with `jdk.VirtualThreadPinned` on JDK 21-23 when a `synchronized` block blocks. Prefer `ReentrantLock`, or JDK 24+ with JEP 491.
- **Thread leak**: thread count rises with requests. Every thread needs an owner and a shutdown path.

## Class loading and modules

- `ClassNotFoundException`: missing from the classpath/module path or wrong loader.
- `NoClassDefFoundError`: present at compile time, missing at run time, or a failed static initializer (check for a preceding `ExceptionInInitializerError`).
- `LinkageError` / `ClassCastException` with the same class name: two loaders defined the class. Find the defining loaders (`getClassLoader()`).
- `InaccessibleObjectException`: strong encapsulation. Add a scoped `opens`, not a blanket `--add-opens java.base/...`.

## Misleading evidence

- A single thread dump.
- A GC log without timestamps or flags.
- A heap dump taken after a restart (it shows the healthy state).
- A benchmark without warm-up on a JIT runtime.
- A histogram that shows shallow size instead of retained size.
- A container metric that reports the host's memory rather than the cgroup limit.

## Reporting a blocker

When no process, dump, JDK or `jcmd` access is available:

1. give the exact command and the error;
2. state which hypothesis remains untested;
3. give the safest next step and what evidence it would produce;
4. never present an inference as a measurement.
