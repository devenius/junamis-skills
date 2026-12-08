# Expo Router, app config and native integration

## When to load this reference

Load when designing or reviewing file-based routes, choosing between static and dynamic app config, expressing a native change as a config plugin, or deciding where a third-party native library belongs.

## Expo Router route model

Expo Router derives routes from the `app/` or `src/app/` directory. A file becomes a route; `_layout` files define navigators; groups, dynamic segments, catch-all routes and `+not-found` shape the tree.

| Convention | Meaning | Review point |
|---|---|---|
| `app/_layout.tsx` | Root layout and providers | Session, theme and splash readiness live here |
| `app/(group)/` | Group without a URL segment | Auth groups and shared shells |
| `app/[id].tsx` | Dynamic segment | Validate and decode the parameter |
| `app/[...slug].tsx` | Catch-all | Can swallow more specific routes if ordered poorly |
| `app/+not-found.tsx` | Not-found route | Must lead somewhere useful, not a dead end |
| `Stack.Protected` | Client-side route guard | A guard is navigation, not server authorization |
| `app.config.*` `scheme` | Deep-link scheme | Must match associated domains and intent filters |

Typed routes improve refactoring and catch broken links at type-check time. A protected route prevents client navigation to a screen; it does not protect data. The server must still authorize every request.

### Routing review checklist

- Every route has an owner and a reachable entry point.
- Deep links map to the intended screen after a cold start.
- Auth loading holds the splash screen instead of flashing a sign-in screen.
- Modal and group transitions preserve back behavior.
- Not-found, error and unauthorized paths exist.
- Web rendering strategy is explicit when the app also targets web.

## App config

The app config is `app.json`, `app.config.json` or a dynamic `app.config.js`/`app.config.ts`. It configures prebuild, Expo Go loading and the update manifest.

- Static config can be updated by CLI tools; dynamic config must be edited by a person.
- A dynamic config may return an object or a function receiving `{ config }`; it cannot return a promise.
- `extra` and `Constants.expoConfig` are readable at runtime. They are not a secret store.
- `npx expo config --type public` shows what is embedded in builds and updates.
- `npx expo config --type introspect` shows in-memory native modifications such as Info.plist and AndroidManifest changes.

Use separate config variants for development, staging and production only when the variant changes identity, host or native configuration. Keep the mapping visible; a production build pointed at a staging host is a release defect.

## Config plugins

A config plugin is a function (or set of functions) referenced in `plugins`, evaluated during app config resolution and prebuild. Mods change native files during the sync phase of prebuild.

| Rule | Why |
|---|---|
| Keep plugins synchronous and serializable | They run during config evaluation, not at runtime |
| Make changes idempotent | Prebuild may run repeatedly; duplicates corrupt manifests and entitlements |
| Order plugins deliberately | Two plugins may touch the same native key |
| Test a clean prebuild | A change that only works on the second run is not reproducible |
| Do not hand-edit generated folders | Prebuild overwrites them |

`npx expo config --type introspect` is the cheapest way to inspect resolved native changes before building.

## Native-module integration point

This reference covers the integration point, not module implementation. When a task adds native code:

- Confirm the library is compatible with the installed React Native and SDK.
- Check whether it ships a config plugin or requires manual native edits.
- Decide whether it can run in Expo Go; if not, a development build is mandatory.
- Identify permissions, entitlements, privacy declarations and store-facing behavior.
- Plan a new binary and a runtime-version decision when the native surface changes.

Implementation details, permissions, notifications and linking belong to `expo-native`; release mechanics belong to `expo-deployment`.

## Sources

- Expo, *Introduction to Expo Router* (modified 2026-11-17): file-based routing, deep links, typed routes. Accessed 2026-12-08.
- Expo, *Authentication in Expo Router* (modified 2026-09-14): protected routes, splash coordination, client-side limits. Accessed 2026-12-08.
- Expo, *Configure with app config* (modified 2026-12-07): resolution rules, dynamic config, `extra`, public filtering. Accessed 2026-12-08.
- Expo, *Introduction to config plugins* (modified 2026-09-17): plugin functions, mods, prebuild. Accessed 2026-12-08.
- Expo, *Expo CLI* (modified 2026-12-01): `expo config` types and introspection. Accessed 2026-12-08.
