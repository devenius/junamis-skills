# Test layers and matrix

## When to load this reference

Load when mapping risks to test layers or choosing which device/OS matrix you actually need.

## 1. Layers and what they prove

| Layer | Example tools | Proves | Does not prove |
|---|---|---|---|
| Pure logic | Jest/Vitest, Dart `test` | Parsing, formatting, reducers, state machines | Rendering, native behavior |
| Component | React Native Testing Library, Flutter widget tests | UI renders and responds to user events, accessibility props | Native modules, real permissions, layout on a device |
| Integration | App-level with native boundaries mocked | Wiring across screens, navigation, data layer | Real hardware, performance |
| E2E (simulator/emulator) | Detox, Maestro, Flutter `integration_test`, XCUITest, Espresso | Real flows, links, most UI behavior | Camera, biometrics, Bluetooth, cellular, thermal, real perf |
| Physical-device smoke | Manual or device farm | Hardware features, real permission UX, performance | Every OS/device combination |

Rule: choose the cheapest layer that can observe the failure. Push a risk down, not everything up into E2E.

## 2. Risk-to-layer map

| Risk | Cheapest proving layer |
|---|---|
| Currency/money formatting | Unit |
| Button disabled state, a11y label | Component |
| Form validation and error text | Component |
| Navigation to checkout | Integration |
| Login -> add to cart -> pay | E2E (one happy path) |
| Offline write then reconnect | E2E with fault injection + integration |
| Camera scan | Physical device |
| Biometric unlock | Physical device |
| Upgrade from store version | E2E on a device with the previous build |
| Deep link cold start | E2E (logged-out and logged-in) |
| Push notification tap | E2E + device for real delivery |
| Frame budget during scroll | Performance trace, not a test |

## 3. Choosing the matrix

Start from support claims:

- **OS versions:** the minimum supported and the latest, plus one common middle version.
- **Screens:** smallest supported, largest phone, tablet if claimed.
- **Hardware:** one low-end Android device, one current iPhone, plus an emulator image in CI.
- **Orientation, font scale, locale, theme:** at least one non-default each for screens that change layout.

Every row costs time. Justify each by a risk it can catch, and say which rows you dropped.

## 4. CI versus local

| Runs in CI on every PR | Runs pre-release | Runs manually |
|---|---|---|
| Unit, component, lint, type-check | E2E happy paths on emulator/simulator | Physical-device smoke |
| Critical integration tests | Upgrade path | Camera, biometrics, Bluetooth |
| Snapshot diffs (limited) | Release-build smoke | Performance traces |

A full device matrix on every commit is usually too slow; run it on release candidates.

## 5. Evidence statement

For each covered risk write: risk, test name, layer, environment (simulator or device, OS, build), result, artifact. For each uncovered risk write why and the residual exposure. A green suite is not proof of an untested permission, offline path or device class.
