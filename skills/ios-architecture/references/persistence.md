# Persistence boundaries

Load when choosing a storage mechanism or keeping storage out of views and models.

## Choose by data class

| Data | Mechanism | Why |
|---|---|---|
| Small preferences (theme, flags) | `UserDefaults` / `@AppStorage` | Simple, synchronous, not for secrets or large data. |
| Secrets, tokens, credentials | Keychain (see `ios-platform`) | Encrypted at rest, access-controlled, survives reinstall by design. |
| Structured app data, relationships, queries | SwiftData (iOS 17+) or Core Data | Object graph, persistence, migrations, change tracking. |
| Complex SQL, bulk data, shared with extensions | SQLite (for example GRDB) or a shared store | Explicit queries and transactions, predictable schema. |
| Files, exports, attachments | `FileManager` in the app container | Large blobs belong outside the database. |
| Cache | `URLCache`, `Caches/` directory | Evictable; never the source of truth. |

Do not put tokens in `UserDefaults`, large blobs in `UserDefaults`, or product data in `@AppStorage` just because it is convenient.

## Repository boundary

```swift
protocol OrderRepository: Sendable {
    func all() async throws -> [Order]
    func save(_ order: Order) async throws
    func delete(id: UUID) async throws
}

struct Order: Identifiable, Sendable, Equatable {
    let id: UUID
    var total: Decimal
}
```

The adapter may use SwiftData, Core Data or SQLite. Views and feature models depend on the protocol. This keeps UI testable and lets you swap storage without touching screens.

Rules:

- Views never import the persistence framework.
- Models do not expose managed objects across isolation boundaries.
- The adapter owns context/actor isolation.
- Errors are translated into domain errors the UI can present.

## SwiftData specifics

- `@Model` classes are reference types bound to a `ModelContext`.
- `@Query` in a view couples the view to the store; acceptable for simple screens, less so for complex flows.
- Use one context for the main UI and a separate context or actor for background imports.
- Pass `PersistentIdentifier` across tasks, then re-fetch.
- Migrations: define a `VersionedSchema` and `SchemaMigrationPlan` once the schema has shipped. Test migration against a copy of an old store.
- The container must be created once at the app boundary; do not create containers per view.

## Core Data specifics

- `NSPersistentContainer` at the app boundary; `viewContext` for UI, `newBackgroundContext()` for background work.
- `NSManagedObject` is not `Sendable`. Use `NSManagedObjectID` or fetch into value types.
- Batch operations for large imports (`NSBatchInsertRequest`), then merge changes.
- Lightweight migrations for additive changes; mapping models/heavyweight for structural ones. Back up a store before migrating.
- `automaticallyMergesChangesFromParent` and merge policies determine whose write wins; state it.

## Migrations and data safety

1. Version the schema from the first release.
2. Write a migration test using a fixture store from the previous version.
3. Never ship a migration that can delete user data without an explicit product decision.
4. Keep a rollback story: can the previous app version read the new store? Often not; say so.
5. Store secrets outside the database so a database reset does not log everyone out unexpectedly (or deliberately does).

## Files

- Documents: user-visible, backed up, encrypted as configured.
- Library/Application Support: app data, backed up.
- Library/Caches: evictable, not backed up.
- tmp: transient.
- Set file protection for sensitive files (`.completeUnlessOpen`, `.completeUntilFirstUserAuthentication`, `.complete`).
- Use security-scoped bookmarks for user-selected files outside the container.

## Sharing with extensions and widgets

- App Groups create a shared container: `FileManager.containerURL(forSecurityApplicationGroupIdentifier:)`.
- Keychain sharing uses an access group, not an app group.
- Share the smallest possible schema/module; migrations must consider both app and extension versions running at once.
- Widgets are short-lived: never do heavy migration there.

## Testability

- Unit-test the adapter against an in-memory store or a temporary directory.
- Round-trip: save, fetch, update, delete, and error paths.
- Migration test with a checked-in fixture.
- UI tests should not depend on a developer's existing simulator data; launch with a reset argument or a seeded store.

## Verification

```bash
# Find the store and the model container wiring
rg -n "ModelContainer|NSPersistentContainer|@Query|ModelContext" .
# Find direct storage imports in views
rg -n "import (SwiftData|CoreData)" --glob "*.swift"
```

Complete when every read/write has one owner, secrets are outside the database, migrations are tested, and no view imports a database framework directly.
