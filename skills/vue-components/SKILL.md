---
name: vue-components
description: "Use for Vue single-file component design and contracts: structuring <script setup> or Options API components, typing props with defineProps/withDefaults, declaring emits and v-model (including named models and version-gated defineModel), designing slots and fallback content, forwarding fallthrough attributes, exposing refs with defineExpose, using provide/inject, async or dynamic components, and extracting composables. Covers Vue 2 and Vue 3 differences and links component-level accessibility, forms and design-system method to frontend-* skills."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: vue
  category: web-frontend
  kind: capability
---

# Vue components

## Purpose and activation

Design the shape and public API of a Vue component: its single-file structure, props and emits contract, slots, attribute forwarding, injected dependencies, exposed refs, async boundaries and composable extraction. The outcome is a component whose contract is explicit, version-valid, SSR-safe, accessible and hard to misuse.

Activate when:

- designing or refactoring a reusable component (`DataTable`, `Combobox`, `FormField`, dialog);
- a `v-model` only supports one field, loses modifiers, or emits the wrong event;
- slots, fallback content or slot props need a contract;
- `class`, `style` or `aria-*` attributes do not reach the expected element;
- provide/inject is used for shared state or a deep dependency;
- an async or dynamic component has no loading, error or timeout state;
- duplicated template logic should become a composable without losing reactivity;
- converting an Options API component to `<script setup>` while preserving its public API.

## When not to use

- The symptom is a value that does not update, a watcher that fires wrongly, or a leak: use `vue-reactivity`.
- The question is route records, guards, URL state, Pinia/Vuex or SSR state: use `vue-routing-state`.
- The task is mounting, assertions, async test helpers or SSR smoke tests: use `vue-testing`.
- Generic form, layout, feedback, navigation or design-system method belongs to `frontend-*`; this skill covers Vue wiring only.
- SFC type mechanics that are really TypeScript generics belong to `typescript`.
- A whole-feature plan spanning several concerns: start with `vue`.

## Project discovery

Record these before proposing an API:

| Area | Evidence to collect |
|---|---|
| Vue major | Installed `vue` version and lockfile. Vue 2 versus Vue 3 changes props defaults, emits semantics, `v-model`, multiple roots and macros. |
| API style | `<script setup>`, `setup()`, Options API, mixins, or a mix. Follow the nearest comparable component. |
| TypeScript | `lang="ts"`, `vue-tsc` configuration, whether `defineProps` uses runtime or type-based declaration, and `withDefaults` usage. |
| UI system | Component library, design tokens, styling approach (`scoped`, CSS modules, `v-bind()` in CSS), icon and form primitives. Do not introduce a second library. |
| Public surface | Is the component internal or published? What is the compatibility policy for props, events and slots? |
| Consumers | Every current usage, including tests and stories. A contract change must enumerate them. |
| SSR | Whether the component renders on the server, and which browser APIs it touches. |
| Test harness | VTU version, runner, DOM environment and existing component tests. |
| Acceptance | The user-visible behavior and the evidence that proves it (test, story, keyboard check, type check). |

If the Vue major is unknown, stop before choosing macros or `v-model` semantics.

## Workflow

1. **Discover.** Record the Vue major, API style, UI library, styling approach, TypeScript setup, SSR mode and the nearest comparable component with its consumers.
2. **Classify.** New component, API change, Options-to-Composition refactor, slot/emit bug or review. If the component is public, treat props, events, slots and exposed methods as a compatibility contract.
3. **Model the contract before code.** Write the props (types, required, defaults, validators), emits (names and payloads), slots (names and slot props) and exposed methods. Decide controlled versus uncontrolled behavior and every default state.
4. **Choose the composition mechanism.** Prefer props and slots. Use provide/inject only for genuinely deep, stable dependencies. Extract a composable when logic is reusable and not tied to one template.
5. **Implement a vertical slice.** Include a real consumer, loading/empty/error states and keyboard behavior.
6. **Check SSR and identity.** No browser globals in setup, stable list keys, hydration-safe ids and no client-only branch that breaks the first render.
7. **Verify.** Type check, component tests for props/emits/slots, keyboard check, visual check at supported widths, and a public-API review.
8. **Report.** State the contract, compatibility impact, evidence, unverified states and migration notes.

## Component contract design

### Props

