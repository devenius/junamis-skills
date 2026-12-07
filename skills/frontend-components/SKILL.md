---
name: frontend-components
description: "Use when designing, building or reviewing reusable frontend components: composition and slots, variants, prop or event contracts, controlled and uncontrolled inputs, compound widgets, or component-library primitives. Covers semantic markup, keyboard behavior, labels, loading and disabled states without depending on one framework."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend components

## Purpose and activation

Deliver a component with a contract another developer can use correctly without reading its internals: a clear responsibility, explicit inputs and outputs, predictable variants and states, semantic markup, keyboard behavior and tests that exercise the public interface. The component should fit the project's existing primitives and tokens rather than introducing a parallel system.

Activate when:

- a button, input, select, dialog, menu, tabs, table or other reusable primitive is being created or changed;
- variants, sizes, tones or density are multiplying and the API needs structure;
- a component must support controlled and uncontrolled use, slots/children, or compound composition;
- an existing component library is being wrapped, extended, replaced or reviewed;
- a component behaves differently across keyboard, screen reader, loading or error states.

## When not to use

- Page-level grid, breakpoints or overflow: use `frontend-layout`.
- Form workflow, validation rules, submission and error summaries: use `frontend-forms`; this skill covers the input contract only.
- Design tokens, visual language and interaction design: use `ui-ux-design` (planned).
- Application-wide module boundaries and dependency direction: use `frontend-architecture`.
- Data fetching, caching and cache invalidation: use `frontend-data-fetching`.
- Framework-specific reactivity, lifecycle or compiler behavior: load the matching framework skill after settling the contract.
- A one-off element used once with no reuse: write the markup in place; do not invent a generic abstraction.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Framework and version | Component model, prop/event syntax, slot/children mechanism, ref forwarding, SSR support. |
| Existing primitives | Component library, version, ownership, styling hooks, whether components are imported or copied into the repository. |
| Styling system | Tokens, utility classes, CSS modules, CSS-in-JS, variants helper, theme and dark-mode strategy. |
| Type system | TypeScript or equivalent, strictness, generic component patterns, exported types. |
| Accessibility baseline | Supported browsers and assistive technology, existing keyboard patterns, focus styles, test tooling. |
| ID and ref utilities | Framework-provided stable ID generation, ref merging, portal and focus-management helpers. |
| Content constraints | Locale expansion, RTL, long labels, user-generated text, number and date formats. |
| Test stack | Component test runner, DOM environment, user-event utilities, accessibility scanner, visual regression. |
| Conventions | File naming, folder placement, export style, documentation format, deprecation policy. |
| Acceptance | The exact states and interactions the component must support, and where it will be used. |

Inspect at least one existing component end to end before adding a new pattern. Follow its conventions unless they are unsafe.

## Workflow

1. **Classify the component.** A primitive (button, input) owns semantics and interaction. A pattern (dialog, combobox, menu) owns a keyboard model. A feature component (invoice summary) owns product data and composition. Put it at the right layer; do not make a primitive fetch data.
2. **Inventory before building.** Search for an existing primitive, wrapper or design-system export. Reuse or extend it. Do not add a second library for the same role.
3. **Write the contract first.** Name purpose, anatomy, inputs, outputs, defaults, variants, states, slots, accessibility behavior, responsive behavior and exclusions. If the contract needs a paragraph per prop, the component is doing too much.
4. **Start from the native element.** Use `button` for actions, `a` for navigation, `input`/`select`/`textarea` for fields, `dialog` for modal dialogs where supported. Add ARIA only to fill a real semantic gap.
5. **Model variants explicitly.** Prefer a small closed set such as `variant` and `size` over independent booleans. Reject impossible combinations at the type or runtime boundary. Map variants to tokens, not raw colors.
6. **Separate state from appearance.** Hover, focus, active, selected, disabled, readonly, loading, invalid and empty are distinct. Define which are visual, which are semantic, and which change behavior.
7. **Support one source of truth.** A controlled component receives its value and change callback from the parent. An uncontrolled component owns a default value internally. Do not switch modes after mount or keep two competing copies.
8. **Design composition.** Prefer children/slots for content, compound subcomponents for related structure, and explicit props for simple configuration. Treat polymorphic `as`/`asChild` APIs as advanced: they complicate refs, semantics and types.
9. **Wire accessibility.** Connect labels, hints and errors by ID; preserve visible focus; expose loading and disabled states; give icon-only controls a name; keep decorative icons out of the accessibility tree.
10. **Document and test.** Add usage examples for each variant and state, then test through roles, names and keyboard interaction rather than internal class names.

