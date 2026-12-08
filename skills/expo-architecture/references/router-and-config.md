# Router and config structure

## When to load this reference

Load when designing the Expo Router route tree, separating environment-specific app config, or reviewing config-plugin order and idempotency.

## Route tree design

| Pattern | Use when | Watch for |
|---|---|---|
| `app/(auth)/` group | Sign-in and recovery screens share a shell but no URL segment | Group layout must not require a session |
| `app/(app)/` group | Authenticated product area | Guard at the layout and still authorize on the server |
| `app/[id].tsx` | Resource detail | Validate and decode the parameter; handle missing records |
| `app/[...slug].tsx` | Documentation or CMS catch-all | It can swallow more specific routes if placed poorly |
| `app/+not-found.tsx` | Unknown path | Provide a route back, not a dead end |
| Modal screen | Sign-in over preserved content or a quick action | Dismissal must restore the underlying route and focus |
| Typed routes | Project uses TypeScript and Router supports it | Regenerate types after route changes |

### Auth and startup

- Keep the splash screen visible until the session state is resolved; otherwise a signed-in user briefly sees sign-in.
- A protected route prevents client navigation. Data access still needs a server-side authorization check.
- A deep link into a protected route should land on sign-in and then continue to the intended destination when the product supports it.

## App config variants

- Use `app.json` for stable values and `app.config.ts`/`app.config.js` when values depend on environment.
- A dynamic config receives the static config as `{ config }` and returns the final object; it cannot return a promise.
- Keep identifiers, scheme, associated domains and API hosts in one mapping so a production build cannot silently point at staging.
- `npx expo config --type public` shows what ships to the client; `--type introspect` shows native modifications.

## Config plugin review

- Is the plugin required for prebuild only, or does it also affect runtime config?
- Are its changes idempotent across repeated prebuild runs?
- Does its order relative to another plugin change the result?
- Does it add permissions, entitlements or privacy-relevant native behavior?
- Is a local plugin versioned and reviewed like application code?
- Does a clean prebuild produce the same native output twice?

## Ownership rule

Do not mix generated and hand-edited native projects without an explicit decision. If native folders are committed, document which changes are manual, stop treating prebuild as disposable, and test the native build on a clean checkout.

## Sources

- Expo, *Introduction to Expo Router* (modified 2026-11-17): routing and deep-link model. Accessed 2026-12-08.
- Expo, *Authentication in Expo Router* (modified 2026-09-14): protected routes and splash coordination. Accessed 2026-12-08.
- Expo, *Configure with app config* (modified 2026-12-07): resolution rules and public fields. Accessed 2026-12-08.
- Expo, *Introduction to config plugins* (modified 2026-09-17): plugin/mod behavior. Accessed 2026-12-08.
