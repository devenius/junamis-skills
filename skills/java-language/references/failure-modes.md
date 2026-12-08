# Failure modes and recovery

Source-level failures, their compiler or runtime signature, and the fix.

## Compilation and language level

| Failure | Detection | Recovery |
|---|---|---|
| Modern syntax below the level | "invalid source release", "patterns are not supported", "records are not supported" | Read `--release`/toolchain; raise it deliberately or rewrite |
| Preview feature rejected | "preview feature ... not enabled" | `--enable-preview` at compile and run time on the same JDK, or avoid |
| Class file version | `UnsupportedClassVersionError: major version N` at run time | Compile with `--release` matching the runtime |
| Switch not exhaustive | Compiler error after adding a sealed subtype | Handle the new case instead of adding `default` |
| Ambiguous overload with patterns | Compile error | Reorder or make the patterns disjoint |

## Generics and erasure

| Failure | Detection | Recovery |
|---|---|---|
| `ClassCastException` from a raw type | `-Xlint:unchecked` warning ignored | Remove the raw type, fix the cast, do not suppress |
| Heap pollution | `@SafeVarargs` on a method that leaks the array | Fix the signature; do not annotate an unsafe method |
| Cannot create generic array | `new List<String>[10]` rejected | Use a collection or `Array.newInstance` with an unchecked cast confined to one place |
| `instanceof` impossible | `instanceof List<String>` rejected | Match `List<?>` and check elements separately |
| Bridge-method oddity | Duplicate-looking stack frames | Expected for covariant overrides; read the source method |

## Exceptions and resources

| Failure | Detection | Recovery |
|---|---|---|
| Swallowed interrupt | Task ignores shutdown | Rethrow or `Thread.currentThread().interrupt()` |
| Caught `Throwable` | Application continues in a broken state | Catch the specific exception; let `Error` propagate |
| Leaked resource | File descriptors or connections grow | Try-with-resources; inspect suppressed exceptions |
| `close()` failure hidden | Only the primary exception is visible | Read `getSuppressed()` |
| Exception used for control flow | Slow hot path, noisy logs | Return a result type or a sentinel |
| Lost cause | `throw new RuntimeException(e.getMessage())` | Pass the cause: `new RuntimeException("msg", e)` |

## Records and sealed types

| Failure | Detection | Recovery |
|---|---|---|
| Mutable component | Caller mutates a list from an accessor | Defensive copy in the compact constructor and accessor |
| Record used as an entity | Framework needs a no-arg constructor or mutability | Use a class for the entity, a record for the DTO |
| Sealed subtype in another package | Compile error without a named module | Move it, or declare the module |
| `non-sealed` opened too wide | Exhaustiveness lost | Narrow the hierarchy; keep `non-sealed` deliberate |

## Concurrency

| Failure | Detection | Recovery |
|---|---|---|
| Pinned virtual thread | JFR `jdk.VirtualThreadPinned`, low throughput | `ReentrantLock`, or JDK 24+ |
| Pooled virtual threads | Queueing, thread-local reuse | New thread per task |
| Unbounded executor | Queue and memory growth | Bounded pool/queue with a rejection policy |
| Deadlock | JVM-detected cycle | Consistent lock order or timeouts |
| Data race | Flaky results | `jcstress`, happens-before, immutability or locks |
| Shutdown hang | Non-daemon threads or ignored interrupt | Own every thread; close executors |

## Modules and reflection

| Failure | Detection | Recovery |
|---|---|---|
| `InaccessibleObjectException` | Reflection into a non-opened package | Declare `opens` or a scoped `--add-opens`, then plan removal |
| `IllegalAccessError` | Reading a non-exported package | Declare `requires`/`exports` correctly |
| `NoClassDefFoundError` on the module path | Missing `requires` or automatic module name | Add the dependency to the descriptor |

## Reporting a blocker

When a compiler, JDK level or dependency is unavailable, give the exact `javac` command, the error, what remains untested, and the safest next step. Never claim a compile or test passed when it was not run. Distinguish **passed**, **failed**, **skipped** and **not run**.
