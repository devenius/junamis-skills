---
name: mobile-architecture
description: "Use when shaping a mobile app above the component level: route trees, tabs, stacks, modals and sheets, deep links and universal links, authentication gates, state restoration after process death, feature-module boundaries and dependency direction, and platform-specific back and dismiss behavior. Adapts to React Navigation/Expo Router, Flutter Navigator/GoRouter, SwiftUI/UIKit or Android Navigation rather than imposing one router."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: mobile
  category: mobile-desktop
  kind: capability
---

# Mobile architecture

## Purpose and activation

Own the shape of a mobile app above the component level: the route tree, navigation container, back-stack semantics, deep-link entry points, authentication gates, state restoration, and the seams between feature modules and the platform shell. It does not own visual styling, persistence or store release.

The vocabulary adapts to the framework: React Navigation or Expo Router for React Native, Navigator or GoRouter for Flutter, `NavigationStack`/`UINavigationController` or NavHost for native. Detect first; never impose a JavaScript router on a native app.

Activate when:

- a modal, sheet or nested navigator changes what the back button or swipe does;
- a push notification or deep link opens the wrong screen or the wrong back stack;
- an app needs feature modules without circular imports;
- process death restores the wrong tab, a stale screen or an unauthorized one;
- authentication transitions leave login or checkout screens in the stack;
- tablet, foldable or desktop-class windows need a different navigation structure.

## When not to use

- The header title is clipped at large font sizes, or a tab bar ignores the home indicator: use `mobile-ux`.
- The task is caching an order list for offline use: use `mobile-data`.
- The app was rejected for missing privacy strings: use `mobile-security` and `mobile-release`.
- The question is token issuance, PKCE or refresh semantics: use `authentication-mobile-auth`; this skill owns only the post-login redirect contract.
- A framework-specific router API detail in a known stack: load `react-native-navigation`, `expo-architecture` or the platform family alongside this skill.
- The task is a single screen's internal widget tree: that is UI, not navigation architecture.

## Project discovery

Establish these before proposing structural change; record what is unknown.

| Area | Evidence to collect |
|---|---|
| Framework and router | React Native + React Navigation/Expo Router, Flutter + Navigator/GoRouter, SwiftUI/UIKit, Compose. Read the dependency versions. |
| Route graph | Route definitions, nested navigators, layouts, modal/sheet groups, tab structure, initial route. |
| Link surface | URL scheme, associated domains / app links, universal-link config, push payload → route mapping, widget/shortcut entry points. |
| Auth model | Session provider, protected/public route groups, role gates, redirect logic, logout behavior. |
| Persistence of navigation | Whether navigation state is persisted, what the OS restores, what the app restores, and for how long. |
| Platform conventions | Android hardware/gesture and predictive back; iOS interactive pop, swipe-from-edge and modal dismissal. |
| Boundaries | Folder/module layout, import rules or lint, shared kernel, feature-local code, typed route contracts. |
| Adaptive targets | Supported widths, tablet/foldable split, orientation, desktop-class windowing. |
| Instrumentation | Screen tracking, route-level error boundaries, duplicate-screen reports, navigation timing. |
| Acceptance | The exact link, tab, back gesture or restored state that must work, on which device and OS. |

## Workflow

1. **Map the current graph.** Read the route definitions, navigators, linking config and auth provider. Draw the actual public entry points including push, deep link, widget and shortcut launches. Record framework and router versions.
2. **List invariants.** Protected routes, required params, back-stack expectations per platform, tab persistence, allowed duplicate screens, and what must survive process death.
3. **Choose the smallest structural change.** Prefer a route group or a typed route over rewriting the navigator. If the graph is fundamentally wrong, propose a migration slice that keeps links working.
4. **Define the route contract.** Params are serializable and minimal; URLs are stable and documented; unauthorized destinations resolve to login with a validated return path; unknown destinations resolve to not-found.
5. **Handle both starts.** Test cold start from a link while logged out, warm start while logged in, and warm start with a stale session. Check Android back and iOS gesture behavior after each.
6. **Verify boundaries.** Run a dependency check or import-boundary lint if present. Confirm a feature can be removed without breaking unrelated routes.
7. **Report.** Include the route-tree delta, link matrix, per-platform back evidence, restored-state behavior and anything not tested on a physical device.

### Route taxonomy

Choose structure from the product's information hierarchy, not a library default:

- **Stack** for linear, push/pop flows (checkout, onboarding, detail).
- **Tabs** for top-level, persistent destinations; each tab usually owns its own stack.
- **Modal / sheet** for transient tasks that should not join the main stack; decide whether it is full-screen, page-sheet or form-sheet per platform.
- **Drawer** only when destinations are numerous and unequal; it hides navigation and scales poorly to tablets.
- **Nested navigator** when a subtree has independent back semantics; keep nesting shallow enough to reason about.

### Invariants and contracts

- Every route has one owner, a stable identifier, typed params and a defined unauthorized behavior.
- Params pass identifiers, never whole objects, functions, tokens or secrets; navigation state may be persisted, logged or restored.
- Login, logout and role change replace or reset the stack; do not leave authenticated screens behind a logout.
- Return paths are allowlisted and re-validated, never trusted verbatim.
- Persisted navigation state is versioned across app updates and re-authorized before a sensitive screen renders.

## Correctness, security and operations

**Correctness.** Deduplicate destinations by route identity and consume each link event once. Model cold start, warm start and repeated identical intents explicitly. Ensure the tab that is reselected pops to its root or scrolls to top according to platform convention.

