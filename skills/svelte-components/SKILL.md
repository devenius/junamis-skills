---
name: svelte-components
description: "Use when designing or changing the public API of a Svelte component: props and bindable props, children and snippets versus slots, callback props versus createEventDispatcher, DOM event attributes versus on:, bind: semantics, context for compound components, dynamic components, transitions, actions, styling, or accessibility. Covers both Svelte 5 runes/snippets and Svelte 3/4 legacy syntax, and treats props, snippets/slots and events as a versioned compatibility contract."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: svelte
  category: web-frontend
  kind: capability
---

# Svelte components

## Purpose and activation

Design Svelte component structure and contracts: `.svelte` anatomy, props and bindable props, snippets versus slots, events versus callback props, `bind:`, context, dynamic components, transitions, actions and composition. It owns the public API of a component for the detected syntax generation.

Activate when:

- designing a reusable component (for example a `Dialog` with a bindable `open` prop and named action snippets);
- converting a legacy component from slots and `createEventDispatcher` to snippets and callback props;
- fixing a `bind:value` that does not propagate from a child;
- composing compound components with context instead of prop drilling;
- reviewing a component's accessibility, SSR safety or public API before release.

## When not to use

- Reactivity semantics, stores, effects or update timing are the subject: use `svelte-reactivity`.
- Route `load`, form actions or SSR architecture are the subject: use the `sveltekit*` skills (planned).
- Test harness setup and assertions are the subject: use `svelte-testing`.
- Generic design-system, form, layout or feedback method belongs to `frontend` and `frontend-*`.
- The accessibility standard itself (WCAG criteria, screen-reader method) belongs to `frontend-accessibility`; this skill covers the Svelte wiring.
- Vendor-neutral state policy belongs to `state-management`.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Svelte version | From `package.json` and the lockfile. Runes mode changes the canonical API. |
| Syntax generation | Whether the component uses `$props`/snippets/callback props or `export let`/slots/`createEventDispatcher`. |
| Consumers | Every import of the component, and how it passes props, binds values, listens for events and provides content. |
| Conventions | Naming, file layout, TypeScript usage, styling approach, tokens and the nearest comparable component. |
| UI system | The existing component library and design tokens. Do not introduce a second one. |
| Rendering | SSR/prerender presence, because module-scope browser globals and unstable ids break it. |
| Accessibility | Existing patterns for labels, focus management, keyboard handlers and `aria-*` forwarding. |
| Acceptance | The observable behavior and the test that will prove it. |

## Workflow

1. **Discover.** Record the Svelte major and syntax mode, SvelteKit presence, UI library, styling approach, TypeScript setup and existing component conventions. Inspect the nearest comparable component and its consumers.
2. **Classify.** New component, API change, legacy-to-runes migration, bind/event bug or review. If the component is public, treat props, snippets/slots and events as a compatibility contract.
3. **Model the contract.** Define props (defaults, types, bindable), snippets/slots, events/callbacks and exposed methods before implementation. Decide which state the component owns.
4. **Choose composition.** Prefer props and snippets; use context only for genuine parent-child coordination; never mix event paradigms.
5. **Implement a vertical slice.** Include a real consumer, loading/empty/error states and keyboard behavior.
6. **Check SSR and identity.** Confirm no browser globals run during server render, keyed each blocks are stable, and client-only branches do not break hydration.
7. **Verify.** Run `svelte-check`, component tests for props/snippets/events, a keyboard check and a visual check at supported widths.
8. **Report.** State the contract, compatibility impact, evidence, unverified states and migration notes.

### Props

- **Runes:** `let { title, count = 0, ...rest } = $props();`. Type with a TypeScript annotation or `$props` generics where the project supports it. Required props have no default.
- **Legacy:** `export let title; export let count = 0;` plus `$$restProps` for the rest.
- Do not mix `export let` and `$props()` in one component. Choose the generation and convert the whole component.
- Keep the prop surface small. A boolean flag per consumer is a sign the component needs composition instead.

### Bindable props

- **Runes:** declare `let { value = $bindable('') } = $props();` so a parent may write `bind:value`.
- **Legacy:** `export let value = '';` already participates in `bind:` when the child assigns to the prop.
- Bindable props are for two-way values the child legitimately owns part of (inputs, open state). For a one-way action use a callback prop.
- Validate the value on the way in and out; `bind:` does not replace validation.
- Never mutate a non-bindable prop and expect the parent to see it.

### Snippets, children and slots

- **Runes:** `children` is a snippet prop; render it with `{@render children()}`. Define reusable fragments with `{#snippet name(params)}...{/snippet}` and render with `{@render name(...)}`.
- **Legacy:** `<slot />`, named `<slot name="actions" />` and `let:` scoped slots.
- Snippets are values: they can be passed as props, conditionally rendered and parameterized. Prefer a named snippet over a slot when the content needs data.
- Preserve fallback content during migration.

### Events

- **Runes:** callback props (`onclick`, `onOpenChange`) and DOM event attributes (`onclick={handler}`).
- **Legacy:** `createEventDispatcher()` with `on:click` listeners.
- DOM event attributes use the same names as HTML; `on:` directives remain supported but are legacy. Do not mix `on:click` and `onclick` in one component without understanding forwarding.
- Forwarding: spread props onto the element and forward the events that are part of the contract.

### Bindings

- Form bindings (`bind:value`, `bind:checked`, `bind:group`), component bindings and `bind:this` for element or component instances.
- `bind:` is two-way; a plain prop is one-way. Use the narrowest semantics that works.
- `bind:this` is for imperative needs (focus, measurement, third-party libraries). Prefer an action when it is a DOM side effect.

