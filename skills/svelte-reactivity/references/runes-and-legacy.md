# Runes and legacy reactivity

## When to load this reference

Load when choosing between Svelte 5 runes and Svelte 3/4 legacy syntax, or when migrating one to the other.

## Decision table

| Situation | Prefer | Reason |
|---|---|---|
| New component in a Svelte 5 project | Runes | Current idiom; deep state, explicit props, snippets |
| Existing legacy component with no other work | Legacy | Do not migrate as a side effect |
| Legacy component being substantially rewritten | Migrate fully to runes | Avoid a half-converted component |
| Shared module state | Store (either generation) | Auto-subscription and interop |
| Local component state | `$state` | Simpler and deeply reactive |
| Value computed from other state | `$derived` (runes) or `$:` (legacy) | Never an effect |
| External synchronization | `$effect` with cleanup (runes) or `afterUpdate` (legacy) | Effects are for side effects |
| Library that must run on Svelte 3/4 | Legacy | Compatibility constraint |

## Runes reference

| Rune | Purpose | Caveat |
|---|---|---|
| `$state` | Deeply reactive mutable state | Proxy: identity and serialization differ from plain objects |
| `$state.raw` | Shallow reactive state | Reassign to update; good for large immutable data |
| `$state.snapshot` | Plain copy of reactive state | Use at API/serialization boundaries |
| `$derived` | Computed value | No side effects; no writes |
| `$derived.by` | Multi-statement derivation | Same rules as `$derived` |
| `$effect` | Post-DOM side effect | Return cleanup; do not compute state |
| `$effect.pre` | Pre-DOM side effect | For measurement before paint |
| `$effect.root` | Detached effect scope | You own cleanup |
| `$props` | Component props | Cannot combine with `export let` in one component |
| `$bindable` | Two-way prop | Parent must use `bind:` |
| `$inspect` | Development logging | Not for production logic |
| `untrack` | Read without dependency | Use sparingly and document why |

Runes work in component top-level scope and in `.svelte.js`/`.svelte.ts` modules. They do not work inside plain functions in arbitrary files.

## Legacy reference

- `let` declarations are reactive in templates when reassigned.
- `$:` runs after the script body, ordered by dependency, and re-runs when referenced top-level variables change. It is disabled inside functions.
- Stores auto-subscribe with `$store` at component top level.
- `beforeUpdate` runs before DOM update; `afterUpdate` after. `onMount` and `onDestroy` cover the common cases.

## Migration recipe: `$:` to runes

1. Classify each `$:` statement: pure derivation or side effect.
2. Pure derivation → `$derived(expr)` or `$derived.by(() => { ... })`.
3. Side effect → `$effect(() => { ... })` with cleanup. If it writes state read elsewhere, reconsider.
4. A `$:` that assigns to a variable read by another `$:` is a derived chain: convert in dependency order.
5. `export let` → `$props()`; keep the same names and defaults.
6. Pin behavior with a test before and after. Compare rendered output and timing-sensitive assertions.
7. Remove the old statements only after parity is proven.

## Anti-patterns

- `$effect` that sets a variable also used by `$derived`.
- `$derived` that calls a function with side effects or writes state.
- `$state` holding a value that is really derived.
- A store for local component state.
- `$:` used as an event handler or for ordering-dependent initialization.
