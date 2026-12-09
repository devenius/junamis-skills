# SwiftPM

## Manifest structure

```swift
// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "Example",
    platforms: [.macOS(.v14), .iOS(.v17)],
    products: [
        .library(name: "ExampleKit", targets: ["ExampleKit"]),
        .executable(name: "example", targets: ["ExampleCLI"]),
    ],
    dependencies: [
        .package(url: "https://example.com/Dependency.git", from: "1.2.0"),
    ],
    targets: [
        .target(
            name: "ExampleKit",
            dependencies: ["Dependency"],
            swiftSettings: [.enableUpcomingFeature("<feature>")],
            resources: [.process("Resources")]
        ),
        .executableTarget(name: "ExampleCLI", dependencies: ["ExampleKit"]),
        .testTarget(name: "ExampleKitTests", dependencies: ["ExampleKit"]),
    ]
)
```

- The first line is mandatory and controls which manifest APIs exist.
- `platforms` sets the minimum deployment target for each platform; without it, SwiftPM uses its own defaults, which may be older than the app's.
- Products are the public surface; targets are the build units.
- `swiftSettings`, `linkerSettings` and `cSettings` are typed; `unsafeFlags` is rejected when a package is consumed as a dependency, so avoid it in libraries.

## Targets

| Target type | Purpose |
|---|---|
| `.target` | A library module |
| `.executableTarget` | A module with a `main` entry point or `@main` |
| `.testTarget` | Tests, linked to a target |
| `.macro` | Compile-time macro implementation |
| `.plugin` | Build or command plugin |
| `.binaryTarget` | Prebuilt XCFramework or artifact bundle |

Declare dependencies by target, not by module import. A target that imports a module it does not depend on fails to build even if another target links it.

## Dependencies

- `.package(url:from:)` uses range resolution; `.package(url:exact:)` pins one version; `.branch` and `.revision` are floating and should be deliberate.
- `.package(path:)` is for local monorepos.
- Each dependency exposes products; depend on the product, not the package, in a target:
  `.product(name: "Dependency", package: "Dependency")`.
- `Package.resolved` records the resolved versions and revisions. Commit it for applications so builds are reproducible.
- `swift package show-dependencies` prints the graph; look for duplicated majors of the same package.
- Transitive pins can force a version you did not choose; align constraints rather than fighting the resolver.

## Common commands

```bash
swift package init --type library
swift package describe
swift package dump-package
swift package show-dependencies
swift package resolve
swift package update
swift build
swift build -c release
swift run <executable>
swift test
swift test --filter <TestName>
swift test --enable-code-coverage
swift package clean
swift package diagnose-api-breaking-changes <baseline>
```

## Resources and plugins

- `.process("Resources")` applies platform rules; `.copy("Resources")` copies verbatim.
- Access bundled resources with `Bundle.module`.
- Build plugins can generate sources; command plugins automate workflows. Plugins are code in the build graph; review them.
- Macro targets depend on swift-syntax, and the consuming target depends on the macro target.

## Reproducibility

- Pin the toolchain (container image, Swiftly version or CI Xcode) and the lockfile together.
- `swift build --disable-automatic-resolution` (or the equivalent flag supported by your toolchain) fails instead of silently updating a stale lockfile; confirm the flag name with `swift build --help` for your version.
- Cache `.build` in CI by lockfile hash, not by date.
- Do not commit `.build` or derived artifacts.
