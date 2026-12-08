# Sources

Checked 2026-12-08. Primary sources only; re-check versions before relying on them.

| Source | Version / date | URL |
|---|---|---|
| Apple, Observation | Current documentation | https://developer.apple.com/documentation/observation |
| Apple, Concurrency | Current documentation | https://developer.apple.com/documentation/swift/concurrency |
| Apple, SwiftUI | Current documentation | https://developer.apple.com/documentation/swiftui |
| Apple, NavigationStack | Current documentation | https://developer.apple.com/documentation/swiftui/navigationstack |
| Apple, Core Data | Current documentation | https://developer.apple.com/documentation/coredata |
| Apple, SwiftData | Current documentation | https://developer.apple.com/documentation/swiftdata |
| Apple, SDK and system requirements | Xcode 27.2; Swift 6.4 compiler; iOS 27.2 SDK; deployment targets iOS 15–27 | https://developer.apple.com/support/xcode |
| Apple, Releases | Xcode 27.2 (27B52), 2026-10-29 | https://developer.apple.com/news/releases/ |
| Apple, XCTest | Current documentation | https://developer.apple.com/documentation/xctest |
| Swift.org, Install Swift | Swift 6.4.3 | https://www.swift.org/install/ |

## Version caveats

- The Observation macro requires iOS 17+; `NavigationStack` requires iOS 16+. On older deployment targets use `ObservableObject` and older navigation APIs.
- Xcode 27.2 ships the Swift 6.4 compiler, but a project may still compile in Swift 5 language mode. Check `SWIFT_VERSION`; do not assume Swift 6 diagnostics apply.
- Swift 6.4.3 on swift.org is the open-source toolchain; the Xcode-bundled compiler may report a different patch version.
- TCA and other architecture libraries are third-party and versioned independently; this skill does not assume any is installed.
