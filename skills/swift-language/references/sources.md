# Sources

Opened 2026-12-08. Verify versions again before relying on them.

| Source | Version / fact | URL |
|---|---|---|
| The Swift Programming Language | Canonical language reference: optionals, protocols, generics, result builders, macros, error handling | https://docs.swift.org/swift-book/ |
| Swift.org macOS install and release table | Swift 6.4.x line; current download 6.4.3 (2026-11-20) | https://www.swift.org/install/macos/ |
| `swiftlang/swift` GitHub releases | Swift 6.4.3 on 2026-11-20; 6.4.2 on 2026-10-30 | https://github.com/swiftlang/swift/releases |
| Xcode 27 release notes | Xcode 27 includes Swift 6.4 and the 27 SDK family | https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes |
| Swift Concurrency Migration Guide repository | Migration context that crosses language and concurrency | https://github.com/swiftlang/swift-migration-guide |

## Version caveats

- Language features are gated by compiler version and language mode, not by the Xcode marketing version. Confirm with `swift --version` and the target's `SWIFT_VERSION`.
- The Swift book tracks the current release; a project may be pinned older, so check availability annotations against the installed toolchain.
- No external Swift skill was verified in `catalog/external-skills.yaml` on this date.
