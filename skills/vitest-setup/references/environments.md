# Environments

`environment` selects what globals and APIs the test file runs with. It exists only for Node-based runs; browser mode is a separate project configuration, not an environment value.

## Built-in environments

| Environment | Provides | Use when | Limits |
|---|---|---|---|
| `node` (default) | Node globals, no DOM | Services, utilities, data logic, SSR code | No `window`, `document`, DOM events |
| `jsdom` | Browser API emulation via jsdom | Component and DOM logic tests | No real layout, limited navigation, partial CSS/media/focus behaviour |
| `happy-dom` | Faster browser emulation via happy-dom | DOM tests that only need common APIs | Smaller API surface than jsdom; verify the specific API exists |
| `edge-runtime` | Vercel edge runtime via `@edge-runtime/vm` | Code targeting edge runtimes | Not a browser; different globals from Node |
| custom | A package named `vitest-environment-<name>` or a file exporting an `Environment` | Special runtimes | You own `viteEnvironment` and teardown |

All of these except `node` require the corresponding optional package installed (jsdom, happy-dom, `@edge-runtime/vm`).

## Selecting per file

```ts
// @vitest-environment jsdom
```

Control comments override the project environment for one file. Use them sparingly; a file that needs a different environment is often a different project.

Older configurations used `environmentMatchGlobs`. Confirm whether the installed major still supports it before relying on it; current documentation emphasises projects and control comments.

## Choosing

1. Does the code touch `document`, `window`, events, focus or storage? If no → `node`.
2. Does it need layout, `getBoundingClientRect`, visibility, media queries, navigation or real event timing? If yes → simulated DOM is not enough; use browser mode or an end-to-end tool.
3. Which specific DOM APIs do the tests use? Check them against jsdom or happy-dom before choosing.
4. Do different packages need different answers? Define one project per environment rather than forcing one global choice.

## Simulated DOM limits

jsdom and happy-dom implement APIs, not rendering. They do not lay out elements, compute styles from CSS the way a browser does, run real animation frames, or reproduce full navigation. Assertions about what a user *sees* are unreliable there. Assert the DOM structure and accessible roles instead, and move visual/layout claims to browser mode or Playwright.

## Browser mode

Vitest browser mode runs tests in a real browser through a provider (`@vitest/browser-playwright`, `@vitest/browser-webdriverio` or `@vitest/browser-preview`). It is configured as a project with `test.browser` options, and it is not a replacement for end-to-end testing: the official rationale recommends augmenting it with a standalone browser runner. Use it for component tests that need real layout or browser APIs; use the `playwright` family for user journeys across the deployed app.

## Component test checklist

- DOM environment selected for the right project.
- Testing Library and user-event versions recorded.
- Cleanup runs between tests.
- `matchMedia`, `ResizeObserver` and similar APIs are polyfilled explicitly, not assumed.
- Async queries (`findBy*`) preferred over sleeps.
- Any assertion that needs layout is marked as browser-mode or removed.
