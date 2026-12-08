# Navigation sources

## When to load this reference

Load when a claim depends on a React Navigation or Expo Router version, an option name, deep-link behavior or a platform rule, or when recording dated evidence.

## Verified facts and dates

Checked 2026-12-08.

| Fact | Source | Retrieved |
|---|---|---|
| React Navigation 7.x uses a `linking` prop for deep links; cold start sets the initial state and warm start updates it | React Navigation, *Deep linking* (7.x) | 2026-12-08 |
| `getInitialURL` and `subscribe` can be overridden to integrate push notifications |
| React Navigation recommends the `linking` prop over manual `ref` navigation for deep links | React Navigation, *Deep linking* (7.x) | 2026-12-08 |
| Native Stack uses `UINavigationController` on iOS and `Fragment` on Android through `react-native-screens`, giving platform transitions and gestures | React Navigation, *Native Stack Navigator* (7.x) | 2026-12-08 |
| `presentation` supports card, modal, transparent modal, form sheet and others; `gestureEnabled` and `fullScreenGestureEnabled` are iOS-only options | React Navigation, *Native Stack Navigator* (7.x) | 2026-12-08 |
| React Navigation 7.x is current; `@react-navigation/native-stack` and `@react-navigation/core` are 7.x with patches through 2026-12-06 | React Navigation releases; npm packages | 2026-12-08 |
| Expo Router is a file-based router for React Native and web, built on `react-native-screens`, with automatic deep linking and typed routes | Expo, *Introduction to Expo Router* (modified 2026-11-17) | 2026-12-08 |
| Expo Router is only available in Expo CLI projects with Metro | Expo, *Introduction to Expo Router* | 2026-12-08 |
| Expo SDK 58 pairs React Native 0.88 and React 19.3.0 | Expo, *Expo SDK reference* (v58.0.0) | 2026-12-08 |

## Pages consulted

- https://reactnavigation.org/docs/deep-linking/
- https://reactnavigation.org/docs/native-stack-navigator/
- https://github.com/react-navigation/react-navigation/releases
- https://www.npmjs.com/package/@react-navigation/native-stack
- https://docs.expo.dev/router/introduction/
- https://docs.expo.dev/versions/latest/

## Cautions

- React Navigation publishes patch releases frequently; check the lockfile for the exact `@react-navigation/*` versions.
- Navigator options differ between the JS stack and the native stack, and some options are platform-specific.
- Expo Router conventions and APIs change with Expo SDK releases; check `expo-architecture` and the installed `expo-router` version.
- Universal-link verification cannot be proven by a simulator scheme test; record what was actually observed.
- The project's lockfile and navigator source override any general statement here.