- Prefer type-based declaration with `defineProps` generics when `lang="ts"` is configured; runtime declaration remains valid and is required in plain JavaScript.
- Use `withDefaults` for object and array defaults. In Vue 2 and older Vue 3 code, factory defaults are the norm; confirm the installed semantics.
- Boolean props follow casting rules: an absent boolean prop is `false`, a present one is `true`, and a string value is parsed. Do not fight the convention with `default: undefined` unless intended.
- Never mutate a prop. If local editing is needed, copy it into local state intentionally and watch the prop for updates, or keep the component controlled.
- Validators are runtime guards for developers, not security checks.

### Emits and v-model

- Declare every emitted event, including native-looking ones. In Vue 3 use `defineEmits`; in Vue 2 use the `emits` option only if the version supports it, otherwise document the event set.
- `v-model` is `modelValue` plus `update:modelValue` in Vue 3, and `value` plus `input` by default in Vue 2. Named models use `v-model:name`. Modifiers arrive through the model's modifier prop.
- `defineModel` is version-gated (stable from Vue 3.4). Do not use it in a project without confirming the version; fall back to an explicit prop plus emit.
- Emit the value the parent should store, not the internal transient state. Avoid emitting on every keystroke when the contract promises a committed value; say which one it is.

### Slots

- Name slots by content (`header`, `item`, `empty`), not by position.
- Slot props are a public API: documenting and deprecating them matters as much as props.
- Provide fallback content for optional slots and test it.
- Prefer slots over boolean/structural props when the consumer needs to control markup; keep props for data.
- Slot-provided interactive content is still the component's accessibility responsibility for structure (headings, list semantics, ids), not the consumer's alone.

### Fallthrough attributes

- Single-root components forward attributes automatically. Multi-root components do not, and `class`/`aria-*` can silently disappear.
- Use `inheritAttrs: false` only with explicit `v-bind="$attrs"` on the right element. In `<script setup>`, use `useAttrs()` when you need to inspect or forward selectively.
- Merge `class` and `style` deliberately; do not overwrite consumer classes.
- Forward `aria-*`, `id` and event listeners to the element that owns the behavior.

### provide/inject

- Use a `Symbol` key, not a string, to avoid collisions.
- Provide a stable, documented shape; consider `readonly` for state consumers should not mutate.
- Injection is not a global store. If the value is application state, use the store the project already has (`vue-routing-state` covers Pinia/Vuex integration).
- Provide defaults for optional injections and decide what happens when the provider is missing.
- Preserve reactivity: inject the object/ref, do not destructure it into plain values.

### Refs and defineExpose

- Prefer props and events over imperative methods. Expose only what a consumer genuinely needs (`focus`, `open`, `validate`).
- `<script setup>` is closed by default; `defineExpose` is the explicit public surface. In Options API, everything on the instance is reachable by a template ref, so document instead.
- Use `useTemplateRef` only on Vue versions that provide it; otherwise use a ref with a matching name.

### Async and dynamic components

- `defineAsyncComponent` supports a loader plus loading, error, delay and timeout components. Always handle error and timeout, not only loading.
- `<component :is>` is for runtime choice; keep the rendered component's props type-safe with a discriminated union where possible.
- `<Suspense>` is experimental/version-sensitive. Do not build a design that only works with it without saying so.
- Code-splitting a critical above-the-fold component can worsen first paint. Split route-level or below-the-fold first.

### Composables

- Name them `useSomething`, accept refs or getters when inputs change, and return refs (or a stable reactive object) rather than snapshots.
- Register lifecycle hooks and cleanup inside the composable, and document the required call context (setup or an effect scope).
- Do not call a composable conditionally. Return an explicit state machine for async work (`idle`, `loading`, `success`, `error`).

## Correctness, security and operations

- **Version-valid APIs.** Confirm Vue 2 versus Vue 3 and the exact minor before using `defineModel`, `defineExpose`, `useTemplateRef`, `withDefaults`, `emits` or multiple roots.
- **XSS.** `v-html` renders raw HTML. Treat user or third-party content as unsafe: sanitize at the trust boundary with a maintained sanitizer, or render structured content instead. Never approve raw user HTML because "it is only a signature".
- **Attribute injection.** `v-bind="attrs"` on a sensitive element can forward unexpected listeners or attributes; filter when the component wraps a security-relevant control.
- **Accessibility.** Preserve native semantics, label association, ids, focus management, keyboard behavior and `aria-live` for async errors. A wrapper must not drop the behavior of the element it replaces.
- **SSR.** No `window`/`document` in setup; ids must be hydration-stable; async data must be resolved or deliberately deferred.
- **Performance.** Avoid oversized props objects and unstable keys. Profile before adding `v-memo`, `shallowRef` or manual splitting.
- **Maintainability.** Every boolean prop is a new state combination. Prefer a variant union or slots before adding a fifth flag.

