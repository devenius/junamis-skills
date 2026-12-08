# Vue component implementation guide

## When to load this reference

Load when designing a component contract, choosing between props, slots and injection, checking a version-gated macro, planning an Options API to `<script setup>` refactor, or reviewing a component before it becomes public.

## Contract checklist

Write this before the template:

```text
Component:            <name>
Vue major/minor:      <installed>
Public or internal:   <policy>
Props:                <name, type, required, default, validator, notes>
Models:               <prop + event + modifiers>
Emits:                <name, payload, when>
Slots:                <name, slot props, fallback>
Exposed methods:      <name, purpose>
Injected/provided:    <Symbol key, shape, readonly?>
Attrs policy:         <automatic | explicit forwarding target>
States:               <loading, empty, error, disabled, unauthorized>
SSR:                  <rendered on server? browser APIs?>
```

A contract that cannot be written in this form is not ready to implement.

## Props, slots or provide/inject

| Need | Prefer | Why |
|---|---|---|
| Data or configuration for one component | Props | Explicit, typed and easy to test |
| Consumer-controlled markup or per-item rendering | Slots with slot props | Keeps structure in the consumer while the component owns behavior |
| A deep, stable dependency used by many descendants | provide/inject with a Symbol | Avoids prop drilling through unrelated layers |
| Application-wide state | Pinia/Vuex or the existing store | Injection is not a store; see `vue-routing-state` |
| Variant styling | A variant prop or class convention | Avoid a boolean per visual state |
| Imperative action (focus, open, validate) | Exposed method, used sparingly | Prefer an event or prop when declarative behavior is enough |

Rules of thumb:

- Props down, events up. Slots for structure. Injection for ambient context (theme, form field, i18n, table row).
- One component should have one reason to change. If props, slots and injection all configure the same thing, simplify.
- A boolean prop multiplies states. Past three, consider a variant union or slots.

## Version gates

Confirm the installed version before using any row. This is a register, not a claim that the project has the feature.

| Feature | Gate | Vue 2 fallback |
|---|---|---|
| `<script setup>` | Vue 3.2+ | Plain `setup()` with the composition plugin, or Options API |
| `defineModel` | Vue 3.4+ (stable) | `modelValue` prop plus `update:modelValue` emit, or `value`/`input` in Vue 2 |
| `defineOptions` | Vue 3.3+ | A second `<script>` block |
| `withDefaults` | Vue 3.2+ with type-based props (confirm the installed minor) | Factory defaults in the `props` option |
| `defineExpose` | Vue 3.2+ | Instance methods are reachable; document instead |
| `useTemplateRef` | Vue 3.5+ | A ref with a matching variable name |
| `useId` | Vue 3.5+ | An explicitly passed id or a scoped counter with hydration care |
| Multiple root nodes | Vue 3 | Single root; explicit attribute forwarding |
| `$attrs` contains listeners | Vue 3 | Vue 2 separates `$listeners` |
| `emits` option | Vue 3 | Document events; no validation option |
| `.sync` modifier | Vue 2 | `v-model:name` in Vue 3 |
| `v-bind()` in `<style>` | Vue 3.2+ | CSS variables set inline |
| Suspense | Vue 3, version-sensitive | Loading state managed manually |

## SFC anatomy

- Block order: follow the repository. A common order is `<script setup>`, `<template>`, `<style>`; some style guides put the template first.
- `<script setup lang="ts">` compiles to a `setup()` function. It cannot contain a default export.
- A normal `<script>` block may coexist for `export default` options that macros do not cover (`inheritAttrs` in older versions, named exports).
- `<style scoped>` isolates selectors but does not protect against global resets or deep-child styling. Use `:deep()` deliberately.
- CSS modules and `v-bind()` are alternatives; do not mix styling systems in one component without a reason.
- Keep templates small. A template that branches on five booleans should be split or driven by a state machine.

## v-model shapes

Vue 3:

```vue
<!-- Default model -->
<Child v-model="email" />
<!-- prop: modelValue, event: update:modelValue -->

<!-- Named model -->
<Child v-model:first-name="first" v-model:last-name="last" />

<!-- Modifiers -->
<Child v-model.trim="name" />
```

- The child declares the prop and emits `update:<modelName>`; a `v-model:name` modifier arrives in a `nameModifiers` prop.
- `defineModel('name')` is sugar for that pair and is version-gated.
- Vue 2 default `v-model` uses `value` and `input`; `.sync` provides the named-model equivalent.
- Decide whether the model updates on input, change or commit, and test that contract.

## Attribute forwarding

- Single root: attributes fall through automatically.
- Multiple roots: automatic fallthrough stops. Set `inheritAttrs: false` and bind explicitly, or accept that `class` and `aria-*` are lost.
- Bind `$attrs` to the element that owns the behavior, not to a wrapper `div`.
- Consumer `class` should merge, not replace. Test with a class from outside.
- Event listeners in `$attrs` can fire on the wrong element; forward selectively for security-relevant controls.

## provide/inject pattern

```ts
// keys.ts
export const TableKey = Symbol('table') as InjectionKey<TableApi>;

// provider (setup)
provide(TableKey, readonly(api));

// consumer (setup)
const table = inject(TableKey, defaultTableApi);
```

- Keep the key in one module and type it.
- Provide `readonly` state plus explicit actions instead of a mutable bag.
- Do not destructure the injected object; that breaks reactivity.
- Define behavior when the provider is missing (throw in development, fallback in a library).

## Async component pattern

```ts
const Editor = defineAsyncComponent({
  loader: () => import('./Editor.vue'),
  loadingComponent: EditorSkeleton,
  errorComponent: EditorError,
  delay: 200,
  timeout: 10000,
});
```

- Always provide error and timeout handling.
- A retry should reset the loader, not render a permanently failed chunk.
- Chunk-load failures after deployment are common: offer a reload or fallback route.
- Do not split a critical first-paint component without measuring.

## SSR-safe component checklist

- No `window`, `document`, `localStorage` or media queries in `setup`.
- Stable ids: pass from parent, use the framework's id helper if available, or render ids only on the client with a hydration-safe placeholder.
- No `Date.now()`, `Math.random()` or locale formatting in the first render unless serialized.
- Async data is resolved before render or explicitly rendered as a loading state that matches on hydration.
- Third-party widgets that touch `document` are loaded in `onMounted` or wrapped in a client-only component.

## Options API to `<script setup>` refactor

1. Inventory the public contract: props, emits, slots, exposed methods, lifecycle, mixins, filters and template refs to this component.
2. Convert mixins to composables only after listing what state each injects; watch for name collisions and implicit lifecycle order.
3. Move props/emits to `defineProps`/`defineEmits` with the same names and defaults.
4. Preserve slot names and slot props exactly.
5. Replace `this.$refs` with template refs; replace `this.$emit` with the declared emit.
6. Keep behavior tests green at each step; do not convert and redesign in one commit.
7. Check `this.$attrs`, `$listeners` and `$scopedSlots` equivalents on the target version.
8. Record what changed in the public API and update consumers and stories.

## Review criteria

- Contract is documented and implemented consistently.
- No prop mutation, no undeclared emits.
- Attributes reach the right element.
- Injection is typed, symbol-keyed and reactive.
- Async states are complete.
- SSR is safe.
- Accessibility is preserved.
- Version gates are respected.
- Tests cover props, emits, slots, attrs and one keyboard path.
