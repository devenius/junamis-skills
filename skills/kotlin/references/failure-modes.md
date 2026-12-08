# Failure modes and recovery

Task-specific failures for Kotlin work at the family level. Child skills carry their own deeper tables.

## Build and version

| Failure | Evidence | Recovery |
|---|---|---|
| Kotlin plugin newer than the Gradle/AGP pair supports | Deprecation warnings, missing DSL accessors, plugin resolution error | Check the KGP compatibility table; pin a supported triple (Kotlin, Gradle, AGP) rather than upgrading one alone |
| Gradle wrapper and CI image disagree | Local build passes, CI fails | Commit the wrapper and use it (`./gradlew`); state the JDK the daemon uses |
| Version catalog drift | Plugin and library versions disagree, or stdlib appears twice | One `[versions]` entry per family; align Kotlin plugin, stdlib and kotlinx where documented |
| JDK mismatch between compile and test | `UnsupportedClassVersionError` or jvmTarget incompatibility | Configure a toolchain (`jvmToolchain`) instead of relying on the daemon JDK |
| Maven Local leaks into the build | Works on one machine only | Remove `mavenLocal()` from shared repositories; resolve from declared repositories |

## Source sets and platforms

| Failure | Evidence | Recovery |
|---|---|---|
| `commonMain` calls a platform-only API | One target compiles, another reports unresolved reference | Move the code to the platform source set or introduce `expect`/`actual` |
| Android-only dependency in shared code | Gradle variant resolution error | Put it in `androidMain`; keep `commonMain` on common artifacts |
| Native target lacks a library | Link or compile failure for one target only | Check the library's multiplatform support; scope the dependency |
| Generated sources not registered | IDE flags generated code; incremental build misses it | Register with the source-set `generatedKotlin` API |

## Language boundary

| Failure | Evidence | Recovery |
|---|---|---|
| Platform type assumed non-null | `NullPointerException` from Java code | Add nullability annotations at the Java boundary or handle explicitly; avoid blanket `!!` |
| `lateinit` read before assignment | `UninitializedPropertyAccessException` | Prefer nullable with explicit check, or initialise in the guaranteed path |
| Extension shadowed by a member | The extension never runs | Remember members win over extensions; rename or call explicitly |
| Smart cast rejected | Compiler error after a null/type check | Use a local `val`, or restructure the condition; do not cast blindly |

## Process

| Failure | Evidence | Recovery |
|---|---|---|
| Unverified claim | "It should work" with no task output | Run the named Gradle task and record the result, or mark it not run |
| Broad refactor for a narrow defect | Diff spans unrelated source sets | Revert, bound the change, add a characterisation test |
| Silent dependency upgrade | Lockfile or catalog changed without a decision | Separate the upgrade from the fix; record the compatibility check |

When blocked, report the exact command, the missing toolchain or SDK, the evidence already collected, and which decision remains conditional. Never present an unverified mechanism as confirmed.
