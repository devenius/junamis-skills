# Discovery: Cypress version, config, testing type and browser

Establish these facts before advising on any Cypress task. Each one changes the answer.

## 1. Installed Cypress version

Read, in order:

1. `package.json` `devDependencies.cypress` (the range).
2. The lockfile (`pnpm-lock.yaml`, `package-lock.json`, `yarn.lock`, `bun.lock`) for the resolved version.
3. `npx cypress version` for what actually runs.

Cypress 16 is the current line (16.5.0 checked 2026-12-08). Do not assume a default from a newer major applies to an older installed one. If only a range is visible, say the exact version is unverified.

## 2. Config file and how it loads

Cypress discovers `cypress.config.js|ts|mjs|cjs|mts|cts` (and a JSON form) at the project root, or the path passed with `--config-file`. Since 15.17.0 it decides ESM versus CommonJS *before* loading, using the file extension and the nearest `package.json` `type`, and does not fall back to the other format.

| Extension | Nearest `package.json` `type` | Loaded as |
|---|---|---|
| `.mjs` | any | ESM |
| `.cjs` | any | CommonJS |
| `.js` | `module` | ESM |
| `.js` | absent or `commonjs` | CommonJS |

`.ts`, `.mts` and `.cts` follow TypeScript support. A mismatch shows up as a clear load error; fix the extension or `type`, do not add a transpiler to work around it.

## 3. Testing type and its config

The config usually has one or both of:

- `e2e`: `baseUrl`, `supportFile` (default `cypress/support/e2e.{js,jsx,ts,tsx}`), `specPattern` (default `cypress/e2e/**/*.cy.{js,jsx,ts,tsx}`), `testIsolation` (default `true`), `setupNodeEvents`.
- `component`: `devServer` (required), `supportFile` (default `cypress/support/component.{js,jsx,ts,tsx}`), `specPattern` (default `**/*.cy.{js,jsx,ts,tsx}`), `indexHtmlFile` (default `cypress/support/component-index.html`).

Record which testing types are configured. Component testing without a `devServer` is a setup error, not a test error.

## 4. Browser

Find what developers and CI actually launch: a `--browser` flag in scripts, a `defaultBrowser` config, or a CI matrix. Electron is deprecated as a test browser. Record the exact browser and whether the failing case is engine-specific.

## 5. Project shape

- App framework and dev server (for component tests).
- `baseUrl` and whether a backend is available locally or only in CI.
- Auth model (cookies, tokens, third-party IdP) and cross-origin needs.
- Node version and package manager.
- Existing specs, their runtime and flake rate, `retries`, and artifact settings.

## 6. What is already in place

Before adding structure, check for existing support files, custom commands, intercept helpers and fixtures. Preserve them; extend rather than replace. Confirm the commands that already work:

```
npx cypress run --spec "cypress/e2e/<file>.cy.ts" --browser chrome
npx cypress run --component --spec "src/<file>.cy.tsx"
```

If any of `cypress`, a browser, or the dev server is unavailable, stop and report the blocker instead of describing an unrun result.
