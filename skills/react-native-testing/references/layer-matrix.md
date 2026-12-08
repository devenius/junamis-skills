# Claim-to-layer matrix

## When to load this reference

Load when deciding which test layer should prove a claim, and where to mock.

## Layers

| Layer | Runs in | Proves | Cannot prove |
|---|---|---|---|
| Pure logic | Node | Parsing, formatting, reducers, link parsing, auth-gate predicates | Rendering, native behavior |
| Hook | Node + renderer | Hook state transitions and effects in isolation | Screen integration, native events |
| Component (RNTL) | Node, native mocked | Render output, interaction, accessibility semantics, disabled/error states | Real native code, gestures, performance |
| Screen integration | Node + real `NavigationContainer` | Route destination, params, guards, form-to-navigation flow | Native transitions, deep-link delivery |
| API integration | Node + MSW/test server | Loading/error/timeout/empty handling against a controlled API | Anything native |
| E2E (Detox/Maestro) | Simulator/emulator/device | Real build, real navigation, link handling, permissions prompts, end-to-end flow | Performance, camera/biometrics/push unless mocked specially |
| Native build smoke | Actual iOS/Android build | It compiles and launches with Hermes/minification/R8/config | Behavior of every screen |
| Device smoke | Physical device | Hardware, real permissions, biometrics, push delivery | Scale or exhaustive flows |

## Selection rule

Choose the cheapest layer that can fail for the *right reason*. If the bug is a null native module, a mocked Node test cannot catch it; add a native build or device check. If the bug is an accessibility label, an E2E test is expensive and slow; assert it in RNTL.

## Mock boundary table

| Dependency | Mock in Node? | Keep real where? |
|---|---|---|
| Native module (camera, permissions, keychain) | Yes, at the documented module boundary | Device smoke |
| Network / API | Yes, MSW or a test server with fixtures | One contract test against a schema |
| Navigation | No — use a real `NavigationContainer` with initial route | Deep-link delivery in E2E |
| Safe-area insets | Yes, provider mock with fixed insets | Visual check on notched device |
| Gesture handler / Reanimated | Yes, per library's jest setup | Gesture behavior in E2E/device |
| Image component | Yes, a lightweight stub | Visual snapshot or device |
| AsyncStorage / secure storage | Yes, in-memory implementation, reset per test | Persistence E2E |
| Date/time/random | Yes, fake timers and seeded values | — |

## Anti-patterns

- Mocking the component under test or its data hook.
- A snapshot as the only contract for a screen.
- "Covered by E2E" when no device runs in CI.
- Asserting internal props or state instead of user-visible behavior.
- Proving a native permission flow only in Jest.

## Evidence statement

For each claim, write one line: *claim → layer → command → result → not covered*. This makes false greens visible.
