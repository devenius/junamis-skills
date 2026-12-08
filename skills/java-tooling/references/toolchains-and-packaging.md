# Toolchains, packaging and AOT

Use this reference when the JDK must be selected, the artifact must be produced, or startup must be optimized.

## Toolchains and JDK switching

Five mechanisms can decide the JDK, and they are not equivalent:

| Mechanism | Ensures the JDK? | Prevents newer APIs? | Scope |
|---|---|---|---|
| Java toolchain (`java.toolchain.languageVersion` / Maven toolchains) | Yes | No | Project/task |
| `--release` (javac, `options.release`) | No | Yes | Compile |
| `sourceCompatibility`/`targetCompatibility` | No | No | Compile bytecode level only |
| `JAVA_HOME` | Yes, globally | No | Shell/session |
| IDE setting | Inside the IDE | No | Developer only |

Recommended combination: a toolchain for the JDK, plus `--release` when the runtime target is older than the compiling JDK.

Gradle:

```kotlin
java {
    toolchain { languageVersion = JavaLanguageVersion.of(21) }
}
tasks.withType<JavaCompile>().configureEach { options.release = 17 }
```

- Gradle auto-detects local JDKs; a resolver plugin (for example the Foojay convention plugin) enables auto-provisioning. Without network access, the JDK must be installed.
- `./gradlew javaToolchains` lists what was detected and where.

Maven:

- `~/.m2/toolchains.xml` declares JDK installations by `jdkHome` and version.
- `maven-toolchains-plugin` selects one for the build.
- `maven.compiler.release` or `<release>` sets the API level; `maven.compiler.source/target` does not.

Always record the JDK used by the compiler, the test runner and the application separately. They can differ through the daemon, the surefire fork or the launch script.

## Packaging

| Artifact | Tool | Trade-off |
|---|---|---|
| Thin jar | `jar`, `maven-jar-plugin` | Requires a classpath; smallest |
| Fat/uber jar | Maven Shade, Gradle Shadow, Spring Boot repackage | Self-contained; merged service files and hidden conflicts |
| WAR | `maven-war-plugin` | Needs a servlet container |
| Runtime image | `jlink` | Small, modular runtime; must include every needed module |
| Native installer | `jpackage` | Platform-specific installer with a bundled runtime |
| Native executable | GraalVM Native Image | Fast startup and low memory; closed-world limits and reflection configuration |
| AOT/CDS cache | JDK AOT cache (Leyden) | Faster startup/warm-up; must be regenerated per build and JDK |

### jlink

```bash
jdeps --print-module-deps --ignore-missing-deps app.jar
jlink --add-modules java.base,java.sql,java.naming --output runtime-image \
      --strip-debug --no-header-files --no-man-pages
```

- `jlink` links a runtime from the module graph. Missing modules fail at run time, not link time - test the image.
- It works best with a modular application; for a classpath app, infer modules with `jdeps` and verify.
- Service providers, locale data, time zones and CA certificates must be included deliberately.

### jpackage

```bash
jpackage --type deb --input target/lib --main-jar app.jar \
         --main-class com.example.Main --runtime-image runtime-image \
         --name app --app-version 1.4.0
```

- Produces platform-native packages (deb, rpm, msi, exe, dmg, pkg). Usually run on the target platform.
- Needs an input directory with the jars and either a runtime image or a JDK.
- Installer naming, desktop files, icons and upgrade behaviour are platform concerns.

### AOT and CDS

Two different families:

1. **JDK AOT/CDS (Project Leyden).** Class-data sharing and the AOT cache, which became a JDK feature in JDK 24 and evolved in 25+ (AOT class loading and linking, AOT method profiling, command-line ergonomics). The archive embeds class metadata and profile data; it is tied to the JDK, the classpath and the application version. Regenerate it in the build, do not commit a stale one. Exact option names have changed between releases: inspect `java -XX:+PrintFlagsFinal -version | grep -i aot` and the JDK's own documentation for the installed version.
2. **GraalVM Native Image.** A closed-world ahead-of-time compiler. It needs configuration for reflection, resources, JNI and proxies, has different GC and JFR capabilities, and produces a native executable rather than a JVM image. It is a different runtime, not a flag on HotSpot.

Do not conflate them. State which one you mean and which JDK/tool provides it.

## Runtime configuration in the build

- Maven surefire/failsafe: `<argLine>`, `<systemPropertyVariables>`, `<environmentVariables>`.
- Gradle `Test`: `jvmArgs`, `systemProperty`, `useJUnitPlatform()`.
- `JAVA_TOOL_OPTIONS` and `JDK_JAVA_OPTIONS` are read from the environment and can silently override the build.
- Container entrypoints often add `-XX:MaxRAMPercentage`; check the effective flags rather than the Dockerfile alone.

## Reproducible release checklist

1. Pin the wrapper version and checksum.
2. Pin the toolchain JDK and vendor.
3. Pin every dependency and plugin.
4. Use a lockfile or complete `dependencyManagement`.
5. Set a fixed archive timestamp and reproducible file order.
6. Build from clean, twice, and compare checksums.
7. Verify the artifact starts (`java -jar`, the `jlink` image, the installer).
8. Record what was not verified.
