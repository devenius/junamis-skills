# Sources

Opened 2026-12-08. Versions are what the source reported on that date; verify again before relying on them.

| Source | Version / fact | URL |
|---|---|---|
| Swift.org macOS install and release table | Swift 6.4.2 (2026-10-29), 6.4.1 (2026-10-12), 6.4.0 (2026-09-14); current download line 6.4.x | https://www.swift.org/install/macos/ |
| `swiftlang/swift` GitHub releases | Swift 6.4.3 released 2026-11-20; 6.4.2 on 2026-10-30; 6.4.0 on 2026-09-15 | https://github.com/swiftlang/swift/releases |
| Apple Developer releases | Xcode 27.2 (27B52) on 2026-10-29; Xcode 27.3 RC (27C47) on 2026-12-07 | https://developer.apple.com/news/releases/ |
| Xcode 27 release notes | Xcode 27 includes Swift 6.4 and iOS/iPadOS/tvOS/watchOS/macOS/visionOS 27 SDKs; requires macOS Tahoe 26.6+ | https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes |
| Xcode 27.2 release notes | Xcode 27.2 includes Swift 6.4 and the 27.2 SDK family | https://developer.apple.com/documentation/xcode-release-notes/xcode-27_2-release-notes |
| Xcode release notes index | Lists Xcode 27.x notes | https://developer.apple.com/documentation/xcode-release-notes |
| The Swift Programming Language | Canonical language reference | https://docs.swift.org/swift-book/ |
| Swift Package Manager documentation | Canonical SwiftPM docs | https://docs.swift.org/latest/documentation/packagemanagerdocs/ |
| Swift Concurrency Migration Guide repository | Canonical migration guide source | https://github.com/swiftlang/swift-migration-guide |

## Version caveats

- swift.org's current download and the Swift bundled in Xcode can be different patch releases. Record `swift --version`, not a marketing name.
- Xcode release notes describe the SDK and the Swift version shipped, but a project may pin a different toolchain.
- Release dates come from the sources above; patch contents are not summarised here.
- Documentation pages are the authority for API behaviour; this table records only that they were opened and what version context was verified.