### Contract checklist

| Contract area | Rule | Common failure |
|---|---|---|
| Purpose | One sentence; one reason to change. | A "card" that also fetches, formats and routes. |
| Inputs | Explicit names, types, defaults and required/optional status. | Boolean explosion (`isPrimary`, `isSecondary`, `isTertiary`). |
| Events | Name the user intent and payload, not the DOM event only. | Callback leaks a raw event consumers must decode. |
| Slots | Document order, allowed content and fallback. | Layout collapses when optional content is absent. |
| States | Enumerate idle, hover, focus, active, selected, disabled, readonly, loading, invalid, empty. | Loading only changes color; no announcement or double-submit guard. |
| Accessibility | Role, name, description, keyboard keys, focus order. | A clickable `div` with no role or key handling. |
| Responsive | How it behaves when narrow, zoomed, translated or in RTL. | Fixed width clips a longer locale. |
| SSR | Deterministic first render and stable IDs. | Random IDs or `window` access during render. |

### Controlled and uncontrolled inputs

- Controlled: `value` plus a change handler; the parent owns updates. Use when validation, formatting, dependent fields or submission state must react immediately.
- Uncontrolled: `defaultValue` or a form-library registration; the DOM or form owns the value. Use for simple forms and progressive enhancement.
- Never mix both silently. If both are accepted, document precedence and warn in development.
- A controlled input without a working change handler is read-only in practice. Verify typing, paste, autofill, composition/IME and programmatic reset.
- Preserve cursor and selection when formatting; do not rewrite the value on every keystroke without care.

### Composition patterns

- **Children/slots** for arbitrary content and layout.
- **Compound components** (`Tabs`, `Tabs.List`, `Tabs.Panel`) when parts share state and keyboard behavior.
- **Headless behavior plus a styled skin** when the same interaction needs several visual treatments.
- **Render props or scoped slots** only when the consumer must control rendering and a simpler slot cannot express it.
- **Polymorphic `as`** only with a documented semantic constraint; a button rendered as a link must still navigate, not submit.

## Correctness, security and performance

**Correctness**

- Native `<button>` defaults to `type="submit"` inside a form; set `type="button"` explicitly for non-submit buttons. A component library may choose `button` as its own default, so verify the value it renders.
- Disabled native controls are removed from the tab order and do not submit. If users must discover the control, use `aria-disabled` and block the action while keeping it focusable.
- `aria-busy` communicates an update in progress; it does not replace a visible status or prevent repeated submission.
- IDs used by `label`, `aria-describedby` and `aria-labelledby` must be unique and stable across server and client renders.
- Preserve native semantics: a link navigates, a button acts, a checkbox toggles. Do not assign a role that contradicts behavior.

**Security**

- Render untrusted text as text. Do not pass user content into raw HTML sinks without a maintained sanitizer and an allowlist.
- Validate URL-valued props (`href`, `src`, `action`) against allowed schemes; reject `javascript:` and unexpected `data:` URLs.
- Do not spread arbitrary props onto DOM nodes when they can override event handlers, `href`, `src` or `style` unexpectedly.
- Component examples and tests must not contain real credentials or personal data.

**Performance**

- Keep primitives small and free of heavy dependencies; a button should not pull in a date library.
- Avoid creating new object/array/function identities every render when they are passed to memoized children; measure before optimizing.
- Virtualize only long lists that profiling shows are a problem. Virtualization changes accessibility and find-in-page behavior.
- Watch context or global-store subscriptions: a component that re-renders on every keystroke will multiply across a form.

**Maintainability**

- Export the public contract and keep internals private. Avoid a wildcard barrel that exposes every helper.
- Deprecate props with a warning and a migration note; do not remove them silently in a patch.
- One component per file unless the project groups tiny related parts.
- Document the keyboard model next to the component, not only in a design document.