### Context

- `setContext(key, value)` in a parent; `getContext(key)` in descendants.
- Use a symbol or a unique object as the key, never a string that can collide.
- Context is not a global store: it is scoped to the component tree and per SSR request.
- Reactivity: destructuring a context object once loses later updates. Read the property at use time or pass a store/getter.

### Dynamic components, transitions and actions

- **Runes:** a component value is dynamic by default (`<Child />` or `{@const C = ...}<C />`); `<svelte:element this={tag}>` renders an element by name.
- **Legacy:** `<svelte:component this={Component}>`; deprecated in Svelte 5.
- Transitions (`transition:`, `in:`, `out:`) and animations (`animate:`) run on the client; guard SSR and honor `prefers-reduced-motion`. Do not leave focus inside a hidden element.
- Actions (`use:`) receive the node, an optional parameter and may return `{ update, destroy }`. Use an action for DOM side effects; use an effect for general reactive synchronization.

### Accessibility and styling

- Fix compiler a11y warnings instead of suppressing them. Use semantic elements, labels, keyboard handlers and focus management for overlays.
- Forward `aria-*` and rest props deliberately.
- Scoped styles are the default; `:global` is an escape hatch. Use CSS custom properties for tokens. Integrate with the existing UI library rather than mixing a second one.

## Correctness, security and operations

- **XSS:** `{@html}` inserts raw HTML. Never pass untrusted user content; sanitize at the trust boundary and prefer a rich-text renderer with a strict policy.
- **SSR:** no `window`/`document` in module or instance initialization; avoid random ids in markup; keep server and client output identical.
- **Identity:** key `{#each}` blocks over reorderable or stateful rows so focus and row state survive.
- **Compatibility:** renaming a prop, snippet or event is a breaking change. Deprecate, document and migrate consumers.
- **Bundle cost:** a component that imports a heavy library affects every consumer; consider a snippet or lazy boundary.

Version-dependent advice: `$props`, `$bindable`, snippets, callback props, event attributes, `<svelte:component>` deprecation and `mount`/`hydrate` are Svelte 5. `export let`, slots, `createEventDispatcher`, `on:` and `new Component()` are Svelte 3/4. Confirm the installed major first.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Paradigm mixing (`createEventDispatcher` and callback props, `on:click` and `onclick`) | Pick one paradigm for the component; convert consumers; test the contract |
| Bindable misuse (mutating a non-bindable prop, losing the binding through a wrapper) | Make the prop bindable or use a callback; pass the binding through each level; add a parent-child regression test |
| Snippet/slot drift (renamed parameters, removed fallback) | Deprecate the old name, keep fallback content, document and test both during migration |
| Context reactivity loss (destructured once) | Read at use time or expose a getter/store; use a symbol key |
| Each-block identity (unkeyed rows) | Add a stable key and test reordering with focus |
| Transition hazard (no reduced motion, focus left hidden) | Respect `prefers-reduced-motion`, move focus before hiding, test with animations disabled |
| SSR hazard (`window`, random ids) | Guard browser code, make ids deterministic, add an SSR smoke test |
| Suppressed a11y warning | Fix semantics or keyboard support; verify with a keyboard pass |
| Over-abstraction (flag-per-consumer) | Split into composed primitives or snippets |
| Blocked by unknown Svelte major, unknown API policy or a specialist accessibility requirement | Report `blocked` with the missing evidence and the smallest decision needed |

## Verification and completion criteria

```bash
pnpm exec svelte-check --tsconfig ./tsconfig.json
pnpm test            # component tests for props, snippets, events and bindings
pnpm build           # production build, including SSR if the app uses it
```

Add a keyboard check (tab order, focus on open/close), a visual check at supported widths and a consumer-level test. Complete when the contract is typed and documented, the discovered syntax generation is used consistently, SSR and accessibility are checked, tests cover the public behavior, and compatibility impact is recorded.

## Related first-party skills

- `svelte` — parent entry point.
- `svelte-reactivity` — runes/stores/effects used inside the component.
- `svelte-testing` — component contract tests and accessibility checks.
- `frontend-components`, `frontend-accessibility`, `frontend-feedback` and `frontend-forms` — generic component, accessibility and state UX method.
- `typescript` — typed props, generics and `svelte-check`.
- `state-management` — only when the component API exposes shared application state.
- `sveltekit-frontend` (planned) — layouts, pages and navigation around the component.

## External recommendations

None. `catalog/external-skills.yaml` lists no Svelte-specific external skill. Use official Svelte component documentation and the project's existing design system. First-party fallback: this capability, `svelte` and svelte.dev.

## Sources

- Svelte documentation: component fundamentals, props, snippets, events, bindings, context, transitions and actions. https://svelte.dev/docs/svelte/component-fundamentals (accessed 2026-12-08).
- Svelte releases: https://github.com/sveltejs/svelte/releases (accessed 2026-12-08).
- Exact versions and caveats are in [references/sources.md](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Contracts](references/contracts.md) | Defining or reviewing a component's props, snippets, events and bindable surface |
| [Implementation guide](references/implementation.md) | Migrating slots/events, checking SSR and identity, or writing the component checklist |
| [Failure modes](references/failure-modes.md) | A binding, snippet, context, transition or SSR failure needs a cause and recovery path |
| [Sources](references/sources.md) | Verifying which Svelte page or version supports a claim |
