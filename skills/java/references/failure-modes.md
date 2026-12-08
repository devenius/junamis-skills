# Failure modes and recovery

Task-specific failures for Java work, with detection and recovery. Always establish the JDK, language level and build tool first.

## Version and compilation

| Failure | Detection | Recovery |
|---|---|---|
| Feature newer than the effective level | `javac` "invalid source release" or unknown syntax | Read `--release`/toolchain; raise it deliberately or rewrite |
| `source`/`target` without `--release` | Compiles on a newer JDK, fails on the older runtime with `NoSuchMethodError` | Add `--release` matching the runtime |
| Preview feature without both flags | Compile error, or `UnsupportedClassVersionError` at run time | `--enable-preview` at compile and run time, same JDK; or avoid |
| Class file version mismatch | `UnsupportedClassVersionError: ... major version N` | Align the compiling JDK with the runtime |
| Wrong JDK in CI | Works locally, fails in CI | Record both `java -version`s; pin a toolchain |

## Dependencies and classpath

| Failure | Detection | Recovery |
|---|---|---|
| Version conflict | `NoSuchMethodError`, `AbstractMethodError`, duplicate classes | Dependency tree; BOM/constraint; exclude the stale path |
| Scope leak | Test library on the runtime classpath, or `provided` missing at run time | Fix the scope; test the packaged artifact |
| Fat-jar service files | `ServiceConfigurationError` | Merge `META-INF/services`; verify with `jar tf` |
| Module-path reflection | `InaccessibleObjectException` | Add a scoped `opens` or `--add-opens`, then plan removal |

## Runtime

| Failure | Detection | Recovery |
|---|---|---|
| Heap OOM | `OutOfMemoryError: Java heap space`, heap dump | Find the retained set; fix the leak or size the heap with evidence |
| Metaspace OOM | `OutOfMemoryError: Metaspace`, class count rising | Find the retained loader (often a redeploy or proxy leak) |
| Container OOM-kill | Exit code 137, RSS near the limit, heap below `-Xmx` | Lower `-Xmx`/percentage, bound direct memory and threads, re-measure RSS |
| Direct-buffer OOM | `OutOfMemoryError: Direct buffer memory` | Bound `MaxDirectMemorySize`, fix NIO leaks |
| Native thread exhaustion | `unable to create native thread` | Bound pools, check `ulimit -u`, avoid one thread per request without a limit |
| GC pause spike | GC log, JFR | Measure before changing collector; reduce allocation or adjust heap |

## Concurrency

| Failure | Detection | Recovery |
|---|---|---|
| Swallowed interrupt | Task will not stop | Restore the flag or rethrow `InterruptedException` |
| Virtual-thread pinning | Carrier blocked, low throughput (JDK 21-23 with `synchronized`) | Use `ReentrantLock`, or JDK 24+ where JEP 491 removed this pinning |
| Pooled virtual threads | Queueing and thread-local reuse | New thread per task; bound the scarce resource with a `Semaphore` |
| Unbounded executor | Queue growth, memory growth | Bounded pool and queue with a rejection policy |

## Reporting a blocker

When a JDK, build tool, dependency, container runtime or dump is unavailable, report:

1. the exact command attempted and its output;
2. what could not be established;
3. what is still safe to conclude from the evidence available;
4. the next step that needs the missing resource.

Never claim a build, test, GC run, profile or benchmark passed when it was not executed. Distinguish **passed**, **failed**, **skipped** and **not run**.
