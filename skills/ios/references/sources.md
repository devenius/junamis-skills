# Sources

Checked 2026-12-08. Primary sources only; re-check versions before relying on them.

| Source | Version / date | URL |
|---|---|---|
| Apple, SDK and system requirements | Xcode 27.2; Swift 6.4 compiler; iOS 27.2 SDK; deployment targets iOS 15–27; macOS Tahoe 26.6+ | https://developer.apple.com/support/xcode |
| Apple, Releases | Xcode 27.2 (27B52) 2026-10-29; iOS 27.2 2026-10-26; Xcode 27.3 RC 2026-12-07; iOS 27.3 RC 2026-12-07 | https://developer.apple.com/news/releases/ |
| Apple, Xcode 27 Release Notes | Xcode 27 line | https://developer.apple.com/documentation/Xcode-Release-Notes/xcode-27-release-notes |
| Apple, Upcoming requirements | Target iOS 13+ since 2026-09-09; Xcode 26+/iOS 26 SDK+ since 2026-04-28 | https://developer.apple.com/news/upcoming-requirements/ |
| Apple, SwiftUI | Current documentation | https://developer.apple.com/documentation/swiftui |
| Apple, NavigationStack | Current documentation | https://developer.apple.com/documentation/swiftui/navigationstack |
| Apple, Observation | Current documentation | https://developer.apple.com/documentation/observation |
| Apple, Swift packages | Current documentation | https://developer.apple.com/documentation/xcode/swift-packages |
| Apple, Concurrency | Current documentation | https://developer.apple.com/documentation/swift/concurrency |
| Swift.org, Install Swift | Swift 6.4.3 | https://www.swift.org/install/ |
| Swift.org, What's new in Swift, November 2026 | Published 2026-11-11; notes CocoaPods trunk read-only from 2026-12-02 | https://www.swift.org/blog/whats-new-in-swift-november-2026/ |
| CocoaPods, Releases | 1.17.0, 2026-07-06 | https://github.com/CocoaPods/CocoaPods/releases |
| Apple, Human Interface Guidelines | Current | https://developer.apple.com/design/human-interface-guidelines/ |
| Apple, Accessibility | Current | https://developer.apple.com/accessibility/ |

## Version caveats

- Apple's support table lists the compiler as Swift 6.4 for Xcode 27.2; swift.org separately lists Swift 6.4.3 as the latest open-source release. Patch numbers can differ between the Xcode toolchain and swift.org; report the toolchain you actually invoked.
- Xcode 27.3 and iOS 27.3 were release candidates on the check date, not stable. Do not present them as the current stable.
- App Store minimum requirements change. The dates above are what the requirements page said on 2026-12-08; re-read the page before submission.
- CocoaPods is in a sunset state. Existing pods remain installable; do not assume new versions will be published.
