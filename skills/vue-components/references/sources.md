# Vue component sources

## When to load this reference

Load when checking which official page or package version supports a component API, or when recording dated evidence for a contract decision.

## Verified package versions

Checked against the public npm registry on **2026-12-08**. Re-check the project lockfile before advising.

| Package | Latest | Older line | Registry URL |
|---|---|---|---|
| `vue` | 3.5.47 | 2.7.16 (last 2.x, end-of-support) | https://registry.npmjs.org/vue/latest |
| `@vue/test-utils` | 2.6.0 | 1.3.6 (VTU v1 for Vue 2) | https://registry.npmjs.org/@vue/test-utils/latest |
| `vitest` | 5.1.2 | 4.1.12, 3.2.7 | https://registry.npmjs.org/vitest/latest |

## Official documentation

| Source | What it establishes | Version or date | URL |
|---|---|---|---|
| Vue, Component Basics | SFC structure, component registration, props, events, slots overview | Checked 2026-12-08 | https://vuejs.org/guide/essentials/component-basics.html |
| Vue, Props | Declaration forms, type-based props, `withDefaults`, boolean casting, validation, one-way flow | Checked 2026-12-08 | https://vuejs.org/guide/components/props.html |
| Vue, Component Events | `defineEmits`, runtime and type declarations, event validation, naming | Checked 2026-12-08 | https://vuejs.org/guide/components/events.html |
| Vue, Component v-model | `modelValue`, named models, modifiers, `defineModel` | Checked 2026-12-08 | https://vuejs.org/guide/components/v-model.html |
| Vue, Slots | Default, named, scoped slots, fallback content, dynamic slot names | Checked 2026-12-08 | https://vuejs.org/guide/components/slots.html |
| Vue, Fallthrough Attributes | Automatic inheritance, multiple roots, `inheritAttrs`, `$attrs` | Checked 2026-12-08 | https://vuejs.org/guide/components/attrs.html |
| Vue, Provide/inject | Symbol keys, defaults, reactivity, readonly, app-level provide | Checked 2026-12-08 | https://vuejs.org/guide/components/provide-inject.html |
| Vue, Async Components | `defineAsyncComponent`, loading/error/timeout, Suspense interaction | Checked 2026-12-08 | https://vuejs.org/guide/components/async.html |
| Vue, `<script setup>` | Compiler macros, top-level bindings, `defineExpose`, `useAttrs`, `useTemplateRef` | Checked 2026-12-08 | https://vuejs.org/api/sfc-script-setup.html |
| Vue, SFC CSS Features | Scoped styles, `:deep()`, CSS modules, `v-bind()` in CSS | Checked 2026-12-08 | https://vuejs.org/api/sfc-css-features.html |
| Vue, Security | `v-html` and XSS, attribute injection, URL injection | Checked 2026-12-08 | https://vuejs.org/guide/best-practices/security.html |
| Vue API index | `defineProps`, `defineEmits`, `defineModel`, `defineExpose`, `useAttrs`, `useTemplateRef`, `useId` | Checked 2026-12-08 | https://vuejs.org/api/ |
| Vue 2, Components Essentials | `props`, `$emit`, `v-model` with `value`/`input`, `.sync`, `$listeners`, `$scopedSlots` | Checked 2026-12-08 | https://v2.vuejs.org/v2/guide/components.html |

## Caveats

- Documentation shows the current release. A project on an older Vue minor may not have `defineModel`, `useTemplateRef`, `useId` or multiple roots.
- Vue 2 is end-of-support. Keep its guidance separate and verify support statements at v2.vuejs.org.
- `Suspense` and some async-component behavior have been experimental or version-sensitive. Confirm in the installed version.
- Vue Test Utils v1 and v2 are different APIs. Check which one the project installs.
- Type-based `defineProps` requires `lang="ts"` and a configured compiler; runtime declaration is still valid.

## How to record new evidence

Add a row with the exact URL, the version or documentation date, and the check date. Never cite a page you did not open.
