# Svelte family failure modes

## When to load this reference

Load when a Svelte feature fails in a way that could belong to several concerns: reactivity, component contracts, stores, SSR or accessibility.

## Failure catalog

### Runes/legacy conflation

**Symptom:** `$state` does nothing, `export let` and `$props()` both appear, or a migration half-lands.
**Cause:** The component mixes syntax generations, or the file is treated as legacy because no rune is recognized.
**Recovery:** Decide the generation for the whole component. Convert fully, or revert to legacy and migrate later. Record the boundary in the migration plan.

### Reactivity misunderstanding

**Symptom:** A derived value is stale after mutation, or a value updates twice.
**Cause:** `$:` cannot see a dependency the compiler cannot detect; `$effect` is being used to compute state; a plain object is treated as deeply reactive.
**Recovery:** Trace the dependency graph. Use `$derived`/`$:` for derivation, `$state` for mutable state and `$effect` only for external synchronization. Add a test that changes the source and observes the output.

### Store misuse

**Symptom:** Updates after destroy, order-dependent tests, or one request seeing another's data.
**Cause:** A manual subscription without cleanup, or a module-level writable store holding request or user data.
**Recovery:** Use `$store` auto-subscription inside components or unsubscribe on destroy. Move request-scoped data into `load`, context or a per-request factory. Add a teardown and an SSR isolation test.

### SSR leakage

**Symptom:** Build or prerender crashes on `window`, or user data appears across requests.
**Cause:** Browser globals at module scope, mutable module state, or client-only branches rendered on the server.
**Recovery:** Guard browser APIs (`onMount`, `browser` checks), move state into request scope, and render a consistent initial markup. Add an SSR smoke test.

### Component contract drift

**Symptom:** A consumer breaks after a refactor, or both event paradigms fire.
**Cause:** Mixing `createEventDispatcher` and callback props, renaming a snippet parameter, or dropping fallback content without migration.
**Recovery:** Choose one paradigm. Version the public API (deprecate, then remove). Add a consumer test that asserts the contract.

### SvelteKit duplication

**Symptom:** A component re-implements routing, data loading or deployment logic.
**Cause:** The SvelteKit boundary was not recognized.
**Recovery:** Move `load`, form actions, adapters and route concerns to `sveltekit*`. Keep the component focused on presentation and interaction.

### Accessibility regression

**Symptom:** Compiler a11y warnings, keyboard traps, or focus lost after a dialog closes.
**Cause:** Non-semantic elements with click handlers, missing labels, suppressed warnings or transitions that hide focused content.
**Recovery:** Use native elements, add labels and keyboard handlers, manage focus on open/close, and honor reduced motion. Verify with a keyboard pass.

### Component-library mixing

**Symptom:** Two design systems, conflicting tokens, doubled CSS.
**Cause:** A second UI library added without a decision.
**Recovery:** Choose one library or isolate the new one behind an adapter. Record the decision and its cost.

### Over-composition

**Symptom:** The answer contradicts itself, loading every child plus the whole frontend catalog.
**Cause:** Loading skills by association rather than by concern.
**Recovery:** Return to the child selection table and justify each skill by a concrete concern.

## Reporting blocked work

Stop and report `blocked` when:

- the Svelte major or syntax generation is unknown and the advice depends on it;
- SSR or adapter behavior is unknown and the advice depends on it;
- authorization context is missing for a security-relevant change;
- the failure is reproducible only with production data or in a real browser/device.

State the missing evidence and the smallest decision needed. Do not present a conditional guess as verified.