**Security.** Treat every inbound link as untrusted: validate scheme, host and path, never auto-execute a destructive action, and require authentication and confirmation for sensitive operations. Do not put tokens or personal data in URLs. A hidden tab is not authorization; the server must enforce access.

**Performance.** Navigation itself can jank: keep transitions native-driven, avoid heavy work in screen focus handlers, and lazy-load rarely visited stacks where the framework supports it. Measure with the framework's own profiler rather than guessing.

**Operations.** Add a route-level error boundary so one broken screen does not blank the app. Instrument screen views without logging personal data. Deep-link configuration is release-sensitive: an associated-domain or intent-filter mistake may only appear in a signed build.

Version-dependent advice: Android predictive back and iOS navigation APIs change across OS and framework majors; verify the installed versions and current docs. The platform anchors are in `references/sources.md`.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Duplicate destinations | The same screen is pushed on every notification or link event | Deduplicate by route identity; consume the event once |
| Back-stack leak | Login or checkout reachable after logout | Replace/reset the stack at auth transitions |
| Deep-link loop | Login returns to a protected link that redirects to login again | Preserve and validate a return path with an allowlist |
| Path collision | Two routes match one URL, or a wildcard swallows a specific path | Order routes deliberately and test the full link matrix |
| Unauthorized restoration | A persisted route renders after the session expires | Re-check authorization before rendering sensitive screens |
| Platform mismatch | iOS-style modal or back behavior forced on Android, or predictive back broken | Follow platform convention unless the product explicitly overrides it |
| Over-abstraction | A custom router or global navigation service hides lifecycle and resists testing | Use the framework's primitives; extract only what is shared |
| State in params | Large objects, functions or secrets passed through navigation state | Pass IDs and read from the owning cache |
| Untrusted link executes | `app://admin?action=delete` performs an action | Validate input, gate on auth and confirmation, and test the denied path |

Recovery reporting: when a link or back behavior cannot be reproduced, state the device, OS, build and link exactly, and mark the result unverified rather than guessing.

## Verification and completion criteria

Complete when:

- every documented link resolves to the intended route or a safe fallback in cold and warm start;
- back behavior matches platform convention on both iOS and Android, on a device or a recorded simulator run;
- the auth matrix is tested: logged out, logged in, expired session, wrong role;
- no secret or large object travels through navigation params;
- a feature boundary can be removed or stubbed without unrelated routes breaking;
- restored state after process death is either correct or deliberately discarded;
- untested devices and remaining link cases are listed.

Evidence: the route/link matrix table, screen recordings or logs per platform, the dependency-boundary command output, and the exact device/OS/build. Never claim a device behavior that was not observed.

## Related first-party skills

Load only what the task needs.

- `mobile` — parent family and cross-platform constraints when the stack or product surface is still unclear.
- `mobile-ux` — when the issue is insets, focus, touch targets or adaptive layout rather than route topology.
- `mobile-data` — when restored or deep-linked screens depend on cache and offline state.
- `mobile-security` / `authentication-mobile-auth` / `authentication` — for session, redirect and trust-boundary semantics this skill consumes.
- `react-native-navigation`, `expo-architecture`, `flutter`, `ios`, `android` — framework router specifics once detected.
- `typescript` — typed route params and exhaustiveness checks.
- `testing` / `mobile-testing` — deep-link and device test execution.
- `ui-ux-design` (planned) — visual hierarchy when a structure decision is really a design decision.

## External recommendations

- `expo-official` (selectors `expo-router`, `expo-overview`) — optional when the project uses Expo Router or Expo linking. Verify the selector, license and SDK applicability; disabled by default.
- `vercel-native` (selector `react-native-skills`) — optional for React Native navigation patterns; not required for correctness and not a substitute for device testing.

Neither is bundled, and neither overrides project conventions or the official router documentation. They are advisory only.

## Sources

- Android Developers, *Android versions* (developer.android.com/about/versions): current platform release is Android 17 (API 37); the navigation library's own docs are authoritative for back-stack APIs. Accessed 2026-12-08.
- Apple Developer, *iOS* (developer.apple.com/ios/): current release described as iOS 27; the Human Interface Guidelines linked from it are authoritative for navigation and modal conventions. Accessed 2026-12-08.
- Flutter, *Release notes* (docs.flutter.dev/release/release-notes): site reflects Flutter 3.50 stable; Navigator/Router behavior follows the installed Flutter SDK. Accessed 2026-12-08.
- React Native, *Docs Versions* (reactnative.dev/versions): 0.88 is the latest documented version; React Navigation and Expo Router docs govern the detected library. Accessed 2026-12-08.

Exact URLs, versions and caveats are recorded in `references/sources.md`.

## Reference map

| File | Load when |
|---|---|
| [Route contracts](references/route-contracts.md) | Designing the route taxonomy, typed params, auth-gate matrix and link URL conventions |
| [Platform back and restoration](references/platform-back-and-restoration.md) | Implementing or debugging Android back/predictive back, iOS gestures, modal dismissal or process-death restoration |
| [Feature boundaries](references/feature-boundaries.md) | Splitting a growing app into modules, enforcing dependency direction or removing cross-feature imports |
| [Failure modes](references/failure-modes.md) | Diagnosing duplicate screens, redirect loops, link collisions or unauthorized restoration |
| [Sources](references/sources.md) | Checking the exact page, version and retrieval date behind a platform claim |
