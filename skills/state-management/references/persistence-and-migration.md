# Persistence and migration

## When to load this reference

Load when choosing where client state survives a reload, versioning a stored payload, scoping data to a user, synchronizing tabs, changing a storage key or URL parameter, or planning a migration with a rollback path.

## 1. Choose the engine by lifetime and sensitivity

| Engine | Lifetime | Capacity | Use for | Avoid |
|---|---|---|---|---|
| In-memory store | Page session | RAM | Live UI state, caches | Anything that must survive reload |
| URL | Bookmark/history | Practical URL limits | Filters, sort, page, selected ID | Tokens, personal data, large payloads |
| `sessionStorage` | Tab session | Small (about 5 MB) | Per-tab drafts, wizard progress | Cross-tab preferences |
| `localStorage` | Until cleared | Small (about 5 MB) | Theme, density, non-sensitive preferences | Tokens, payment data, full records |
| IndexedDB | Until cleared | Large | Offline documents, caches, queues | Simple flags where synchronous read is required |
| Server | Per account | Server-defined | Authoritative records, cross-device drafts | Data that must work offline |

Capacity figures are browser-dependent; treat them as design guidance, not a guarantee. Prefer the smallest engine that satisfies the requirement, and verify quota failure behavior.

## 2. Versioned envelope

Every persisted payload should carry a version and be validated on read:

```ts
type Envelope<T> = { version: number; state: T };

function readStored<T>(
  key: string,
  version: number,
  validate: (value: unknown) => value is T,
  migrate: (value: unknown, from: number) => T | null,
): T | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Envelope<unknown>;
    if (typeof parsed?.version !== "number") return null;
    if (parsed.version === version) return validate(parsed.state) ? parsed.state : null;
    const migrated = migrate(parsed.state, parsed.version);
    return migrated !== null && validate(migrated) ? migrated : null;
  } catch {
    return null; // corrupt or hand-edited data
  }
}
```

Rules:

- Bump the version for any breaking shape change, including a changed default that must win over stored data.
- Validate with a schema or a hand-written guard; `JSON.parse` is not type-safe.
- On an unknown future version, discard or keep the old key untouched; never half-read it.
- Write the migrated payload back once, then continue.
- Keep the previous key readable for one release if rollback matters.

## 3. Scope and purge

- Include the user or tenant in the key, or store it inside the payload and reject a mismatch.
- Purge on sign-out, account switch and permission downgrade. A shared browser must not show the previous user's draft.
- Define expiry for recoverable drafts; stale drafts are a privacy and correctness problem.
- Exclude secrets, tokens, payment data, full personal records and authorization claims.
- Provide a user-facing way to clear local data where the product promises it.

## 4. Cross-tab behavior

| Policy | Mechanism | Use when |
|---|---|---|
| Last write wins | `storage` event or `BroadcastChannel` | Preferences where any value is acceptable |
| Merge | Version vectors or field-level timestamps | Drafts edited in parallel |
| Reject stale write | Compare a revision before writing | One editor must not overwrite another |
| Reload required | Detect a version mismatch and prompt | A schema changed under an open tab |

Test two tabs: change a shared value in each, then confirm the documented policy is observable. Do not assume `storage` fires in the tab that made the change; it fires in the others.

## 5. URL as a persisted contract

Filters, sort, page and selected IDs in the URL are a public interface:

- Validate and default unknown or invalid values.
- Preserve unknown parameters when rewriting the URL.
- Use `replace` for transient typing and `push` for meaningful navigation.
- Support old parameter names for a deprecation window; bookmarks outlive deploys.
- Keep secrets and personal data out of the URL; it reaches history, logs, analytics and referrers.

## 6. Migration plan

1. **Name the change.** New key, new version, new parameter or a library swap.
2. **Write the reader first.** Accept old and new shapes; keep writes on the old shape until the reader ships.
3. **Backfill on read.** Migrate lazily when a user opens the app; avoid a blocking global migration on startup.
4. **Switch writes.** Once readers are deployed, write only the new shape.
5. **Observe.** Log counts of migrated, discarded and failed payloads without logging the payload itself.
6. **Remove the old reader.** After the compatibility window, delete the old branch and the old key.

For a store-library migration, wrap the old store behind the same hook or selector the UI already uses. Migrate one slice, verify its transitions, then delete the old store. A persisted payload may need a one-time import into the new store; do it behind the same versioned reader.

## 7. Rollback

- Keep the previous deployment able to read the old key for one release.
- Do not delete the old key on first write; mark it superseded and remove it after the window.
- If the new reader fails, fall back to defaults or the old key rather than crashing.
- Record the exact key, version and migration branch so on-call can act without reading the code.
- Test rollback by seeding a new-version payload and running the old build's reader.

## 8. Failure behavior

| Failure | Detection | Safe response |
|---|---|---|
| Corrupt JSON | Parse error | Discard the value, use defaults, optionally rewrite |
| Wrong shape | Validation failure | Discard or migrate; never cast |
| Quota exceeded | `setItem` throws | Keep in-memory state, disable persistence, inform the user if consequential |
| Storage unavailable | Getter throws or returns `undefined` | Run without persistence; do not crash |
| Another user's payload | Identity mismatch | Discard and purge |
| Future version | Version greater than current | Leave untouched; do not downgrade silently |
| Cross-tab conflict | Revision mismatch | Apply the documented merge/reject policy |

## 9. Verification

- Seed v0, current and future versions; the app migrates, keeps or discards as documented.
- Seed malformed JSON, `null`, an array where an object is expected and an oversized payload.
- Sign out and sign in as another user; the previous draft is gone.
- Change a shared preference in two tabs; the chosen policy is visible.
- Reload, share the URL, use Back and Forward; filters and selections round-trip.
- Deny storage (private mode or a test stub); the app still renders and mutations still work in memory.
- Confirm no token, email, full record or internal flag appears in storage, URL, analytics or logs.

## Sources

- MDN, `Window.localStorage`, `Window.sessionStorage`, `Window.indexedDB`, `Storage` and `storage` event, accessed 2026-12-07: https://developer.mozilla.org/
- MDN, `History.pushState()` and `URLSearchParams`, accessed 2026-12-07: https://developer.mozilla.org/
- Zustand documentation, *persist* and *Persisting store data* (Zustand 5.1.0), accessed 2026-12-07: https://zustand.docs.pmnd.rs/reference/middlewares/persist.html
- Jotai documentation, *Storage* and `atomWithStorage` (Jotai 3.1.0), accessed 2026-12-07: https://jotai.org/docs/utilities/storage
- Valtio documentation, *How to persist states* (Valtio 2.3.2), accessed 2026-12-07: https://valtio.dev/docs/how-tos/how-to-persist-states
- React documentation, *You Might Not Need an Effect*, accessed 2026-12-07: https://react.dev/learn/you-might-not-need-an-effect
