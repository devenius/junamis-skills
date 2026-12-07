# React component failure modes

## When to load this reference

Load when a component loses state or focus, diverges from its prop, returns `undefined` from context, crosses a server/client boundary, breaks accessibility, or needs a safe public-API recovery.

## Prop and state divergence

| Symptom | Cause | Recovery |
|---|---|---|
| Input ignores later `value` changes | Prop copied into `useState` on mount | Remove the copy; render `value` directly or make the component explicitly uncontrolled |
| Input resets while typing | Parent recreates the component type, changes its key, or remounts on each render | Move the type outside render, stabilize the key, and lift or memoize only the necessary value |
| Controlled input is read-only but looks editable | `value` passed without `onChange` | Add the handler or reject the usage in development; document the mode |
| Switching between controlled and uncontrolled warns and loses input | Mode chosen from changing prop presence | Decide the mode once, document precedence, and test mixed usage |
| Form submits `undefined` | Wrapper dropped `name`, or the field is outside the form | Preserve native attributes and verify `FormData` |
| Validation state disagrees with the schema | A second validation copy lives in component state | Use the schema/form library as the source of truth; derive display state |

## Identity and keys

- **Index key on reorder.** Row state follows the position, not the item. Use a stable id and test reorder, insert and delete.
- **Key changes every render.** `key={Math.random()}` or a new object remounts the subtree and destroys focus and input. Use a stable value.
- **Component defined inside render.** The new function type remounts children. Move it outside or pass a stable component reference.
- **Conditional wrapper.** Inserting a wrapper element changes the parent type and can reset the subtree. Keep the tree shape stable or accept the reset deliberately.
- **Key used to reset everything.** `key={record.id}` on a large form is valid when a full reset is intended; it is wrong when only one field should reset.

## Composition and context

| Symptom | Cause | Recovery |
|---|---|---|
| Subcomponent renders `undefined` or crashes | Context used without its provider | Throw a clear error, document required structure, or provide a safe default |
| Compound API only works in one order | Hidden ordering requirement | Enforce and document it, or make order irrelevant |
| Polymorphic `as` loses semantics or types | Unconstrained element replacement | Constrain allowed elements, preserve refs and props, and test the rendered role |
| Consumers cannot customize one region | API too closed | Add a named slot or render prop rather than many booleans |
| Props leak to the DOM | `...rest` spread onto an element that does not accept them | Destructure known props, forward only valid DOM attributes, and check console warnings |
| Context value changes on every render | New object created in provider | Stabilize or split context; see `react-state` |

## Boundary and security failures

- **Non-serializable prop.** A function other than a Server Function, a non-plain class instance, a null-prototype object or a non-global symbol passed from a server component to a client component fails at the boundary. `Date`, `Map`, `Set`, typed arrays and Promises are serializable under RSC where the framework enables it; verify the version. Pass plain data.
- **Server-only import in a client module.** The build or runtime fails, or secrets leak. Move the import to a server module and pass a DTO.
- **Internal fields exposed.** Passing a database row to a client component leaks fields even when the UI hides them. Select the public shape.
- **Authorization in the UI.** Hiding a button is not access control. Enforce the action on the server and test a forbidden request.
- **Raw HTML.** `dangerouslySetInnerHTML` with user content is an XSS sink. Stop, sanitize with an allowlist at the trust boundary, or render structured content. Add a marker-based regression test.
- **Unsafe URL.** A user-provided `javascript:` URL in `href` or `src` executes. Validate the scheme with an allowlist.
- **Secrets in props or HTML.** Tokens and internal URLs must not be serialized into client props or markup.

## Accessibility failures

| Failure | Recovery |
|---|---|
| `div` used as a button | Use `<button>`; restore role, tabIndex, Enter/Space and disabled semantics |
| Label not associated | Use `htmlFor`/`id` or wrap the input; generate unique ids with `useId` |
| Icon-only button has no name | Add visible text or `aria-label`; do not rely on a tooltip alone |
| Focus escapes or is lost in a dialog | Move focus in, contain it where required, restore on close, close on Escape |
| `aria-hidden` on a focusable element | Remove it or remove the element from the tab order |
| Keyboard event swallowed by a wrapper | Stop handling keys the child needs; document and test nested controls |
| Error not announced | Connect the message with `aria-describedby`; use a live region for async errors |
| Reduced motion ignored | Respect `prefers-reduced-motion`; keep the component usable without animation |

Use `frontend-accessibility` for the conformance method. React wiring must not defeat native semantics.

## Public API breakage

- Renaming a prop without a deprecation path breaks consumers silently in JavaScript and loudly in TypeScript.
- Changing a default changes behavior for every caller that omitted the prop.
- Changing rendered DOM can break consumer selectors, visual tests and analytics.
- Removing an export breaks deep imports.

Recovery: restore the old behavior, add the new behavior alongside it, deprecate the old form with types and docs, warn once in development, migrate first-party consumers, add tests for both forms, and remove only in a major release with a changelog entry and codemod or migration note.

## Premature abstraction and overreach

- A generic component built for one consumer accumulates flags and becomes harder to use than the original markup.
- A compound API adds context, provider errors and typing cost without removing duplication.
- A polymorphic API promises flexibility but loses semantics and inference.
- A virtualized or memoized component adds complexity before measurement.

Recovery: inline the abstraction, keep the smallest API that serves the real consumers, and only generalize when a second concrete use case exists.

## Stop conditions

Report `blocked` when:

- the React major is unknown where ref or `defaultProps` behavior differs;
- the design-system contract or token source is unknown;
- a public API change has no owner-approved compatibility decision;
- the component depends on production-only data or credentials;
- an accessibility requirement needs a specialist decision beyond the component wiring.

State the missing evidence, the exact decision needed and what remains unverified.

## Sources

- React documentation, "Passing Props to a Component", "Keeping Components Pure", "Rendering Lists", "Manipulating the DOM with Refs" and "React DOM Components", accessed 2026-12-07.
- React reference, `forwardRef`, `useId`, `useImperativeHandle` and `useActionState`, accessed 2026-12-07.
- React 19 Upgrade Guide (2024-04-25) and React 19.3 release (2026-09-09), accessed 2026-12-07.
