# Component failure modes

## When to load this reference

Load when a component is unusable by keyboard, mistyped, visually inconsistent, hard to extend, or duplicated across the codebase. Use the symptom to find the mechanism, then apply the smallest fix at the right layer.

## Diagnosis table

| Symptom | Likely cause | Recovery |
|---|---|---|
| Clicking works, keyboard does not | `div`/`span` with a click handler and no role, tabindex or key handling | Replace with `button` or `a`; restore focus styles and native behavior |
| Screen reader announces nothing useful | Missing label, icon-only control, or a role that contradicts behavior | Add a visible label or `aria-label`; align the role with what the element does |
| Placeholder disappears and the field becomes nameless | Placeholder used as the label | Add a persistent `<label>`; keep placeholder as an example only |
| Focus ring is invisible | Outline removed globally or overridden by a component style | Restore `:focus-visible` with sufficient contrast |
| Boolean props multiply (`isPrimary`, `isSecondary`, `isTertiary`) | Variants were added one flag at a time | Collapse to a closed `variant`/`size` set; reject invalid combinations |
| Controlled input cannot be typed in | `value` never changes through the handler, or a duplicate internal state wins | Render from the prop; remove the second copy; verify typing, paste and autofill |
| Disabled control is unreachable or unexplained | Native `disabled` chosen without considering discovery | Choose native disabled or focusable `aria-disabled`; document why |
| Two component libraries disagree | A second library was added for one control | Stop; wrap or extend the existing library; do not duplicate primitives |
| Library update breaks styling | Internal class names or DOM structure were overridden | Use supported slots, tokens and variants; fork only with an owner and upgrade plan |
| Random or duplicated ids | Ids generated from randomness or a module counter during render | Use the framework's stable id utility; verify SSR markup |
| Loading hides the control or allows double submit | Loading replaced content and no submission guard exists | Keep dimensions stable, announce status, block repeated actions |
| Long translation clips or overlaps | Fixed width or height, or text forced to one line | Allow wrapping and min/max sizing; test RTL and zoom |
| A one-off element became a generic abstraction | Configuration was added for hypothetical consumers | Return to the real consumers; delete unused props and variants |
| Component fetches data and renders a page | Feature logic placed in a primitive | Move data and product rules to the feature layer; keep the primitive presentational |

## Contract and API failures

| Failure | Why it hurts | Fix |
|---|---|---|
| Raw DOM event leaked as the public API | Consumers decode internals and break on refactors | Emit the value or intent plus an optional event |
| `export *` barrel | Every helper becomes public; bundle edges multiply | Export an explicit list of components, types and hooks |
| Prop names encode one product | The primitive cannot be reused; copy drifts | Use neutral names; move product copy to the feature |
| Default `type` missing on a component button | It submits the enclosing form | In the component API, default to `type="button"`; require an explicit submit choice |
| Boolean explosion | Impossible states and a large test matrix | Closed variant set with token mapping |
| Silent prop removal | Consumers break in a patch release | Deprecate with a warning and a migration note |
| Polymorphic `as` without constraints | A link can submit; refs and types break | Document semantics per allowed element, or choose the element in the consumer |

## Accessibility recovery

1. Start from the native element. A `button` for actions, an `a` for navigation, `input`/`select`/`textarea` for fields, `dialog` for modals where supported.
2. Add ARIA only to fill a real semantic gap. Do not recreate a native control with roles and key handlers.
3. Connect label, hint and error by id; verify the accessible name in the tree.
4. Restore visible focus and a logical tab order. Check that overlays move focus in and return it on close.
5. Test with keyboard alone first, then with a screen reader or the project's accessibility tooling.
6. If the environment cannot verify assistive technology, report the gap instead of claiming accessibility.

## State and rendering recovery

- **Hydration mismatch from ids.** Replace generated ids with the framework utility; check server and client markup.
- **Loading state jumps.** Reserve space, keep the control mounted, announce with a status region.
- **Invalid state not announced.** Add `aria-invalid` and associate the error text; do not rely on color.
- **Stale selection after data change.** Derive selection validity from current data; clear or clamp when the source changes.
- **Uncontrolled reset not reflected.** Reset the form or key the component intentionally; do not copy the default into state and forget it.
- **Disabled submit blocks validation feedback.** Validate before disabling, or keep the control focusable and explain the block.

## Library and design-system failures

| Situation | Safe move |
|---|---|
| Existing library covers 80% of the need | Wrap it, expose the project's contract, and map tokens |
| Library lacks a required behavior | Add a wrapper with tests; do not fork casually |
| Two libraries render the same primitive | Choose one owner; migrate consumers in slices |
| Upstream update conflicts with overrides | Remove internal overrides; use supported extension points |
| Copied component drifted from upstream | Record the source and version; re-sync or take ownership explicitly |

## Over-composition

A component that accepts twelve props, three render props and a polymorphic element is not flexible; it is a second framework. Return to the contract: purpose, inputs, outputs, variants, states, slots. If a prop exists for one consumer, keep it in that consumer. Prefer duplication of a small piece over a generic abstraction that no one can safely change.

## Stop conditions and reporting

Report `blocked` when:

- the framework or component library version cannot be established;
- the defect requires a browser or assistive technology that is unavailable;
- the fix requires changing a published API with consumers outside the repository;
- a third-party component cannot be inspected and its behavior is the cause;
- the reproduction needs production data or credentials.

State what was tried, the exact missing evidence, the smallest decision needed, and what remains unverified. Do not present a code change as an accessibility pass without a keyboard or tree check.

## Sources

- W3C, *WAI-ARIA 1.2*, W3C Recommendation 6 June 2023. <https://www.w3.org/TR/wai-aria-1.2/>
- W3C, *ARIA in HTML*, W3C Recommendation 11 August 2026. <https://www.w3.org/TR/html-aria/>
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024. <https://www.w3.org/TR/WCAG22/>
- MDN, *The dialog element*, last modified 2026-11-10. <https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog>
- MDN, *Constraint validation*, last modified 2026-10-14. <https://developer.mozilla.org/en-US/docs/Web/HTML/Constraint_validation>
- WHATWG, *HTML Living Standard*, accessed 2026-12-07. <https://html.spec.whatwg.org/>
