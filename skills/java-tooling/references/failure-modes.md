# Failure modes and recovery

Build and test failures, their signatures and the fix. Diagnose with the project's own wrapper.

## Environment and JDK

| Failure | Detection | Recovery |
|---|---|---|
| Wrong JDK | "class file version", compiler level mismatch | Declare a toolchain; align CI and local; add `--release` |
| Missing `--release` | Compiles on 21, fails on 17 with `NoSuchMethodError` | Set `release` and rebuild |
| Wrapper ignored | CI uses a different Maven/Gradle | Call `./mvnw`/`./gradlew` everywhere |
| Toolchain not found | Gradle: "No matching toolchains"; Maven: plugin error | Install the JDK or configure a resolver; `./gradlew javaToolchains` |
| Offline build fails | `-o` cannot resolve | Pre-populate the repository cache or restore network |

## Dependency resolution

| Failure | Detection | Recovery |
|---|---|---|
| Version conflict | `NoSuchMethodError`, `AbstractMethodError` | `dependency:tree` / `dependencies`, then BOM or constraint |
| Duplicate classes | Same class in two jars | Remove one artifact or shade with relocation |
| Scope leak | Test library on the runtime classpath | Fix the scope; test the packaged artifact |
| Dynamic version drift | Build changes without a commit | Pin versions; lock dependencies |
| SNAPSHOT in release | Non-reproducible artifact | Release versions only |
| Repository unavailable | Resolution error | Mirror or controlled proxy; do not add random repositories |

## Compilation and tests

| Failure | Detection | Recovery |
|---|---|---|
| Tests not discovered | Zero tests run | `useJUnitPlatform()`, engine dependency, surefire config |
| Tests run twice | Jupiter and Vintage both present | Remove the vintage bridge or the duplicate dependency |
| Integration tests not run | `verify` skips them | Failsafe plugin or a Gradle task bound to `check` |
| Container tests skipped | Docker unavailable | Fail or tag explicitly; never report as passed |
| Test ordering dependency | Passes alone, fails in suite | Isolate state; no shared static data |
| Flaky timing | Intermittent failures | Inject a clock; explicit waits |

## Packaging

| Failure | Detection | Recovery |
|---|---|---|
| Fat jar missing service files | `ServiceConfigurationError` | Merge `META-INF/services` in the shade configuration |
| Manifest lacks `Main-Class` | `no main manifest attribute` | Configure the jar/application plugin or `--main-class` |
| `jlink` image missing modules | `ClassNotFoundException` at run time | Add modules from `jdeps`; retest the image |
| `jpackage` fails | Platform tooling missing | Run on the target platform with the required tools |
| Stale AOT cache | JVM ignores or rejects it | Regenerate in the build; never commit it |
| Non-reproducible jar | Different checksums | Fixed timestamp, file order, pinned plugins and toolchain |

## Security and operations

| Failure | Detection | Recovery |
|---|---|---|
| Credentials in `pom.xml`/`gradle.properties` | Secret in the repository | Remove, rotate, use environment variables or a credential store |
| Unpinned plugin | Build changes silently | Pin the plugin version and verify its provenance |
| Untrusted repository | Dependency confusion | Controlled mirror, checksums, dependency verification |
| Test hitting production | Real credentials or data | Use containers and synthetic data; guard with explicit profiles |
| CI logs leaking secrets | Tokens in output | Mask variables; never log full command lines with credentials |

## Reporting a blocker

When a JDK, wrapper distribution, repository or container runtime is unavailable, report:

1. the exact command and error;
2. what could not be built or tested;
3. what can still be concluded;
4. the next step that needs the missing resource.

Never claim a build or test passed when it was skipped or not executed. Distinguish **passed**, **failed**, **skipped** and **not run**.
