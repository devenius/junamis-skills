# Sources

Checked 2026-12-08. Primary sources only; re-check versions before submission.

| Source | Version / date | URL |
|---|---|---|
| Apple, App Review Guidelines | Current | https://developer.apple.com/app-store/review/guidelines/ |
| Apple, Upcoming requirements | Target iOS 13+ since 2026-09-09; Xcode 26+/iOS 26 SDK+ since 2026-04-28 | https://developer.apple.com/news/upcoming-requirements/ |
| Apple, App Store Connect Help | Current | https://developer.apple.com/help/app-store-connect/ |
| Apple, TestFlight | Current; 100 internal / 10,000 external testers, 100 builds, 30 devices per tester | https://developer.apple.com/testflight/ |
| Apple, Privacy manifest files | Current | https://developer.apple.com/documentation/bundleresources/privacy_manifest_files |
| Apple, SDK and system requirements | Xcode 27.2; Swift 6.4; iOS 27.2 SDK; deployment targets iOS 15–27 | https://developer.apple.com/support/xcode |
| Apple, Releases | Xcode 27.2 (27B52) 2026-10-29; Xcode 27.3 RC 2026-12-07 | https://developer.apple.com/news/releases/ |
| Apple, Accessibility | Current | https://developer.apple.com/accessibility/ |

## Version caveats

- `ExportOptions.plist` method names and keys change between Xcode majors. Read `xcodebuild -help` from the installed Xcode.
- App Store upload floors change over time; the dates above are what Apple's requirements page said on 2026-12-08.
- TestFlight limits are Apple's published numbers on the check date and may change.
- App Store Connect UI flows change frequently; treat the help page as authoritative over any remembered menu path.
- The owner's actual certificates, profiles, App Store Connect record and agreements are authoritative for what can ship.
