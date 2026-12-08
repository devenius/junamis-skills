# Sources and version gates

## When to load this reference

Load when a networking claim depends on an Expo SDK, React Native, query-library or platform version, or when preparing the dated source register for review.

## Verified anchors

Checked 2026-12-08:

| Item | Anchor | Gate |
|---|---|---|
| Expo SDK | 58.1.1 | Read the manifest and `npx expo --version` |
| SDK 58 platform | React Native 0.88, React 19.3.0 | Confirm the installed RN/React |
| `expo/fetch` | Global `fetch` on Android/iOS in SDK 58 | Set `EXPO_PUBLIC_USE_RN_FETCH=1` to keep RN fetch as global; named import always works |
| `expo-network` | ~58.0.6 | `isConnected` is not reachability; iOS `isInternetReachable` mirrors `isConnected` |
| `expo-linking` | ~58.0.17 | `createURL`, `parse`, initial URL and dev-client unwrapping |
| React Native networking | RN 0.88 docs, updated 2026-11-12 | ATS on iOS, cleartext blocked on Android API 28+, cookie/redirect limitations |
| Query cache | Project's installed library and major | TanStack Query is common but not assumed; APIs differ by major |
| Environment variables | SDK 58 loads only standard `.env` files for the active mode | `EXPO_PUBLIC_*` is inlined and public; no secrets |

SDK 58.1.1 is a reference anchor, not an installed-version claim. Bare apps, older patches and canary releases differ.

## Claim-to-source map

| Claim | Source |
|---|---|
| Public variables are embedded in the client | Expo, *Environment variables* |
| `expo/fetch` is WinterCG and global on native | Expo, *Expo SDK reference* |
| Connectivity does not equal internet reachability | Expo, *Network* |
| Deep links are untrusted and PKCE is required for OAuth | React Native, *Security* |
| ATS/cleartext and fetch limitations | React Native, *Networking* |
| Server-state caching and deduplication | TanStack, *Query overview* |
| Link creation/parsing APIs | Expo, *Linking* |

## Citation rules

- Cite the SDK 58 reference for an API and the guide for a workflow.
- Name the installed query/storage library and major before recommending an API.
- Do not present a platform behaviour as an Expo default, or vice versa.
- Record access dates; page modification dates differ.
- Do not claim a fault-injection result, retry count or cache result that was not observed.
- Never include a token, cookie or secret in a citation or example.

## Sources

- Expo, *Environment variables in Expo* (updated 2026-11-24), https://docs.expo.dev/guides/environment-variables/ — accessed 2026-12-08.
- Expo, *Expo SDK reference* (v58.0.0; `expo/fetch`), https://docs.expo.dev/versions/latest/sdk/expo/ — accessed 2026-12-08.
- Expo, *Network* (SDK 58; `expo-network` ~58.0.6), https://docs.expo.dev/versions/latest/sdk/network/ — accessed 2026-12-08.
- Expo, *Linking* (SDK 58; `expo-linking` ~58.0.17), https://docs.expo.dev/versions/latest/sdk/linking/ — accessed 2026-12-08.
- Expo, *Linking into your app* (updated 2026-07-17), https://docs.expo.dev/linking/into-your-app/ — accessed 2026-12-08.
- React Native, *Networking* (RN 0.88; updated 2026-11-12), https://reactnative.dev/docs/network — accessed 2026-12-08.
- React Native, *Security* (RN 0.88; updated 2026-10-27), https://reactnative.dev/docs/security — accessed 2026-12-08.
- TanStack, *Query overview*, https://tanstack.com/query/latest/docs/framework/react/overview — accessed 2026-12-08.
- Expo, *app.json / app.config.js* (v58.0.0), https://docs.expo.dev/versions/latest/config/app/ — accessed 2026-12-08.
