# Cypress failure modes and recovery

Framework-level problems. Command-level authoring problems are in `cypress-flows`; CI and flake in `cypress-operations`.

## Config is not the config in use

**Symptom:** you change a setting and nothing happens, or the CLI and IDE disagree.
**Cause:** two config files, a `--config-file` override, environment variables (`CYPRESS_*`), or `setupNodeEvents` mutating config.
**Diagnose:** open the app's Settings panel to see the *resolved* configuration, or log it in `setupNodeEvents`. Compare with the file you edited.
**Fix:** edit the file that actually loads; remove the duplicate.

## Module-format load error

**Symptom:** config or plugin fails to load with an ESM/CommonJS error.
**Cause:** since 15.17.0 Cypress loads the file only as ESM or only as CJS, decided by extension and nearest `package.json` `type`, with no fallback.
**Fix:** match the syntax to the format. `"type": "module"` + CommonJS syntax → rename to `cypress.config.cjs`. CommonJS project + ESM syntax → `.mjs` or set `type`.

## Wrong testing type

**Symptom:** a component test drags in the full app, or a journey is asserted by mounting pieces.
**Fix:** re-classify with `references/testing-types.md`; move the test. Component tests need a `devServer`; E2E needs a reachable `baseUrl`.

## Flake from timing

**Symptom:** passes on retry, fails with `.only()`, or fails only in CI.
**Cause:** fixed waits, un-awaited requests, action-then-assert chains, or shared state.
**Fix:** assert on the effect (retry-ability), alias and `cy.wait` the request, split chains after actions, and remove cross-test dependencies. See `cypress-flows` for chain mechanics.

## Order dependence

**Symptom:** suite passes together, a spec fails alone.
**Cause:** state leaking between tests (server data, IndexedDB, disabled isolation).
**Fix:** per-test data, clear what isolation does not clear, re-enable isolation. Prove independence with `.only()`.

## Browser-specific failure

**Symptom:** green in Chrome, red in Firefox/WebKit.
**Cause:** engine differences in events, focus, layout or interception.
**Fix:** reproduce in the failing engine, decide whether it is an app bug or a test assumption, and keep the assertion honest rather than skipping the engine silently.

## Over-stubbing hides integration bugs

**Symptom:** all green, production broken.
**Cause:** every request faked.
**Fix:** keep at least one real critical path; stub only edge cases and slow/third-party calls.

## Unsafe environment

**Symptom:** tests write to shared staging or production data.
**Fix:** stop. Use an isolated environment with synthetic data and scoped credentials. Never disable TLS checks or bypass auth to make it pass.

## Reporting blocked or unverified work

When Cypress, a browser, the dev server or an environment is unavailable, say exactly what is missing, what you did verify, and what remains. Never present a described result as an executed one.