Version-dependent advice: `defineModel`, `withDefaults`, `defineOptions`, multiple root nodes, `useTemplateRef`, `useId`, `Suspense`, `<Teleport>`, `v-bind()` in CSS, `emits` option, `$attrs` including listeners, `$listeners`, `$scopedSlots` and Vue 2's `.sync` are all gated by the installed version. Verify first.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Prop mutation or a local copy that ignores updates | Restore one-way flow; either stay controlled or watch the prop and document the copy |
| Model/emit drift (`modelValue` declared, another event emitted, modifiers lost) | Align the prop name, event name and modifier payload; add a test for each model |
| Slot contract drift (renamed slot prop, changed fallback) | Deprecate with a compatibility period, update all consumers, test the fallback |
| Attribute surprise (multi-root drops `class`/`aria-*`, `inheritAttrs: false` with no forwarding) | Forward explicitly to the owning element and test the rendered DOM |
| provide/inject misuse (string key, global store, destructured injection) | Use a Symbol, keep state in the store, preserve the reactive object |
| Ref exposure leak (internal state becomes public API) | Narrow `defineExpose` to intentional methods and document them |
| Async gap (no error or timeout state) | Add loading, error, timeout and retry, and test each |
| SSR hazard (`window` in setup, random ids) | Move browser work to mounted, use stable ids, smoke-render on the server |
| Accessibility loss (wrapped input loses label or keyboard behavior) | Restore native semantics, forward ids/aria, implement the keyboard model |
| Over-abstraction (generic component for one consumer, flag explosion) | Return to the concrete use case or split by slot/variant |

## Verification and completion criteria

```bash
node -p "require('vue/package.json').version"
pnpm exec vue-tsc --noEmit          # when configured
pnpm test -- <component test>       # narrow first
pnpm test                          # full suite
pnpm build
```

Also record a manual or automated keyboard check, a rendered-DOM assertion for attrs and slots, and an SSR render when the component is server-rendered.

Complete when:

- the props/emits/slots/exposed contract is written and implemented consistently;
- the component works on the discovered Vue major with no newer-major-only API;
- class/style/aria forwarding is proven for the real element;
- loading, empty, error and disabled states exist where relevant;
- keyboard and screen-reader semantics are preserved;
- tests cover the contract, and type/lint/build results are reported with what was not run.

## Related first-party skills

- `vue` — family entry when the task spans more than components.
- `vue-reactivity` — refs, computed, watcher timing and composable lifecycle inside components.
- `vue-routing-state` — route-driven components and store integration.
- `vue-testing` — component contract tests, slots/emits and accessibility checks.
- `frontend-components`, `frontend-forms`, `frontend-feedback`, `frontend-accessibility` (ready) — generic component, form, feedback and accessibility method.
- `typescript` (ready) — SFC generics, prop/emit typing and template type checking.
- `state-management` (ready) — only when the component API exposes shared application state.

## External recommendations

None. Use the official Vue SFC and component documentation plus the project's existing design system. If an external recommendation is added later it must be optional, disabled by default, license-checked and never bundled.

## Sources

- Vue documentation, "Component Basics", "Props", "Events", "v-model", "Slots", "Fallthrough Attributes", "Provide/inject", "Async Components": https://vuejs.org/guide/essentials/component-basics.html and the `/guide/components/` pages. Checked 2026-12-08.
- Vue API reference, `defineProps`, `defineEmits`, `defineModel`, `defineExpose`, `useAttrs`, `useTemplateRef`: https://vuejs.org/api/ and https://vuejs.org/api/sfc-script-setup.html. Checked 2026-12-08.
- npm registry, `vue` latest `3.5.47`, last 2.x `2.7.16`; `@vue/test-utils` latest `2.6.0`. Checked 2026-12-08.
- Vue 2 documentation for `$listeners`, `$scopedSlots`, `.sync` and filters: https://v2.vuejs.org/. Checked 2026-12-08.
- The project's installed `vue`, UI library and `vue-tsc` versions are authoritative.

## Reference map

| File | Load when |
|---|---|
| [Implementation guide](references/implementation.md) | Designing a contract, deciding props versus slots versus injection, checking version gates or planning an Options-to-Composition refactor |
| [Failure modes](references/failure-modes.md) | A model/emit mismatch, lost attributes, injection misuse, SSR hazard or accessibility regression needs a cause and recovery |
| [Sources](references/sources.md) | Verifying which Vue page or package version supports a component API |
