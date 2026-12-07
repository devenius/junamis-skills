# State failure modes

## When to load this reference

Use when state is duplicated, a filter is lost, an effect loops, persisted data crashes the app, tabs disagree, or hydration produces different markup.

## Triage sequence

1. Identify the value, its writer and every reader.
2. Reproduce the failure with a reload, a Back navigation and a second tab.
3. Inspect the URL, storage and network payloads at the moment of failure.
4. Compare the first client render with the server markup when the failure appears on load.
5. Add a temporary log of the value's transitions; remove it before completion.

## Symptom table

| Symptom | Likely cause | Fix | Test |
|---|---|---|---|
| Two copies disagree | Duplicated ownership | Choose one canonical source; derive the other | Change via each path and assert one value |
| Filter resets on reload | State only in memory | Move navigational state to the URL | Reload and assert inputs and results |
| Back does nothing or skips states | `replaceState` used for navigation, or no `popstate` handling | Push navigable states; handle Back/Forward | Navigate, Back, Forward |
| URL updates on every keystroke | No debounce or replace policy | Debounce; use replace for transient corrections | Type quickly and inspect history length |
| Endless render/effect loop | Effect writes state derived from its dependencies | Derive during render or move update to the event | Watch render count; remove effect |
| Stale handler value | Closure captured an old value | Read current state or use a functional update | Trigger after an update |
| App crashes after deploy | Stored payload shape changed | Version, validate, migrate or discard | Seed old and malformed payloads |
| Signed-out user sees old data | Storage not scoped or purged | Clear on identity change; scope keys | Sign out and sign in as another user |
| Tabs overwrite each other | No cross-tab policy | Storage event or BroadcastChannel; choose merge or reject | Edit the same value in two tabs |
| Hydration mismatch | Time, random, locale or storage used during first render | Serialize deterministic initial state; defer client-only values | Compare server HTML and first client render |
| Theme flashes and shifts layout | Preference applied after paint | Inline a safe initial value or reserve space | Reload with a non-default theme |
| Store change rerenders everything | Broad subscription or new object identity | Split state, select narrowly, stabilize references | Profile before and after |
| Memoized value is stale | Dependency list incomplete | Fix dependencies or remove memoization | Change each input; assert output |
| Share link exposes data | Sensitive value placed in URL | Remove it; use a server session or opaque reference | Inspect history and referrer |

## URL-specific traps

- Reading `location.search` directly in a component that the router also controls can fight the router. Use one owner.
- Writing a default value into the URL on first load creates a history entry the user did not ask for. Use replace or leave it absent.
- Arrays encoded by repeated keys and by a delimiter need different decoders. Pick one and test both a single and a multiple value.
- A `page` beyond the last page should clamp or show an empty state deliberately, not request an invalid offset.
- `decodeURIComponent` on an already-decoded value can throw. Use `URLSearchParams` consistently.
- Parameter values used in a query, redirect or HTML sink must be validated and encoded. An open redirect from a `next` parameter is a security defect.
- Removing a filter should remove the parameter or set the canonical default; leaving a stale value creates a link that does not match the UI.

## Persistence-specific traps

- `localStorage` is synchronous; reading a large payload during render blocks paint. Read small values or move large data to IndexedDB.
- Quota exhaustion throws. A failed write must not leave the UI claiming success.
- Private browsing and storage partitioning can make storage unavailable or isolated. Code must degrade, not crash.
- JSON parse errors are common after partial writes or manual edits. Guard every read.
- Two tabs writing the same key produce last-write-wins at the storage level; there is no transaction across tabs.
- Clearing storage on sign-out is necessary but not sufficient if the data was also copied into memory or a service worker cache.

## SSR and hydration traps

- A module-level store on the server is shared across requests and can leak one user's data into another's HTML.
- `Date.now()`, `Math.random()`, `crypto.randomUUID()` and locale formatting can differ between server and client.
- Reading `window` during render fails on the server or produces a different first client render.
- Deferring a value with an effect avoids the mismatch but can flash. Prefer a stable placeholder or a serialized value that is safe to expose.
- Hydration warnings are evidence of a real ownership or determinism problem, not noise to suppress.

## Migration risks

- Removing a store before all consumers are migrated causes runtime errors that tests may miss if routes are untested.
- Keeping both copies "temporarily" without an owner creates permanent drift.
- Changing URL parameter names breaks bookmarks and shared links. Support the old name for a deprecation window and canonicalize.
- Changing a persistence schema without a version makes rollback unsafe.

## Blocked-work reporting

Report the migration as blocked when:

- a product decision is required about shareability, persistence or cross-tab conflict,
- the router owns history in a way that conflicts with direct URL writes and its API is unknown,
- the storage mechanism or SSR mode cannot be inspected,
- a consumer cannot be migrated without a feature change that is out of scope.

State the exact decision needed and the safest temporary owner. Do not add a third copy of the value as a workaround.

## Sources

- MDN, `History.pushState()` (2025-06-23), `URLSearchParams` (2026-10-26), `Window.localStorage` (2026-10-12), `storage` event (2026-10-26) — accessed 2026-12-07.
- React documentation, You Might Not Need an Effect and Managing State, accessed 2026-12-07.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024, SC 3.2.2 and 2.4.3 — accessed 2026-12-07.
