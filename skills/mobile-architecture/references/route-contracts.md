# Route contracts

Design the route tree as a contract: every screen has an owner, a stable identity, typed params and defined behavior for every entry path.

## Route taxonomy

| Structure | Use for | Watch |
|---|---|---|
| Stack | Linear flows: onboarding, checkout, detail | Unbounded growth; cap the depth |
| Tabs | Persistent top-level destinations | Each tab usually owns a stack; reselect behavior |
| Modal / sheet | Transient tasks detached from the main stack | Dismissal should not lose unsaved input silently |
| Drawer | Many unequal destinations | Poor on tablets; hides navigation |
| Nested navigator | Independent back semantics per subtree | Deep nesting is hard to reason about and restore |

Choose from the product's information hierarchy. A library default (tabs first, stack second) is not an architecture.

## Typed route params

- Params are serializable primitives or small plain objects: IDs, filters, an optional return path.
- Never pass whole entities, functions, class instances, tokens or secrets. Navigation state can be persisted to disk, logged by crash reporters and restored after an update.
- Fetch entity details from the owning cache by ID inside the screen.
- Version persisted navigation state when its shape can change across app updates.

## Link URL conventions

- One scheme and host per app; paths are stable and documented.
- Specific paths are matched before wildcards; test the full matrix for collisions.
- Query parameters are validated and bounded in size.
- No credentials or personal data in URLs; URLs end up in logs, referrers and screenshots.
- Unknown paths resolve to a not-found screen, never to an arbitrary tab.

## Authentication gate matrix

| Session state | Public route | Protected route | Role-gated route |
|---|---|---|---|
| Logged out | Render | Redirect to login, remember intended target | Redirect to login |
| Logged in | Render | Render | Redirect to forbidden unless role matches |
| Expired / stale | Render | Re-authenticate, do not render data | Re-authenticate |
| Wrong role | Render | Render | Show forbidden or safe home |

Rules:

- Return paths are allowlisted and re-validated after login; never redirect to an arbitrary URL supplied by a link.
- Login, logout and role change **replace or reset** the stack. Do not leave authenticated screens behind a logout.
- A hidden tab is not authorization; the server enforces access.

## Restoration contract

Decide per route what survives process death:

- **Always safe to restore:** top-level tab and scroll position of public lists.
- **Re-authorize before render:** detail screens with personal data.
- **Never restore:** a confirmation dialog mid-action, a payment sheet, a screen whose params are stale.

The OS may restore a snapshot you did not intend; treat restored state as untrusted input.

## Entry-point inventory

List every way the app can open, and map it:

| Entry | Example | Must handle |
|---|---|---|
| Cold start, no link | Icon tap | Default route |
| Cold start, link | Universal link / app link | Parse before UI; auth gate |
| Warm start, link | Same while running | Deduplicate; consume once |
| Push notification | Order update | Payload → route; validate payload |
| Widget / shortcut | Quick action | Same contract as a link |
| Restored process | OS restoration | Re-authorize; discard unsafe |

## Review checklist

- [ ] Every route has an owner and a stable name.
- [ ] Params are minimal and serializable.
- [ ] The auth matrix is tested for each protected route.
- [ ] Unknown and malformed links land on a safe fallback.
- [ ] Logout clears the stack and cached screens.
- [ ] Restoration is defined per route.
- [ ] Deep links are tested in a signed build, not only in dev.
