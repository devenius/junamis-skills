---
name: react-native-navigation
description: "Use for React Native navigation work: choosing React Navigation, native-stack or Expo Router, designing the navigator tree, typing route params, configuring deep and universal links, persisting and migrating navigation state, gating routes by auth or role, handling Android back and iOS swipe dismissal, and keeping nested navigators fast. Defers Expo Router file conventions to expo-architecture and visual chrome to react-native-ui."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: react-native
  category: mobile-desktop
  kind: capability
---

# React Native navigation

## Purpose and activation

Own how users move between screens in a React Native app: the navigator tree, the route contract, link mapping, back and dismissal behavior, auth transitions and state restoration. React Navigation and Expo Router are both in scope as consumers of these concerns; Expo Router's file-based conventions and config live in `expo-architecture`.

The outcome is a route contract where every documented entry point - tab, push, link, shortcut, OAuth callback, process restore - resolves to the correct screen with validated params, a predictable back destination, and no unauthorized or stale state.

Activate for:

- adding a native stack, modal checkout, tab shell or drawer;
- a push notification that opens the wrong place or leaves a wrong back stack;
- typing route params with TypeScript, including optional IDs;
- Android back exiting the app from a nested screen;
- a universal link that opens the app but not the product screen;
- auth gating, logout state reset, or role changes;
- navigation state persistence across reload or process death.

Deactivate for header styling, safe-area spacing or gesture visuals: that is `react-native-ui` / `mobile-ux`.

## When not to use

- Header font, tab-bar spacing, safe area or animation styling: `react-native-ui` with `mobile-ux`.
- Associated-domains entitlement, intent filters or EAS build configuration: `expo-native` / `mobile-release`; this skill defines the route mapping and validation.
- Expo Router file conventions, route groups and typed routes: `expo-architecture`; this skill handles deep-link/back behavior.
- Screen data fetching, caching or offline policy: `mobile-data` / `frontend-data-fetching`.
- Native link handling beyond the route entry point: `react-native-native-modules`.
- OAuth provider configuration: `authentication-oauth-oidc`; this skill consumes the redirect.

## Project discovery

| Area | Evidence |
|---|---|
| Library | `@react-navigation/native`, `@react-navigation/native-stack`, `@react-navigation/bottom-tabs`, `expo-router` versions from the lockfile |
| Native deps | `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` versions |
| Tree | Root navigator, nested navigators, modal groups, which level owns the header |
| Routes | Screen names, param lists, required vs optional params, default routes |
| Entry points | Tabs, pushes, deep links, universal links, notifications, shortcuts, OAuth callbacks |
| Linking | `linking` config or Expo Router `app/` tree, scheme, associated domains, intent filters, initial URL handling |
| Auth | Session state, gate mechanism (conditional tree vs redirect), preserved destination, logout reset |
| Persistence | Whether navigation state is persisted, storage, migration/versioning |
| Platforms | iOS/Android versions, tested simulators/devices, predictive-back setting |
| Checks | Type-check, unit tests, E2E commands and the exact device matrix |

If the navigator tree or linking configuration cannot be read, stop and report it.

## Workflow

1. **Read the current tree.** Identify the library and version, root navigator, nesting, linking config and auth gate. List every entry point.
2. **Write the route contract.** For each screen: required/optional params, allowed entry points, auth requirement, back destination and restore behavior.
3. **Choose composition.** Prefer the smallest change: a modal presentation or a nested stack over duplicating screens. Keep exactly one owner for the header.
4. **Type and validate params.** Use a typed param list per navigator, ID-based serializable params, and runtime validation at every link boundary.
5. **Implement typed linking.** Map URL patterns explicitly, validate params, deduplicate repeated link events, and define a not-found fallback.
6. **Handle auth transitions.** Choose conditional trees or redirects; reset the stack on login/logout; preserve only a validated return path.
7. **Verify platform behavior.** Android back from each nested level, predictive back if enabled, iOS swipe-back and modal dismissal, tab reselection, cold and warm link starts.
8. **Test and report.** Include a link matrix, a back-behavior matrix, tested OS versions and paths that remain unverified (for example a store-installed universal link).

## Correctness, security and operations

**Composition (version-dependent).** React Navigation 7.x supports a static API (`createNativeStackNavigator`, `createStaticNavigation`) and the classic dynamic API (`NavigationContainer` plus `Stack.Navigator`). Native stack uses `react-native-screens` and the platform's native navigation primitives, so transitions and gestures come from the OS; it is generally the right default for app shells. Use the JS stack only when you need transition customization the native stack cannot express. Expo Router is built on `react-native-screens` and file-based routes; use it when the project already standardizes on it.

**Route params.** Params must be serializable. Pass IDs, not objects with functions, dates or class instances. Treat every inbound param as untrusted: validate type, range and existence before rendering or acting.

**Deep links.** Configure `prefixes` and a `config` that mirrors the navigator tree, and handle both cold start (`getInitialURL`) and warm start (`subscribe`). Test nested paths and query params. Deduplicate when a notification handler and a linking handler both fire.

**Universal links.** iOS needs associated domains and an `apple-app-site-association` file; Android needs `autoVerify` intent filters and `assetlinks.json`. Verification failure falls back to the browser or a different route - test that fallback. Entitlements and build config are release work.

**Back behavior.** Android hardware back and predictive back, iOS interactive pop and modal dismissal, nested `beforeRemove`, unsaved-changes guards, and tab reselection all need explicit decisions. Guards are UX, not security: the server must still authorize the action.