Version-dependent advice: slot syntax, ref forwarding, ID generation, portal behavior and native dialog support vary by framework and browser version. Verify the installed version and support matrix.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Clickable `div` or `span` | Replace with `button` or `a`; restore keyboard behavior and focus styles. |
| Placeholder used as label | Add a persistent visible label and connect it by ID; keep placeholder as an example only. |
| Removed focus outline | Restore a visible `:focus-visible` style with sufficient contrast. |
| Boolean variant explosion | Collapse to a closed `variant`/`size` model; reject invalid combinations. |
| Controlled input cannot be typed in | Check that `value` changes through the handler; remove duplicate internal state. |
| Disabled control unreachable | Decide between native `disabled` and focusable `aria-disabled`; document the choice. |
| Mixing two component libraries | Stop, choose the project's existing library, and wrap rather than duplicate. |
| Overriding library internals | Use supported slots, tokens and variants; fork only with an owner and upgrade plan. |
| Random or duplicated IDs | Use the framework's stable ID utility and verify SSR output. |
| Loading state hides the control | Keep dimensions stable, announce status and prevent double submission. |

When a component cannot be verified with a keyboard or assistive technology in the current environment, report that gap instead of claiming accessibility.

## Verification and completion criteria

Complete when:

- every documented variant and state renders with the expected semantics;
- the component is operable by keyboard alone, with visible focus and a correct tab order;
- accessible name, role, description and error association are correct in the accessibility tree;
- controlled and uncontrolled modes both work, including paste, autofill and reset where applicable;
- narrow width, long translated text and RTL do not clip or overlap content;
- component tests query by role and name; an automated accessibility scan reports no new violations, with manual checks for behavior a scanner cannot see;
- type-check, lint and the component test command pass, or failures are shown to predate the change.

Report the exact commands, the states exercised, and any browser or assistive-technology gap.

## Related first-party skills

Load only what the task needs.

- `frontend`: cross-cutting interface rules and capability selection.
- `frontend-layout`: responsive container, spacing and overflow behavior around the component.
- `frontend-accessibility`: keyboard model, focus management and assistive-technology verification.
- `frontend-forms`: validation, submission and error-summary behavior.
- `frontend-architecture`: where primitives, patterns and feature components live.
- `ui-ux-design` (planned): visual variants, tokens and interaction intent.
- `testing` (planned) and `testing-visual` (planned): test strategy and visual regression.
- `react`: framework-specific component mechanics. `vue`, `angular`, `svelte` and `solidjs` (planned): the same concerns for those frameworks.
- `security`: XSS, URL handling and sanitization beyond component defaults.

## External recommendations

- `shadcn-official` — upstream `shadcn-ui/ui`, selector `shadcn`, MIT. Conditional: use when the project already uses shadcn/ui or explicitly chooses it, and follow the repository's copied-component model. It is optional, disabled by default and never bundled. First-party fallback: the contract, composition and accessibility workflow in this skill.

## Sources

- W3C, *WAI-ARIA 1.2*, W3C Recommendation 6 June 2023; *ARIA in HTML*, W3C Recommendation 11 August 2026. Accessed 2026-12-07.
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07. Used for keyboard patterns, not as a mandate to add ARIA.
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024; WAI, *Quick Reference*, updated 22 September 2025. Accessed 2026-12-07.
- MDN, *Constraint validation*, last modified 2026-10-14; *The dialog element*, last modified 2026-11-10. Accessed 2026-12-07.
- MDN, *Structuring content with HTML*, last modified 2026-11-30. Accessed 2026-12-07.
- WHATWG, *HTML Living Standard*, accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Contracts and composition](references/contracts-and-composition.md) | Designing a component API, variants, slots or compound structure |
| [State and accessibility wiring](references/state-and-accessibility.md) | Controlled inputs, labels, IDs, focus, disabled/loading states and announcements |
| [Failure modes](references/failure-modes.md) | A component is unusable by keyboard, mistyped, visually inconsistent or hard to extend |
| [Sources](references/sources.md) | Checking the standard or article behind a component rule |
