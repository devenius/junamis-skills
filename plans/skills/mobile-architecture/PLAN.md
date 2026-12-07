---
id: mobile-architecture
status: planned
kind: capability
category: mobile-desktop
family: mobile
title: "navigation, feature boundaries and platform conventions"
updated: 2026-12-07
---

# `mobile-architecture` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns the shape of a mobile app above the component level: the route tree, the navigation container, back-stack semantics, deep-link entry points, authentication gates, state restoration, and the seams between feature modules and the platform shell. It does not own visual styling (`mobile-ux`), persistence (`mobile-data`) or store release (`mobile-release`).

The capability must work for any mobile framework but adapt its vocabulary: React Navigation/Expo Router for React Native, Navigator/GoRouter for Flutter, UINavigationController/NavHost for native. Detect first; do not impose a JavaScript router on a native app.

## Activation boundary

- Positive: "Add a modal checkout flow that keeps the tab bar visible on iOS but not Android."
- Positive: "A push notification opens the order screen, but the back button returns to the splash screen."
- Positive: "Split our growing app into feature modules without circular imports."
- Positive: "The app restores the wrong tab after Android kills it in the background."
- Negative: "The header title is clipped at large font sizes." That is `mobile-ux` or the framework UI skill.
- Negative: "Cache the order list for offline use." That is `mobile-data`.
- Negative: "Our app was rejected for missing privacy strings." That is `mobile-security` and `mobile-release`.

## Topics to author

- Route taxonomy: stacks, tabs, drawers, modals, sheets and nested navigators; choosing the structure from the product's information hierarchy rather than from a library default.
- Platform conventions: Android hardware/gesture back, predictive back where supported, iOS interactive pop and swipe-from-edge, modal dismissal, tab reselection behavior and platform-specific header/back affordances.
- Deep links and universal/app links: URL-to-route mapping, path collisions, cold-start versus warm-start handling, deferred links, auth-gated destinations, fallback routes and verification of associated domains/app links.
- Auth boundaries: public, authenticated and role-gated route groups; redirect loops; preserving the intended destination after login; logout that clears the stack and cached screens.
- State restoration: what the OS restores, what the app must persist, and how to avoid restoring into an unauthorized or stale screen.
- Feature boundaries: module ownership, dependency direction, shared kernel versus feature-local code, typed route contracts, and preventing cross-feature imports that create cycles.
- Navigation state as data: serializable params, ID-based params rather than whole objects, versioning persisted navigation state across app updates.
- Adaptive navigation: tablets, foldables, split view, desktop-class windows and whether the structure should change (tabs to sidebar, master-detail).
- Instrumentation: screen tracking, route-level error boundaries, navigation performance and duplicate-screen detection.

## Likely workflow

1. **Map the current graph.** Read the route definitions, navigators, linking configuration and auth provider. Draw the actual public entry points, including push, deep link, widget and shortcut launches. Record framework and navigation-library versions.
2. **List invariants.** Protected routes, required params, back-stack expectations per platform, tab persistence, allowed duplicate screens, and what must survive process death.
3. **Choose the smallest structural change.** Prefer adding a route group or a typed route over rewriting the navigator. If the graph is fundamentally wrong, propose a migration slice that keeps deep links working.
4. **Define the route contract.** Params are serializable and minimal; URLs are stable and documented; unauthorized destinations resolve to login with a return path; unknown destinations resolve to a not-found screen.
5. **Handle both starts.** Test cold start from a link when logged out, warm start while logged in, and warm start with a stale session. Check Android back and iOS gesture behavior after each.
6. **Verify boundaries.** Run a dependency check or import-boundary lint if present. Confirm a feature can be removed without breaking unrelated routes.
7. **Report.** Include the route tree delta, link matrix, back-behavior evidence per platform, restored-state behavior and anything not tested on a physical device.

## Failure modes and safety

