# Toolchain, language mode and versions

## What to discover

```bash
swift --version
swiftc --version
xcodebuild -version
xcode-select -p
xcrun --sdk iphoneos --show-sdk-version   # when an Apple SDK is involved
```

Record the exact compiler string. `swift --version` reports the toolchain the shell will use, which may be Swiftly, Xcode's toolchain or Command Line Tools; `xcode-select -p` tells you which developer directory Xcode builds use.

## Verified versions at authoring time

Checked 2026-12-08:

- Swift 6.4.3, released 2026-11-20, is the current download on swift.org; 6.4.2 shipped 2026-10-29, 6.4.1 on 2026-10-12 and 6.4.0 on 2026-09-14.
- Xcode 27.2 (27B52), released 2026-10-29, includes Swift 6.4 and the iOS 27.2 / macOS 27.2 SDKs. Xcode 27.3 RC (27C47) appeared 2026-12-07.
- Xcode 27 requires macOS Tahoe 26.6 or later.

Sources: <https://www.swift.org/install/macos/>, <https://github.com/swiftlang/swift/releases>, <https://developer.apple.com/news/releases/>, <https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes>.

Do not assume any of these is installed. The project may pin an older Xcode, a Swiftly toolchain, a container image or a Linux toolchain.

## Language mode

Swift has both a compiler version and a language mode. They are not the same:

- **Swift 6 mode** turns the complete strict-concurrency checking into errors. Code that compiled with warnings in Swift 5 may fail here.
- **Swift 5 mode** keeps data-race issues as warnings by default, with upcoming-feature flags enabling pieces of Swift 6 behaviour incrementally.
- Modes can be set per target. A package can contain a Swift 6 target that depends on a Swift 5 target.

Where to look:

| Build system | Setting |
|---|---|
| SwiftPM | `swiftLanguageModes` / per-target `swiftLanguageMode` in `Package.swift`, gated by tools version |
| Xcode | `SWIFT_VERSION` per target and configuration; `SWIFT_STRICT_CONCURRENCY` level |
| Command line | `-swift-version 5` or `6`, plus upcoming-feature flags |

Swift 4 and 4.2 modes can still appear in old projects. Treat them as legacy and confirm before advising.

## Deployment targets versus SDKs

`IPHONEOS_DEPLOYMENT_TARGET`, `MACOSX_DEPLOYMENT_TARGET` and `platforms:` in the manifest set the oldest OS the app must run on. The SDK is the newest API surface. A project can build against the newest SDK and still deploy to an OS many major versions older, so availability checks matter:

```swift
if #available(iOS 17, macOS 14, *) {
    // newer API
} else {
    // fallback
}
```

Do not raise the deployment target to make a diagnostic disappear unless the user agrees; it is a product decision.

## Package tools version

`// swift-tools-version:` in `Package.swift` controls which manifest APIs exist and which default language mode a package starts with. A package with tools version 5.x cannot use manifest APIs added in 6.x. Changing the tools version is a build change, not a formatter preference.

## Reproducibility

- Commit `Package.resolved` for applications; understand why libraries may not.
- Record the Xcode version in CI configuration or documentation.
- Prefer a pinned toolchain file or container image over "whatever is installed".
- Re-run resolution deliberately after a dependency change and review the diff.
