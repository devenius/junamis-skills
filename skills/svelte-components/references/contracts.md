# Svelte component contracts

## When to load this reference

Load when defining, reviewing or versioning a component's public surface: props, bindable props, snippets/slots, events/callbacks and exposed methods.

## Contract worksheet

For the component under design, write down:

| Element | Definition | Runes form | Legacy form |
|---|---|---|---|
| Props | Name, type, default, required | `let { x = 1 } = $props()` | `export let x = 1` |
| Bindable | Which props the parent may bind | `$bindable()` | `export let` + `bind:` |
| Children | Default content | `children` snippet + `{@render children()}` | `<slot />` |
| Named content | Parameterized fragments | `{#snippet}` / `{@render}` | `<slot name>` / `let:` |
| Events | What the component emits | Callback props | `createEventDispatcher` |
| DOM events | Forwarded native events | Event attributes | `on:` forwarding |
| Exposed methods | Imperative API | `export function focus()` + `bind:this` | same |
| Owned state | What the component controls | `$state` / stores | `let` / stores |

## Rules

1. **One paradigm per component.** Do not expose both a dispatcher event and a callback prop for the same action.
2. **Bindable means shared ownership.** Use it for values the child mutates legitimately (input value, open state). Use a callback for commands.
3. **Snippets are values.** Prefer passing a snippet over a slot when the content needs parameters or conditional rendering.
4. **Fallbacks survive migration.** Keep default content while consumers move from slots to snippets.
5. **Semver applies to the contract.** Renaming a prop, changing a snippet parameter or removing an event is breaking. Deprecate first.
6. **Context is coordination, not configuration.** Use it for parent-child registration (tabs, list items, fields), not for values that should be explicit props.
7. **Rest props are deliberate.** Forward `...rest` and `aria-*` to the underlying element when the component wraps a native control.

## Review checklist

- Is the contract typed and documented?
- Does every prop have a default or a required marker?
- Can the same outcome be expressed with fewer props by using a snippet?
- Are bindable props validated on input and output?
- Are events/callbacks named consistently and documented with payload types?
- Does the component render correctly on the server with no browser globals?
- Are keyed each blocks used wherever rows are reorderable?
- Do overlays move focus in and restore it on close, and respect reduced motion?
- Is there a consumer test for each public behavior?
- Is the compatibility impact (major/minor/patch) stated?