**Auth gating.** Prefer a conditional navigator tree (auth screens versus app screens) over imperative redirects; it avoids history pollution and redirect loops. On logout, reset state and clear persisted navigation. Revalidate restored state, because an entity may no longer exist or the role may have changed.

**State persistence.** Persist deliberately, version the shape, and migrate when routes change between app versions. Never restore directly into a protected or deleted screen.

**Performance of nested navigators.** Every nested navigator adds reconciliation and potential double headers or animation cost. Keep the tree shallow, avoid remounting large subtrees on auth change, use `freezeOnBlur` where appropriate, and lazy-load heavy routes. Navigators are not a state-management tool.

**Analytics.** Map route names explicitly and redact params before logging; full URLs can contain emails, tokens or order details.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Unhandled URL | The app opens on home because no route matched. Add an explicit not-found route and test every documented path. |
| Duplicate screens | A notification handler navigates on every render or replay. Consume once and deduplicate by route identity. |
| Back-stack leak | Login/OTP screens remain after auth, or protected screens remain after logout. Replace/reset the relevant stack. |
| Nested back mismatch | A child handles back and exits the app. Configure back at the correct navigator level. |
| Param drift | Params renamed or made optional without updating links and screens. Type and validate at the boundary. |
| Auth redirect loop | Protected link to login to protected link. Preserve a validated return path, not an arbitrary URL. |
| Stale restoration | Persisted state restores a deleted entity or forbidden screen. Revalidate and fall back. |
| Header duplication | Multiple nested navigators render headers. Set `headerShown` deliberately and keep one owner. |
| Gesture conflict | Custom swipe fights native back or a horizontal list. Use platform gestures and test at the edge. |
| Analytics leakage | Full URLs or params are logged. Redact before logging. |
| Unsafe link action | A link alone triggers a payment, refund or delete. Require authentication and explicit confirmation. |

Production signing, store submission and associated-domain changes remain owner actions.

## Verification and completion criteria

Typical evidence, adjusted to the project:

```bash
npx tsc --noEmit
npx jest
npx uri-scheme open "myapp://product/42" --ios
npx uri-scheme open "myapp://product/42" --android
xcrun simctl openurl booted "https://app.example.com/product/42"
adb shell am start -W -a android.intent.action.VIEW -d "https://app.example.com/product/42" com.example.app
```

Then manually walk the back matrix on a device/simulator for both platforms, cold and warm starts, and both authenticated and unauthenticated states.

Complete when:

- the navigator tree and route contract are documented;
- every documented link resolves, with a not-found fallback;
- params are typed and validated;
- back/dismiss behavior is verified per platform;
- auth transitions do not leak or loop;
- state persistence is versioned and revalidated;
- tested OS versions and unverified paths are recorded.

## Related first-party skills

- `react-native` - parent framework and version/build-mode context.
- `mobile-architecture` - framework-independent route boundaries and feature seams.
- `react-native-ui` - header, layout and gesture presentation.
- `expo-architecture` - Expo Router conventions and typed routes when the project uses Expo Router.
- `expo-native` - schemes, associated domains and native link configuration.
- `typescript` - route param typing and exhaustive handling.
- `testing`, `react-native-testing` - link parsing tests and E2E flows.
- `mobile-security` - untrusted deep links and sensitive-action gating.
- `authentication-mobile-auth` - OAuth redirect and session transitions.
- `mobile-ux` - navigation ergonomics and platform conventions.

## External recommendations

None. No verified external recommendation applies to this skill's own entry in `catalog/external-skills.yaml`. The parent family lists optional `vercel-native` and `expo-official` recommendations; `expo-official` includes Expo Router guidance but is advisory and not a linking authority. Official React Navigation and Expo Router documentation is the first-party fallback.

## Sources

- React Navigation, *Deep linking* (7.x docs): `linking` prop, prefixes, cold/warm start, `getInitialURL`/`subscribe`, universal links and app links, `uri-scheme`, `xcrun simctl`, `adb`. Accessed 2026-12-08.
- React Navigation, *Native Stack Navigator* (7.x docs): native primitives on iOS/Android, `presentation`, `gestureEnabled`, `fullScreenGestureEnabled`, form sheets, static and dynamic APIs. Accessed 2026-12-08.
- React Navigation releases: 7.x line, `@react-navigation/native-stack` 7.x and `@react-navigation/core` 7.x (patches through 2026-12-06). Accessed 2026-12-08.
- Expo, *Introduction to Expo Router* (modified 2026-11-17): file-based routing, built on `react-native-screens`, typed routes and deep-linkability. Accessed 2026-12-08.
- Expo, *Expo SDK reference* (v58.0.0): SDK 58 pairs React Native 0.88 and React 19.3.0. Accessed 2026-12-08.
- React Native releases: 0.88 line current at check. Accessed 2026-12-08.
- The project's lockfile and navigator source are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Link matrix](references/link-matrix.md) | Designing URL-to-route mapping, params, cold/warm starts and deduplication |
| [Back behavior](references/back-behavior.md) | Working through Android back/predictive back, iOS gestures, modals and nested navigators |
| [Auth gating](references/auth-gating.md) | Choosing conditional trees versus redirects and handling logout/role changes |
| [Failure modes](references/failure-modes.md) | Diagnosing duplicate screens, loops, stale restoration and param drift |
| [Sources](references/sources.md) | Checking the exact library version, page and retrieval date behind a claim |
