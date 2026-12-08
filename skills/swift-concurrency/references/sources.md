# Sources

Opened 2026-12-08. Versions are as reported on that date; re-check before relying on them.

| Source | Version / fact | URL |
|---|---|---|
| The Swift Programming Language, Concurrency | Canonical reference for async/await, tasks, actors, sendability | https://docs.swift.org/swift-book/documentation/the-swift-programming-language/concurrency/ |
| Swift Concurrency Migration Guide | Official migration guidance source | https://github.com/swiftlang/swift-migration-guide |
| Swift.org macOS install and release table | Swift 6.4.x line; current download 6.4.3 (2026-11-20) | https://www.swift.org/install/macos/ |
| `swiftlang/swift` GitHub releases | Swift 6.4.3 on 2026-11-20; 6.4.2 on 2026-10-30 | https://github.com/swiftlang/swift/releases |
| Xcode 27 release notes | Xcode 27 includes Swift 6.4 | https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes |

## Version caveats

- Strict-concurrency behaviour depends on the language mode and checking level, not only the compiler version. Record `SWIFT_VERSION`, `SWIFT_STRICT_CONCURRENCY` and any upcoming-feature flags.
- Defaults and specific flags change between Swift releases. Read the installed toolchain's settings and release notes rather than quoting a default from memory.
- The migration guide tracks the current release; an older pinned toolchain may not support every technique it describes.
- No external Swift skill was verified in `catalog/external-skills.yaml` on this date.
