# Flutter data sources

## When to load this reference

Load when a claim depends on a Flutter or Dart version, a package API, a platform default, or when recording dated evidence for a change report.

## Verified facts and dates

Checked 2026-12-08.

| Fact | Source | Retrieved |
|---|---|---|
| Flutter stable is 3.50.2 with Dart 3.14.2, released 2026-12-05 | Flutter release manifest, `releases_linux.json` | 2026-12-08 |
| The Flutter documentation site reflects Flutter 3.50 (page updated 2026-11-20) | docs.flutter.dev archive / page footers | 2026-12-08 |
| Dart's current release line is 3.14; Flutter 3.50.2 bundles Dart 3.14.2 | dart.dev *What's new*; Flutter release manifest | 2026-12-08 |
| Flutter app architecture uses MVVM with a UI layer and a data layer of repositories over services | docs.flutter.dev *Guide to app architecture* (2026-05-05) | 2026-12-08 |
| JSON can be serialized manually or with code generation; codegen is aimed at medium/large projects | docs.flutter.dev *JSON and serialization* (2026-11-20) | 2026-12-08 |
| `sqflite` is the SQLite plugin used by the SQLite cookbook; raw SQL with a versioned schema | docs.flutter.dev *Persist data with SQLite* (2026-10-13) | 2026-12-08 |
| `shared_preferences` stores simple key-value data and is not a database | docs.flutter.dev *Store key-value data on disk* (2026-11-10) | 2026-12-08 |
| `http` 1.6.0, `dio` 5.11.1, `sqflite` 2.4.6, `drift` 2.35.4, `shared_preferences` 2.5.6, `hive` 2.2.3, `hive_ce` 2.24.0, `connectivity_plus` 7.3.2, `flutter_riverpod` 3.5.0 | pub.dev package API | 2026-12-08 |

## Pages consulted

- https://storage.googleapis.com/flutter_infra_release/releases/releases_linux.json
- https://docs.flutter.dev/data-and-backend/networking
- https://docs.flutter.dev/data-and-backend/serialization/json
- https://docs.flutter.dev/app-architecture/guide
- https://docs.flutter.dev/app-architecture/case-study/data-layer
- https://docs.flutter.dev/cookbook/networking/fetch-data
- https://docs.flutter.dev/cookbook/persistence/sqlite
- https://docs.flutter.dev/cookbook/persistence/key-value
- https://docs.flutter.dev/cookbook/networking/background-parsing
- https://docs.flutter.dev/perf/isolates
- https://dart.dev/libraries/async/async-await
- https://dart.dev/libraries/async/using-streams
- https://dart.dev/language/concurrency
- https://dart.dev/resources/whats-new
- https://pub.dev/api/packages/

## Cautions

- The release manifest is authoritative for the current SDK; a project may be on an older major for months. Read `pubspec.yaml` and `pubspec.lock` first.
- Package APIs change across majors. `shared_preferences` has both legacy and newer async APIs; `hive` has not published since 2022 while `hive_ce` is a maintained fork. Confirm the installed version's API on pub.dev before using an option.
- A page's modification date does not prove the project uses that version.
- Platform behavior (SQLite availability, isolate support, file paths) differs between Android, iOS, web and desktop. Verify on each shipping target.

## Sources

All sources above were opened on 2026-12-08. The project's installed versions and lockfile override any general statement in this file.
