# E2E and CI

## When to load this reference

Load when choosing Detox or Maestro, writing a device flow, or wiring mobile tests into CI with artifacts and flake control.

## Detox or Maestro

| Concern | Detox | Maestro |
|---|---|---|
| Model | Gray-box, synchronizes with the app's timers/network/animation | Black-box YAML flows driven through the accessibility layer |
| Language | JavaScript/TypeScript test runner (Jest) | YAML |
| Strength | Precise in-app synchronization, matchers, launch args, permissions, deep links | Fast to write, framework-agnostic, no compilation, cross-platform flows |
| Weakness | Native build per platform, heavier CI, version-coupled to RN | Less fine-grained control, relies on visible/accessible elements |
| Best fit | RN-native CI with device farms and detailed control | Quick smoke flows, cross-platform coverage, product flows |

Choose by stack and CI evidence, not preference. Pin the CLI version: Detox 20.51.4 and Maestro CLI 2.13.0 were current on 2026-12-08, but read the lockfile.

## Detox sketch

```js
const { device, element, by, expect } = require('detox');

beforeAll(async () => {
  await device.launchApp({ newInstance: true, permissions: { notifications: 'YES' }, url: 'myapp://product/42' });
});
it('opens a deep link while logged out and redirects to login', async () => {
  await expect(element(by.id('login-screen'))).toBeVisible();
  await element(by.text('Sign in')).tap();
  await expect(element(by.text('Product 42'))).toBeVisible();
});
```

Prefer accessibility IDs that are stable and semantic. Use `waitFor(...).toBeVisible()` instead of sleeps; Detox synchronization handles most waiting.

## Maestro sketch

```yaml
appId: com.example.app
---
- launchApp:
    clearState: true
- openLink: "myapp://product/42"
- assertVisible: "Sign in"
- tapOn: "Sign in"
- assertVisible: "Product 42"
- takeScreenshot: product-deeplink
```

Use `runFlow` to compose flows, `clearState` to isolate, and parameters for environments.

## Native build verification

A JS test cannot prove the app compiles or launches. Verify:

- Type-check and lint.
- iOS debug and release builds (correct scheme/workspace, pods installed).
- Android debug and release variants (R8/ProGuard, Hermes, New Architecture flag).
- Install the actual release candidate and smoke startup, navigation, API host, deep links, permissions and crash-free basic flows.

## CI checklist

- Pin Node, Xcode, Android SDK/JDK, Gradle, CocoaPods and emulator images; document them.
- Cache CocoaPods and Gradle, but invalidate on lockfile change.
- Use emulator snapshots to cut boot time; shard suites; cap parallelism.
- Capture artifacts: logs, screenshots, video, traces, JUnit XML.
- Isolate secrets; never print tokens; use ephemeral test accounts.
- Track flake rate. Quarantine with an owner and expiry; never "retry until green".

## Environment matrix

State which combinations were tested: simulator versus device, OS versions, screen sizes, locale, theme, font scale and network conditions. A green suite on one simulator is not a device claim.
