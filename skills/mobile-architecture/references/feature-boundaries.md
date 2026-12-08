# Feature boundaries

How to keep a growing mobile app modular without inventing a framework.

## Layers, not tiers of ceremony

A practical mobile structure:

```
app/            composition root: providers, navigation container, theme, config
features/
  orders/       screens, feature-local state, feature UI, route contract
  checkout/
shared/         design primitives, utilities, types with no feature knowledge
platform/       thin adapters over native capabilities (storage, permissions, links)
```

Rules:

- A **feature** owns its screens, state and route contract. It may depend on `shared` and `platform`.
- A feature **must not import another feature's internals**. If it needs data, it depends on an explicit exported contract or a shared domain type.
- `shared` must not import a feature.
- `platform` exposes a narrow interface; it must not leak one platform's API shape to every caller.
- The composition root wires features together. It is the only place that knows all of them.

## Dependency direction

Allowed:

```
app -> features -> shared
app -> features -> platform
features -> platform (through its interface)
```

Forbidden:

- `features/orders -> features/checkout` (cross-feature import)
- `shared -> features/*`
- `platform -> features/*`
- circular imports of any kind

## Enforcing it

- A lint rule or import-boundary check if the project already has one; otherwise a review checklist.
- Keep the check in CI so a violation fails the build.
- Name the exception explicitly when one is needed, and give it an expiry.

## State ownership

| State | Owner | Example |
|---|---|---|
| Server data | Query/cache layer | Order list |
| Screen-local UI | Screen or feature store | Expanded section |
| Cross-screen session | Auth/session provider | Current user |
| Persisted user preference | Platform/shared storage | Theme choice |
| Navigation | Router | Current route |

Do not copy the same value into several owners. Derive display state; do not store it twice.

## Platform abstraction seams

Wrap native capability behind a small interface so features stay framework-neutral:

```
interface SecureStore { get(key): Promise<string | null>; set(key, value): Promise<void>; }
interface LinkHandler { parse(url): RouteIntent | null; }
interface NetworkStatus { isOnline: boolean; onChange(cb): () => void; }
```

- One adapter per platform (or per framework) behind the interface.
- Features depend on the interface, not on `Platform.OS` checks scattered through UI.
- Test the feature with a fake adapter; test the adapter on a device.
- Keep the seam narrow: a giant "PlatformService" becomes a second god object.

## Testability

- Route contracts can be tested by feeding URLs and asserting the resolved route.
- Features can be tested with a fake platform adapter and a fake data source.
- The dependency graph can be checked statically.
- Restoration can be tested by simulating a fresh process with persisted state.

## Migration slices

When the graph is fundamentally wrong, do not rewrite in one step:

1. Introduce the boundary and a typed contract alongside the old code.
2. Move one screen or one data path at a time.
3. Keep deep links working after each slice.
4. Delete the old path only when nothing imports it.
5. Keep a rollback point (branch or feature flag) until the last slice.

## Review checklist

- [ ] No feature imports another feature's internals.
- [ ] Shared code has no feature knowledge.
- [ ] Platform checks are concentrated in adapters.
- [ ] Each piece of state has one owner.
- [ ] A feature can be removed or stubbed without breaking unrelated routes.
- [ ] The boundary check runs in CI or is part of review.
