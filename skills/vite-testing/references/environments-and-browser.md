# Environments and Browser Mode

Deep notes for `vite-testing`. Load when choosing between `node`, `jsdom`, `happy-dom` and `edge-runtime`, or when deciding whether you need Browser Mode.

## What an "environment" is

`test.environment` selects the runtime context for test files. Built-in environments:

| Name | Provides | Package | Use |
|---|---|---|---|
| `node` | Node globals only (default) | none | Logic, server code, utilities, pure functions |
| `jsdom` | Browser API emulation | `jsdom` | DOM-heavy code needing broad API coverage |
| `happy-dom` | Browser API emulation, faster | `happy-dom` | DOM code where the narrower API is enough |
| `edge-runtime` | Vercel edge runtime emulation | `@edge-runtime/vm` | Code that targets edge functions |

`browser` is **not** an environment. Browser Mode is a separate way to run tests in a real browser, configured through `test.browser` and usually `test.projects`.

## Choosing an environment

1. Does the code touch `window`, `document`, `localStorage` or DOM events? If no, use `node`.
2. If yes, does it need a full browser API or just a light DOM? Start with `happy-dom` for speed; switch to `jsdom` only for a missing API.
3. Is it edge-targeted code? Use `edge-runtime` and verify the runtime's restrictions.
4. Do you need real layout, real events, real CSS or a real browser engine? Use Browser Mode.

The lightest environment that can run the code is the correct one. A blanket `jsdom` config slows every test and can mask server-only bugs (code that should not touch the DOM suddenly can).

## Per-file environments

```ts
// @vitest-environment jsdom
import { expect, test } from 'vitest'

test('renders', () => {
  expect(typeof window).not.toBe('undefined')
})
```

Use the comment for the few DOM files instead of switching the whole suite. `environmentOptions` customizes a chosen environment's behavior.

## Importing CSS and assets

Under `jsdom`/`happy-dom`, Vitest follows Vite's CSS and asset import rules. If an external dependency fails with `unknown extension .css`, inline the whole import chain with `server.deps.inline`:

```ts
test: {
  server: { deps: { inline: ['package-1', 'package-2', 'package-3'] } },
}
```

Add every package in the chain, not just the one that errored.

## Custom environments

An environment package is named `vitest-environment-<name>` or given by path. It exports an object with a `name`, a `viteEnvironment` (`'ssr'`, `'client'` or a custom Vite environment name), optional `setupVM` for VM pools, and `setup()` returning a `teardown`. The built-ins are available from `vitest/runtime` (`builtinEnvironments`). Write a custom environment only when a real runtime is missing; do not wrap `jsdom` in a new name.

## Browser Mode

Browser Mode runs tests in a real browser through a provider:

- **Providers:** `playwright`, `webdriverio`, or `preview` (the built-in preview provider).
- **Config:** `test.browser.enabled`, `test.browser.provider`, `test.browser.instances` (browser name and options such as headless), plus provider packages.
- **Projects:** the recommended setup is a Browser Mode project alongside the unit project, so one command can run both.

```ts
// sketch; confirm exact option names for the installed version
export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', environment: 'node', include: ['src/**/*.test.ts'] } },
      {
        test: {
          name: 'browser',
          include: ['src/**/*.browser.test.ts'],
          browser: { enabled: true, provider: 'playwright', instances: [{ browser: 'chromium' }] },
        },
      },
    ],
  },
})
```

Use Browser Mode when you need:

- real layout or computed styles;
- real user events and focus behavior;
- actual browser APIs missing from jsdom/happy-dom;
- component rendering with a real engine;
- visual regression or ARIA snapshots.

Avoid it as the default unit environment: browsers are slower, heavier and need a fixture server. Keep the unit suite in Node.

## Unit, component and end-to-end

| Layer | Runner | Environment |
|---|---|---|
| Unit (logic, server) | Vitest | `node` |
| Component / DOM | Vitest | `jsdom`/`happy-dom`, or Browser Mode |
| Integration through an API | Vitest | `node` with a test server or supertest |
| End-to-end user flows | Playwright (not Vitest) | Real server + real browser |

Vitest can drive a browser, but it is not the e2e tool. Route full user journeys to `testing-end-to-end` and the `playwright` family, and keep their command separate from the unit suite.

## Verification

- Print the environment inside the test when it matters (`typeof window`).
- Run the same file in the intended environment with `--environment` to confirm the choice.
- For Browser Mode, record the provider, browser and version, and whether it ran headless.
- Report a browser run only if it actually launched; a skipped browser test is not a pass.
