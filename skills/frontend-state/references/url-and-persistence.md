# URL state and client persistence

## When to load this reference

Use when moving filters, tabs or pagination into the URL; implementing storage, versioning or expiry; synchronizing tabs; or making initial state safe for server rendering.

## URL state

### What belongs in the URL

Put state in the URL when at least one is true:

- the user should be able to bookmark or share the view,
- reload must preserve it,
- Back and Forward should traverse it,
- the state identifies which resource or query is shown.

Keep out: secrets, personal data, large payloads, transient focus, and values that change on every keystroke without debounce. A search *query* can be in the URL; the in-progress text in the input does not have to update history on every character.

### Read and write

```ts
const params = new URLSearchParams(location.search);

const filters = {
  q: params.get("q") ?? "",
  sort: ["newest", "oldest"].includes(params.get("sort") ?? "")
    ? (params.get("sort") as "newest" | "oldest")
    : "newest",
  page: Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1),
};
```

Rules:

- Validate every parameter against an allowlist; never pass it through to a query, template or DOM sink unchecked.
- Apply defaults for missing or invalid values, and write the canonical value back if the product needs a stable link.
- Preserve unrelated parameters when updating one key, unless the product explicitly resets the view.
- Use `history.pushState` for a new navigable state (filter applied, page changed) and `replaceState` for high-frequency corrections (normalizing a default) so Back is not polluted.
- Listen to `popstate` for Back/Forward. If the router owns history, use the router's API instead of raw history calls.
- Encode values with `URLSearchParams`, not string concatenation. Arrays need a documented convention (repeated keys or a delimiter) and a decoder that handles both.
- Debounce writes for free-text search, and cancel or ignore in-flight results that no longer match the URL.

### Round-trip tests

| Step | Expected |
|---|---|
| Set filter and sort | URL contains canonical values; view updates |
| Reload | Same view; inputs reflect the URL |
| Copy URL into a new tab | Same view; no dependence on in-memory state |
| Back then Forward | Previous and next views restore without a full reload |
| Invalid `page=abc` | Defaults safely; no exception |
| Unknown parameter | Ignored or preserved according to policy |
| Empty result | URL remains shareable; empty state is not an error |
| Sensitive value | Never present in the URL |

## Persistence selection

| Mechanism | Lifetime | Size | Use for | Avoid |
|---|---|---|---|---|
| `localStorage` | Until cleared | Small, synchronous | Preferences, non-sensitive flags, versioned drafts | Tokens, personal records, large caches |
| `sessionStorage` | Tab session | Small, synchronous | Per-tab wizard position, transient filters | Cross-tab coordination, durable drafts |
| IndexedDB | Until cleared | Large, asynchronous | Offline records, files, queues | Simple flags; synchronous render initialization |
| URL | History/bookmark | Small | Shareable view state | Secrets, payloads, large filters |
| Server session | Server policy | Server-side | Identity, authorization, durable drafts | Purely local UI preferences |

`localStorage` is synchronous and origin-scoped. It is readable by any script on the origin, so an XSS defect exposes it. Treat it as public to the origin, not as secure storage.

## Versioned payloads

Store a schema version beside the data:

```ts
type Stored<T> = { version: number; savedAt: number; value: T };

function readStored<T>(key: string, version: number, validate: (v: unknown) => v is T): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Stored<unknown>;
    if (parsed.version !== version) {
      localStorage.removeItem(key);
      return null;
    }
    if (Date.now() - parsed.savedAt > MAX_AGE_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return validate(parsed.value) ? parsed.value : null;
  } catch {
    localStorage.removeItem(key);
    return null;
  }
}
```

- Never trust stored JSON. Validate its shape and types.
- On a version mismatch, migrate or discard. Do not attempt to read an old shape as if it were current.
- Handle quota errors on write; a failed preference write must not break the interaction.
- Scope keys by user or tenant where the value is identity-specific, and purge on sign-out or account switch.
- Keep a maximum age for drafts and offline data; stale drafts should not surprise the user.

## Cross-tab coordination

- The `storage` event fires in *other* tabs for `localStorage` and `sessionStorage` changes; it does not fire in the tab that wrote the value.
- `BroadcastChannel` carries structured messages and is suitable for "signed out", "theme changed" or "draft updated" events. It does not persist.
- Define the conflict policy: last-write-wins for preferences is usually fine; for drafts, merge or reject with an explanation.
- Do not broadcast secrets or full payloads. Send an identifier and let the other tab refetch.
- On sign-out in one tab, purge identity-scoped storage and notify other tabs so they do not keep rendering the previous user's data.

## SSR-safe initialization

- Do not read `localStorage`, `window.matchMedia` or `navigator` during the server render or the first client render unless the value is serialized into the page.
- If the server cannot know a preference, render a stable default and apply the stored value after hydration. Avoid a flash that moves layout.
- Serialize only data that is safe to expose in the HTML. A server-rendered token is a leaked token.
- Ensure the client's initial store state is created per request on the server, not shared across requests in a module-level singleton.

## Review checklist

- URL parameters are allowlisted, validated and defaulted.
- History mode is deliberate: push for navigation, replace for normalization.
- Back/Forward and reload are tested.
- Storage is versioned, validated, expiring and identity-scoped.
- Sign-out clears all identity-scoped persistence and notifies other tabs.
- No secret or personal record is stored where scripts can read it.
- Server and first client render agree.

## Sources

- MDN, `History.pushState()` (2025-06-23), `URLSearchParams` (2026-10-26), `Window.localStorage` (2026-10-12), `storage` event (2026-10-26), `BroadcastChannel` (2024-06-03) — accessed 2026-12-07.
- W3C, WCAG 2.2, Recommendation dated 12 December 2024, SC 3.2.2 and 2.4.3 — accessed 2026-12-07.
- React documentation, You Might Not Need an Effect, accessed 2026-12-07.
