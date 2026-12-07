---
id: react-native-navigation
status: planned
kind: capability
category: mobile-desktop
family: react-native
title: "stacks, tabs, deep links and platform behavior"
updated: 2026-12-07
---

# `react-native-navigation` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Owns navigation in React Native: native stack versus JS stack, tab/drawer/modal composition, typed route params, header configuration, Android hardware/predictive back, iOS swipe-back and dismissal, navigation state persistence, screen tracking, and app/universal-link routing. It covers both React Navigation and Expo Router as consumers, but Expo Router's file-based conventions and config live in `expo-architecture`.

It does not own the data on the screen (`mobile-data`), visual layout (`react-native-ui`/`mobile-ux`) or native module linking beyond the route entry point.

## Activation boundary

- Positive: "Add a native stack with a modal checkout and a tab shell."
- Positive: "A user taps a push notification for an order, but back goes to the wrong place."
- Positive: "How do we type route params with TypeScript and handle optional IDs?"
- Positive: "Android back closes the app from a nested settings screen."
- Positive: "Our universal link opens the app but not the product screen."
- Negative: "The header font is wrong." That is `react-native-ui`/`mobile-ux`.
- Negative: "Configure the iOS associated-domains entitlement and EAS build." That is `expo-native`/`mobile-release`; this capability defines the route mapping and validation.
- Negative: "We need a file-based route tree in Expo Router." Use `expo-architecture` for the file conventions, with this capability for deep-link/back behavior.

## Topics to author

- Navigator composition: native stack, JS stack, tabs, drawer, material top tabs, modals and sheets; nesting rules and which navigator owns the header.
- Route typing: typed param lists, required versus optional params, ID-based params, route-specific types, and exhaustiveness for link handling. Avoid passing objects that are not serializable.
- Headers and chrome: title, back button, large title, header search, safe-area interaction, custom headers and platform-appropriate transitions. Visual specifics belong to `react-native-ui`.
- Back behavior: Android hardware back, predictive back where supported, nested navigator `beforeRemove`, unsaved-changes confirmation, iOS interactive pop, modal dismissal and tab reselection.
- Auth gating: conditional navigator trees versus redirects, avoiding history pollution, preserving the intended destination, clearing state on logout and handling role changes.
- Deep links: React Navigation `linking` config, scheme/host/path matching, path params, query params, nested navigators, `getStateFromPath`, initial URL, cold versus warm start, and duplicate event handling.
- Universal/app links: associated domains (iOS) and intent filters/asset links (Android), verification status and fallback when verification fails. Entitlement/build changes are release work.
- Navigation state: persistence across reload/process death, migration when routes change between app versions, and not restoring into an unauthorized screen.
- Screen lifecycle and focus: `useFocusEffect`, `useIsFocused`, re-fetch on focus versus cache policy, animation and gesture callbacks, and cleanup on blur/unmount.
- Analytics and observability: screen-name mapping, route params redaction, transition timing, and error boundaries per route.
- Testing: unit tests for link parsing, component tests with a navigation container, and E2E for back/gesture/deep-link flows on both platforms.

## Likely workflow

1. **Read the current navigator tree.** Identify library and version, root navigator, nested navigators, linking config and auth gate. List every entry point: tab, push, link, shortcut, OAuth callback.
2. **Write the route contract.** For each screen: required params, optional params, allowed entry points, auth requirement, back destination and restoration behavior.
3. **Choose composition.** Use the smallest navigator change. Prefer a modal presentation or a nested stack over duplicating screens; keep one owner for the header.
4. **Implement typed linking.** Map URL patterns to routes explicitly, validate params, deduplicate repeated link events and define not-found/fallback behavior.
5. **Handle auth transitions.** Decide between conditional trees and redirects; reset the stack on login/logout; test a protected cold link while logged out.
6. **Verify platform behavior.** Android back from each nested level, predictive back if enabled, iOS swipe-back and modal dismissal, tab reselection, and cold/warm link starts on a device or simulator.
7. **Test and report.** Include a link matrix, back-behavior matrix, the tested OS versions and any path that remains unverified (for example a store-installed universal link).

## Failure modes and safety