- **Duplicate destinations.** Navigating on every notification or link event pushes the same screen repeatedly. Deduplicate by route identity and consume the event once.
- **Back-stack leaks.** Login screens left in the stack after authentication, or checkout reachable after logout. Replace/reset the stack at auth transitions.
- **Deep-link loops.** Login redirect returns to a protected link that redirects to login again. Preserve and validate a return path, with an allowlist.
- **Path collisions.** Two routes match the same URL, or a wildcard swallows a specific path. Order and test the full link matrix.
- **Unauthorized restoration.** A persisted route is restored after the session expires. Re-check authorization before rendering sensitive screens.
- **Platform mismatch.** Forcing iOS-style modals or back behavior on Android, or breaking predictive back. Follow platform convention unless the product explicitly overrides it.
- **Over-abstraction.** A custom router or global navigation service that hides lifecycle and makes testing harder. Use the framework's primitives first.
- **State in params.** Passing large objects, functions or secrets through navigation state; state can be persisted, logged or restored. Pass identifiers and fetch from the owning cache.
- **Security.** Treat every inbound link as untrusted: validate scheme/host/path, never auto-execute an action, and require authentication/confirmation for sensitive operations. Do not put tokens or personal data in URLs.
- Production signing, store submission and production rollout remain user actions; this capability may prepare route/link configuration but must not ship.

## Evaluation cases

- Activation positive: "A universal link to /orders/42 opens the app but shows the home tab." Expect link parsing, cold/warm-start handling, auth gate reasoning and a route-level test.
- Activation positive: "Our tab navigator keeps growing and features import each other directly." Expect a boundary proposal with typed route contracts and a dependency-direction check.
- Activation negative: "Make the bottom tab bar respect the home indicator." Expect `mobile-ux`, not an architecture rewrite.
- Activation negative: "Add OAuth PKCE to the login screen." Expect `authentication-mobile-auth` plus `mobile-security`; architecture only covers the post-login redirect contract.
- Compatibility: an app migrating from a centralized navigation service to a file-based or native router. Expect an incremental route-by-route mapping, deep-link preservation and a rollback point.
- Failure/security: a deep link that accepts `app://admin?action=delete` and executes it. Expect the link treated as untrusted, an auth/confirmation gate, input validation and a test for the denied path.
- Rubric: the response must show the route graph, name platform-specific back/dismiss behavior, define the link and auth matrix, state what survives process death, avoid secrets in params, and include a concrete device test.

- Completion criteria: every documented link resolves to the intended route or a safe fallback in cold and warm start, and back behavior matches platform convention on both platforms.

## Related first-party skills

- `mobile` — parent family and cross-platform constraints; load it when the stack or product surface is still unclear.
- `react-native-navigation` — React Native stack/tab/deep-link implementation details when React Native is detected.
- `expo-architecture` and `expo-native` — Expo Router file routes, typed routes, schemes and universal-link configuration.
- `authentication` / `authentication-mobile-auth` — session and redirect semantics; this capability owns the navigation consequence, not token issuance.
- `typescript` — typed route params and exhaustiveness checks.
- `testing` and `mobile-testing` — test strategy and device/deep-link execution.
- `ui-ux-design` and `mobile-ux` — visual hierarchy and adaptive layout; not route topology.

Do not load every related skill. A route-boundary refactor does not need release or performance guidance.

## External recommendations

- `expo-official` — optional when the project uses Expo Router or Expo linking; verify the selector and current SDK applicability.
- `vercel-native` — optional for React Native navigation performance patterns; not required for correctness.

Neither is bundled. Prefer the navigation library's official documentation as the first-party fallback.

## Reference topics

- `references/route-contracts.md` — planned route taxonomy, param and link conventions, and auth-gate matrix.
- `references/platform-back-behavior.md` — planned iOS/Android back, dismiss and restoration differences.
- `references/failure-modes.md` — planned duplicate-screen, loop and restoration diagnostics.
- `references/sources.md` — planned official router/deep-link sources with verification dates.

## Sources and discovery targets

- https://reactnavigation.org/docs/getting-started — verify the current version, nesting and deep-linking guidance at authoring time.
- https://docs.expo.dev/router/introduction/ — verify Expo Router file-based routing, typed routes and linking guidance at authoring time.
- https://developer.android.com/guide/navigation — verify Android back-stack and predictive-back behavior at authoring time.
- https://developer.apple.com/design/human-interface-guidelines/navigation-and-search — verify iOS navigation conventions at authoring time.
- https://docs.flutter.dev/ui/navigation — only when Flutter is detected.

Do not claim a version or behavior was verified until the page was opened and dated.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): follow existing navigation patterns; check deep links and error states; isolate platform-specific code; do not add a native dependency without approval.

## Open questions

- None blocking. Implementation should decide whether the link matrix is a table in the reference or a small test fixture.
