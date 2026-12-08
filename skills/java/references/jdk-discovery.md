# JDK discovery and release policy

Use this reference when you must identify what is actually installed, or when LTS versus non-LTS support changes the recommendation.

## Release cadence

- A **feature release** ships every six months, in March and September, and increments the major version (for example 25, 26, 27).
- An **LTS line** is designated by vendors roughly every two years (17, 21, 25, then 29 planned for 2027). The major version is identical to a feature release; "LTS" is a support commitment, not a different language.
- **Update releases** (CPU/PSU) ship quarterly, usually in January, April, July and October, plus out-of-band security releases.

As checked on 2026-12-08:

| Line | Type | GA | Notes |
|---|---|---|---|
| 27 | Feature (non-LTS) | 2026-09-15 | Latest release; short support window, superseded by 28 |
| 26 | Feature (non-LTS) | 2026-03-17 | End of support already reached |
| 25 | LTS | 2025-09-16 | Latest LTS; Oracle support into the 2030s |
| 21 | LTS | 2023-09-19 | Widely deployed |
| 17 | LTS | 2021-09-14 | Still common |
| 11 | LTS | 2018-09-25 | Legacy but supported by some vendors |
| 8 | LTS | 2014-03 | Legacy |
| 29 | LTS (planned) | 2027-09 | Next LTS |

Dates and vendor support differ. Always check the vendor's own roadmap for the distribution actually deployed; a "Java 17" from one vendor can outlive another vendor's support by years.

## Version-string reading

`java -version` prints the distribution, version, build and date, for example:

```
openjdk version "21.0.13" 2026-10-20 LTS
OpenJDK Runtime Environment Temurin-21.0.13+10 (build 21.0.13+10-LTS)
OpenJDK 64-Bit Server VM Temurin-21.0.13+10 (build 21.0.13+10-LTS, mixed mode, sharing)
```

Record the major version, the vendor, and whether the line is marked LTS. The same major version from two vendors is not the same support story.

## Discovery commands

```bash
java -version
javac -version
echo "$JAVA_HOME"
java -XshowSettings:properties -version      # vendor, version, vm name, file encodings
java -XshowSettings:system -version          # container CPU / memory view
update-alternatives --list java 2>/dev/null  # Debian/Ubuntu style installs
sdk list java 2>/dev/null                    # if SDKMAN is present
mvn -version                                # Maven prints the JDK it will use
./gradlew javaToolchains                     # Gradle's detected toolchains
jcmd <pid> VM.version                        # the JDK of a running process
```

Do not assume the shell `java` is the one the build uses. Maven and Gradle can select a different JDK through `JAVA_HOME`, toolchains, or their daemon configuration.

## Choosing a target line

1. Read the project's declared level (`--release`, toolchain, `<source>`/`<target>`) before suggesting an upgrade.
2. Prefer an LTS line for production unless the project already tracks feature releases deliberately.
3. Check the runtime, the build JDK, the container base image and the framework's supported range - they can differ.
4. Treat a preview feature as tied to one exact JDK; it cannot be used across lines.
5. Record the decision: target level, JDK vendor, update stream and the date checked.

## Version caveats

- Feature-to-release mapping is stable, but preview and incubator APIs change between releases.
- Vendor support windows are commercial policy and change; this file's dates are a snapshot, not a guarantee.
- Defaults (GC, heuristics, deprecations) can change between majors. Confirm with `java -XX:+PrintFlagsFinal -version` on the installed JDK.
