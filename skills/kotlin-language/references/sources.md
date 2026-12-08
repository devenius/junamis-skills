# Sources and verification log

Opened 2026-12-08. Versions are anchors; check the project.

## Version anchors

| Project | Version at check | Date | Source |
|---|---|---|---|
| Kotlin | 2.5.0 | 2026-12-02 | https://kotlinlang.org/docs/releases.html |
| Kotlin 2.4 line | 2.4.21 | 2026-10-08 | https://kotlinlang.org/docs/releases.html |

Kotlin 2.5 is supported until 2028-06-02; 2.4 until 2027-12-03. K2 has been the default compiler since Kotlin 2.0.0.

## Documentation

| Topic | URL |
|---|---|
| Null safety | https://kotlinlang.org/docs/null-safety.html |
| Calling Java from Kotlin | https://kotlinlang.org/docs/java-interop.html |
| Context parameters | https://kotlinlang.org/docs/context-parameters.html |
| Release process | https://kotlinlang.org/docs/releases.html |
| Gradle configuration (compiler options, targets) | https://kotlinlang.org/docs/gradle-configure-project.html |

## Version caveats

- Context receivers and context parameters are experimental and evolving; the syntax and opt-in flags can change between Kotlin releases. Verify against the installed compiler.
- Standard library APIs (`buildList`, `enum.entries`, explicit backing fields) can be newer than the language version suggests; check both the language and stdlib versions.
- JSpecify handling has its own compiler option and default level; do not assume the same diagnostic severity on an older Kotlin.
- No external skill recommendation applies; nothing was installed or copied.
