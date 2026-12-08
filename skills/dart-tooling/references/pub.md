# pub, pubspec and lockfile

The pubspec declares what a package is and what it needs; pub resolves it into `pubspec.lock`; the SDK constraint decides both compatibility and language version.

## Pubspec fields that matter

```yaml
name: my_package
description: One sentence about the package.
version: 1.2.0
environment:
  sdk: ^3.5.0
  flutter: ">=3.22.0"      # only in Flutter packages
dependencies:
  http: ^1.2.0
dev_dependencies:
  test: ^1.25.0
  lints: ^5.0.0
```

- `name` is required, lowercase with underscores.
- `version`, `description`, `homepage`/`repository` matter for publishing.
- `environment.sdk` is required; `dart pub get` fails without a lower bound.
- The lower bound is the default **language version** for every library in the package.
- `flutter:` constrains the Flutter SDK; only the lower bound is enforced.
- `platforms:` declares supported platforms for publishing.
- `false_secrets:` suppresses leak-detection false positives; it is not a substitute for removing secrets.
- `ignored_advisories:` suppresses named advisories; record why.
- `publish_to: none` prevents accidental publishing.

## Constraints

- `^3.5.0` means `>=3.5.0 <4.0.0`.
- Caret syntax in SDK constraints is allowed from Dart 2.19; older pubspecs use `'>=2.12.0 <3.0.0'`.
- Keep the SDK lower bound at the oldest SDK the package genuinely supports. Raising it is a breaking change for users.
- Dependency ranges should be semver-compatible; avoid broad ranges that silently pick incompatible majors.
- `dependency_overrides` are a debugging tool, not a shipping policy.

## Resolution

```bash
dart pub get          # resolve and write pubspec.lock
dart pub upgrade      # ignore the lockfile and pick newest compatible
dart pub upgrade --major-versions
dart pub deps         # show the resolved graph
dart pub outdated     # show upgradable packages
```

- `pub get` respects the lockfile when present and compatible.
- `upgrade` re-resolves; review the diff.
- A resolution conflict means constraints cannot all be satisfied: read the message, find the shared dependency, and decide which constraint to change.
- Workspaces resolve together; a member's constraint participates in the shared resolution.

## Lockfile policy

- **Application packages:** commit `pubspec.lock` so deployments are reproducible.
- **Regular/library packages:** do not commit it; regenerate to test against the latest compatible versions.
- Never resolve a conflict by editing the lockfile.
- Review lockfile diffs as supply-chain changes.

## Do not commit

`.dart_tool/`, `build/`, and (for packages) `pubspec.lock`. Keep secrets out of the pubspec and source; pub's leak detection is a limited safety net.

## Troubleshooting

| Message | Meaning | Action |
|---|---|---|
| "version solving failed" | Constraints incompatible | Align or widen constraints; check SDK bound |
| "requires SDK version >=X" | Installed SDK too old | Upgrade SDK or lower the constraint if truly compatible |
| "pubspec has no lower-bound SDK constraint" | Missing `environment.sdk` | Add one |
| Lockfile changes on every machine | Different SDK or path overrides | Pin the SDK; remove overrides |
| Package not found | Name or repository error | Check spelling and `publish_to`/hosted config |

## Sources

- Pubspec reference: https://dart.dev/tools/pub/pubspec
- What not to commit: https://dart.dev/tools/pub/private-files
- Language versioning: https://dart.dev/language/versioning

Accessed 2026-12-08.
