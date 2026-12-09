# Sources

Opened 2026-12-08. Verify versions again before relying on them.

| Source | Version / fact | URL |
|---|---|---|
| Swift Package Manager documentation | Canonical SwiftPM reference | https://docs.swift.org/latest/documentation/packagemanagerdocs/ |
| Xcode 27 release notes | Xcode 27 includes Swift 6.4 and the 27 SDK family; requires macOS Tahoe 26.6+ | https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes |
| Xcode 27.2 release notes | Xcode 27.2 includes Swift 6.4 and the 27.2 SDKs; notes Swift Testing/XCTest interoperability settings | https://developer.apple.com/documentation/xcode-release-notes/xcode-27_2-release-notes |
| Apple Developer releases | Xcode 27.2 (27B52) on 2026-10-29; Xcode 27.3 RC (27C47) on 2026-12-07 | https://developer.apple.com/news/releases/ |
| Swift.org macOS install and release table | Swift 6.4.x line; current download 6.4.3 (2026-11-20) | https://www.swift.org/install/macos/ |
| `swiftlang/swift` GitHub releases | Swift 6.4.3 on 2026-11-20 | https://github.com/swiftlang/swift/releases |

## Version caveats

- Xcode bundles a Swift version that may lag the latest swift.org toolchain. Record both `swift --version` and `xcodebuild -version`.
- SwiftPM manifest APIs depend on the `// swift-tools-version:` line, not on the Xcode version.
- Linter and formatter versions are not asserted here; discover them from the project's lockfiles, Mintfile, plugin declarations or CI configuration.
- Swift Testing availability depends on the Xcode and Swift toolchain installed; confirm before migrating from XCTest.
- No external Swift skill was verified in `catalog/external-skills.yaml` on this date.
