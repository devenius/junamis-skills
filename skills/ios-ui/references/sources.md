# Sources

Checked 2026-12-08. Primary sources only; re-check versions before relying on them.

| Source | Version / date | URL |
|---|---|---|
| Apple, Human Interface Guidelines | Current | https://developer.apple.com/design/human-interface-guidelines/ |
| Apple, Accessibility | Current | https://developer.apple.com/accessibility/ |
| Apple, SwiftUI | Current documentation | https://developer.apple.com/documentation/swiftui |
| Apple, NavigationStack | Current documentation | https://developer.apple.com/documentation/swiftui/navigationstack |
| Apple, Observation | Current documentation | https://developer.apple.com/documentation/observation |
| Apple, App Review Guidelines | Current | https://developer.apple.com/app-store/review/guidelines/ |
| Apple, SDK and system requirements | Xcode 27.2; Swift 6.4; iOS 27.2 SDK; deployment targets iOS 15–27 | https://developer.apple.com/support/xcode |
| Apple, Releases | Xcode 27.2 (27B52), 2026-10-29 | https://developer.apple.com/news/releases/ |
| Apple, App Store Connect Help | Current | https://developer.apple.com/help/app-store-connect/ |

## Version caveats

- SwiftUI APIs are gated by deployment target: `NavigationStack` and `NavigationSplitView` are iOS 16+, `@Observable` and `ContentUnavailableView` are iOS 17+. Check the project target before recommending them.
- The HIG is updated with each OS release; appearance guidance (materials, glass effects) changes. Verify against the installed SDK.
- Contrast targets: WCAG AA figures are stated as a general floor; Apple's HIG may give different specific guidance. Treat them as complementary.
- Simulator VoiceOver and real-device behavior can differ; device testing is authoritative.
