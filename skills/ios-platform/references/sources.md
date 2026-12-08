# Sources

Checked 2026-12-08. Primary sources only; re-check versions before relying on them.

| Source | Version / date | URL |
|---|---|---|
| Apple, User Notifications | Current documentation | https://developer.apple.com/documentation/usernotifications |
| Apple, Background Tasks | Current documentation | https://developer.apple.com/documentation/backgroundtasks |
| Apple, Keychain services | Current documentation | https://developer.apple.com/documentation/security/keychain-services |
| Apple, URLSession | Current documentation | https://developer.apple.com/documentation/foundation/urlsession |
| Apple, WidgetKit | Current documentation | https://developer.apple.com/documentation/widgetkit |
| Apple, Local Authentication | Current documentation | https://developer.apple.com/documentation/localauthentication |
| Apple, Core Data | Current documentation | https://developer.apple.com/documentation/coredata |
| Apple, SwiftData | Current documentation | https://developer.apple.com/documentation/swiftdata |
| Apple, Privacy manifest files | Current documentation | https://developer.apple.com/documentation/bundleresources/privacy_manifest_files |
| Apple, App Review Guidelines | Current | https://developer.apple.com/app-store/review/guidelines/ |
| Apple, Upcoming requirements | iOS 13+ target since 2026-09-09; Xcode 26+/iOS 26 SDK+ since 2026-04-28 | https://developer.apple.com/news/upcoming-requirements/ |
| Apple, SDK and system requirements | Xcode 27.2; iOS 27.2 SDK | https://developer.apple.com/support/xcode |
| Apple, App Store Connect Help | Current | https://developer.apple.com/help/app-store-connect/ |

## Version caveats

- Permission behavior, privacy-manifest enforcement and background-execution limits change between iOS releases. Always verify against the deployment target and the installed SDK.
- App Store minimum SDK requirements are updated over time; the dates above reflect the requirements page on 2026-12-08.
- Extension memory limits and background budgets are system-defined and undocumented in exact numbers; do not invent figures. Measure on the target device.
- Keychain and app-group behavior differs between simulator, device and reinstall; test the actual scenario.