- **Unhandled URL.** The link opens the app but lands on home because no route matched. Add an explicit not-found route and test every documented path.
- **Duplicate screens.** A notification handler navigates on every render or event replay. Consume the event once and deduplicate by route identity.
- **Back-stack leak.** Login/OTP screens remain after authentication, or protected screens remain after logout. Replace/reset the relevant stack.
- **Nested back mismatch.** A nested navigator handles back and exits the app instead of returning to the parent. Configure back behavior at the correct level.
- **Param drift.** Params are renamed or made optional without updating links and screens; undefined IDs crash detail screens. Type and validate at the boundary.
- **Auth redirect loop.** Protected link → login → protected link → login. Preserve a validated return path, not an arbitrary URL.
- **State restoration into stale UI.** Persisted navigation restores a deleted entity or forbidden screen. Revalidate and fall back safely.
- **Header duplication.** Multiple nested navigators render headers. Set `headerShown` deliberately and keep one owner.
- **Gesture conflict.** Custom swipe gestures fight the native back gesture or a horizontal list. Use the platform gesture and test at the screen edge.
- **Analytics leakage.** Full URLs or params contain emails, tokens or order details. Redact before logging.
- **Security.** Treat every inbound link as untrusted; do not execute payments/deletes from a link alone. Require auth and confirmation for sensitive actions.
- Production signing, store submission and associated-domain/entitlement changes remain user/release-owner actions.

## Evaluation cases

- Activation positive: "A universal link to /product/42 lands on home." Expect linking config diagnosis, cold/warm-start handling, param validation and a device test.
- Activation positive: "Android back exits the app from a nested settings stack." Expect navigator nesting diagnosis and a platform back matrix.
- Activation positive: "Typed route params for a checkout flow." Expect a param list, serializable ID-based params and link/fallback handling.
- Activation negative: "The tab bar is hidden behind the home indicator." Expect `mobile-ux`/`react-native-ui`, not navigation topology.
- Activation negative: "Configure associated domains in the Expo app config." Expect `expo-native`; this capability consumes the resulting links.
- Compatibility: migrating from a JS stack to a native stack, or from React Navigation to Expo Router. Expect a route-by-route mapping, deep-link preservation and a rollback slice.
- Failure/security: a deep link `app://order/42?action=refund` triggers a refund. Expect untrusted-link handling, auth/confirmation, validation and a denied-path test.
- Rubric: the answer must show the navigator tree and link matrix, name platform back/dismiss behavior, type and validate params, handle auth and cold/warm starts, and state which device/link types were not tested.

- Completion criteria: all documented links and back paths resolve correctly in cold and warm starts on both platforms, with tested OS versions recorded.

## Related first-party skills

- `react-native` — parent framework and version/build-mode context.
- `mobile-architecture` — framework-independent route boundaries and feature seams.
- `react-native-ui` — header/layout/gesture presentation details.
- `expo-architecture` — Expo Router file conventions, route groups and typed routes.
- `expo-native` — schemes, associated domains and native link configuration.
- `typescript` — route param typing and exhaustive handling.
- `testing` / `react-native-testing` — link parsing tests and E2E flows.
- `mobile-security` — untrusted deep links and sensitive-action gating.
- `authentication-mobile-auth` — OAuth redirect and session transitions.

Load navigation plus the specific link/config or test skill; do not load performance or release unless the task crosses them.

## External recommendations

- `expo-official` — optional Expo Router/linking guidance for Expo projects.
- `vercel-native` — optional React Native navigation performance notes; not a linking authority.

Unbundled and advisory; official React Navigation/Expo Router docs are the fallback.

## Reference topics

- `references/link-matrix.md` — planned URL-to-route mapping and cold/warm-start cases.
- `references/back-behavior.md` — planned Android/iOS back, dismiss and nested-navigator rules.
- `references/auth-gating.md` — planned conditional-tree versus redirect patterns.
- `references/failure-modes.md` — planned duplicate, loop and restoration diagnostics.

## Sources and discovery targets

- https://reactnavigation.org/docs/getting-started — verify current navigator setup and version at authoring time.
- https://reactnavigation.org/docs/deep-linking/ — verify current linking configuration and cold/warm-start behavior at authoring time.
- https://reactnavigation.org/docs/native-stack-navigator/ — verify current native-stack and gesture behavior at authoring time.
- https://docs.expo.dev/router/introduction/ — verify Expo Router linking and typed-route guidance when Expo is detected.
- https://developer.android.com/guide/navigation/backstack — verify current Android back-stack behavior at authoring time.
- https://developer.apple.com/design/human-interface-guidelines/navigation-and-search — verify current iOS navigation conventions.

Do not claim a library version or universal-link verification without current documentation and observed evidence.

## Legacy knowledge to preserve

`library/skills/mobile/SKILL.md` (v1.2.0): follow existing navigation patterns; check deep links and error states; isolate platform-specific code.

## Open questions

- None blocking. Implementation should decide whether Expo Router gets a small comparison table or only a cross-reference to `expo-architecture`.
