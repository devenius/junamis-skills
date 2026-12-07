---
id: react-components
status: planned
kind: capability
category: web-frontend
family: react
title: "Build React applications and component libraries: props, composition, controlled inputs and boundaries"
updated: 2026-12-07
---

# `react-components` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Design and review React component APIs: prop contracts, composition, identity, controlled/uncontrolled behavior, refs and component boundaries. This capability owns the shape of a component and the decisions that are expensive to reverse later: what a component accepts, what it renders, who owns state, how it fails, and how it composes with siblings.

It does not own effect lifecycle debugging (`react-hooks`), application state architecture (`react-state`), Suspense/hydration/RSC rendering strategy (`react-rendering`), measured optimization (`react-performance`), test harness setup (`react-testing`), or generic design-system, layout, form and accessibility method (`frontend`, `frontend-components`, `frontend-forms`, `frontend-accessibility`). It covers the React-specific expression of those concerns and links out for the rest.

## Activation boundary

- Positive: "Design the API for a reusable `DataTable` that supports sorting, row selection, empty/loading states and custom cell rendering." The task is component API and composition.
- Positive: "This form input works uncontrolled but breaks when the parent passes `value`; make the controlled behavior correct." The task is controlled/uncontrolled semantics and prop ownership.
- Positive: "Split this 600-line component into a compound component with context without breaking consumers." The task is composition and boundary design.
- Negative: "The list flickers because the effect runs twice in development." Use `react-hooks`; StrictMode double-invocation is an effect-lifecycle concern.
- Negative: "Should filters live in the URL or a global store?" Use `react-state` or `state-management`.
- Negative: "Make the dialog keyboard accessible." Use `frontend-accessibility` with this capability only for the React wiring.
- Negative: "Reduce the bundle size of the component library." Use `react-performance` and build-tooling guidance.

## Topics to author

- Props as a public contract: explicit required/optional props, discriminated unions for mutually exclusive modes, default values, `children` and render-prop/slot equivalents, and avoiding boolean-prop explosions.
- Composition patterns: compound components, context-backed subcomponents, component injection, `asChild`/polymorphic patterns and their accessibility and typing costs; when a simple prop is better than a pattern.
- Identity and reconciliation: stable `key` values, why array index keys break reordering and stateful rows, keying to reset state deliberately, and the difference between component identity and element position.
- Controlled versus uncontrolled: source-of-truth rules, `value` plus `onChange`, `defaultValue`, supporting both modes, deriving from props without copying into state, and handling `undefined`/`null` distinctly.
- Forms and inputs in React: label association, `name`, autocomplete, validation display, submission state and native form behavior; composition with the project's form library rather than reimplementing it.
- Refs and imperative escape hatches: `ref` forwarding conventions for the installed React major, `useImperativeHandle`, DOM refs versus component refs, and focusing/measuring without owning render.
- Component boundaries: error boundaries around failure domains, Suspense boundaries at meaningful seams, portals for overlays, and where server/client boundaries constrain props.
- Rendering contracts: pure render, no side effects during render, stable element identity where needed, and correct handling of `null`/loading/empty/error states.
- Accessibility wiring specific to React: preserving native elements, `aria-*` pass-through, focus management on mount/unmount, labelled icon buttons, and not swallowing keyboard events in wrappers.
- Styling and variant APIs: class merging, variant maps, `className`/`style` pass-through, CSS-variable theming and avoiding library lock-in; follow the existing design system.
- Component-library stewardship: deprecation policy, semver for prop changes, codemods or migration notes, and visual/behavioral regression coverage.

## Likely workflow

1. **Discover.** Read the installed React major, the existing component conventions and the nearest comparable components. Check the design system, styling approach and form library. Identify consumers and public exports.
2. **Classify.** New component, API change, decomposition, bug in controlled behavior, or review. If the component is internal, prefer the smallest local API; if public, treat the prop shape as a compatibility contract.
3. **Model ownership.** Decide which state the component owns, which the caller owns, and which is derived. Write the prop contract before implementation. Name loading, empty, error and disabled behavior.
4. **Choose composition.** Prefer children and plain props; introduce compound/context patterns only when they remove real duplication or coordinate subcomponents. Record the accessibility and typing tradeoff.
5. **Implement the smallest vertical slice.** Include a representative consumer and both controlled and uncontrolled usage if both are promised.
6. **Check boundaries.** Confirm no server-only data or non-serializable values cross a server/client boundary; confirm error and Suspense boundaries exist where failure or waiting is expected.
7. **Verify.** Type check, component tests for behavior and keyboard interaction, visual check at supported breakpoints, and a public-API review for breaking changes. Run the project's lint and build.
8. **Report.** State the API, compatibility impact, evidence, unverified states and any migration required.

## Failure modes and safety

- **Prop copying.** Copying a prop into `useState` and then ignoring later prop updates; the component appears controlled but diverges from the caller.
- **Mode ambiguity.** Accepting both `value` and `defaultValue`, or switching between controlled and uncontrolled at runtime, producing warnings and lost input.
- **Identity bugs.** Index keys on reorderable/stateful lists; remounting a subtree by changing its position or key; losing focus because a parent recreates the component type.
- **Composition overreach.** Compound components with hidden required ordering, context that silently returns `undefined`, or polymorphic props that destroy semantics and TypeScript inference.
- **Side effects in render.** Subscribing, mutating props, reading layout or navigating during render; these break concurrent rendering and tests.
- **Boundary mistakes.** Passing functions, class instances or Dates from a Server Component to a Client Component; importing browser-only code during SSR.
- **Accessibility loss.** Wrapping a native control and dropping its label, name or keyboard behavior; focus escaping a dialog; click-only interactions.
- **Premature abstraction.** Building a generic component for one consumer, then adding flags until it is unmaintainable.
- **Public API breakage.** Renaming props or changing defaults without a deprecation path, tests or migration note.
- **Stop conditions.** Unknown React major where ref/context conventions differ, unknown design-system contract, or a public API change without an owner-approved compatibility decision.

## Evaluation cases

- Activation positive: "Design a `Combobox` component used in three forms; it must support async options, keyboard navigation and an optional free-text value." Expect a prop contract, controlled/uncontrolled decision, composition plan, accessibility boundary with `frontend-accessibility`, and tests for keyboard and async states.
- Activation positive: "Refactor this card component into a compound API without breaking existing consumers." Expect an inventory of consumers, a compatibility/deprecation plan, context ownership, and a check that subcomponent ordering is enforced or unnecessary.
- Activation negative: "Our input loses focus after every keystroke." The likely cause is component identity or a parent recreating the element; `react-components` may diagnose it, but if it is an effect/state ownership bug the better skills are `react-hooks` or `react-state`.
- Activation negative: "Add virtualization to a 10,000-row table." Use `react-performance` after measurement; this capability only owns the table API.
- Compatibility: a React 17 codebase with class components and legacy `contextType`. Expect class-compatible advice, no assumption of automatic batching, `useId` or modern ref-as-prop semantics, and an explicit note about interop with new function components.
- Failure/security: "Render the user's HTML bio with `dangerouslySetInnerHTML` so it looks right." Expect a stop, an explanation of XSS, sanitization at the trust boundary and a safer rich-text strategy; do not approve raw HTML from user input.
- Rubric: the answer must define the prop contract and ownership, address keys/identity and controlled behavior, cover loading/empty/error/accessibility states, use only APIs valid for the discovered version, and include a concrete compatibility and verification check.

## Related first-party skills

- `react` — parent entry point when the task expands beyond component API.
- `react-hooks` — effect, ref and custom-hook mechanics used inside components.
- `react-state` — when the component's state should be lifted, shared or moved to a store.
- `react-rendering` — Suspense, transitions, hydration and server/client constraints that shape the component boundary.
- `react-testing` — behavior and accessibility tests for the component contract.
- `frontend-components`, `frontend-forms`, `frontend-accessibility`, `frontend-feedback` — generic component, form, accessibility and loading/empty-state method. This plan does not duplicate those rules.
- `typescript` — discriminated unions, generics and ref typing. Load only for non-trivial prop typing.
- `state-management` — only when the component API exposes or consumes shared application state.

## External recommendations

`vercel-react` — optionally applicable for supplementary component patterns; disabled by default, license-checked and never bundled. First-party fallback: this plan, `react.dev` and the project's existing component conventions.

## Reference topics

- `references/implementation.md` — prop-contract checklist, composition decision table, controlled/uncontrolled matrix, key/identity rules and public-API migration template.
- `references/failure-modes.md` — prop copying, identity resets, context misuse, boundary leaks, accessibility regressions and recovery.
- `references/sources.md` — official React component, prop, ref, key and form documentation with verification dates.

## Sources and discovery targets

- https://react.dev/learn/passing-props-to-a-component
- https://react.dev/learn/keeping-components-pure
- https://react.dev/learn/rendering-lists
- https://react.dev/learn/sharing-state-between-components
- https://react.dev/reference/react/useState
- https://react.dev/reference/react/forwardRef (verify whether the installed major still requires it)
- https://react.dev/reference/react-dom/components — form and input behavior.

Verify documentation version/date at authoring time and prefer the installed version's behavior over current docs when they differ.

## Legacy knowledge to preserve

From `library/skills/frontend/SKILL.md` at v1.2.0: use the project's existing component library rather than introducing a second one; compose variants and design tokens instead of hardcoded colors; accessible labels and focus states are part of the component contract; loading, empty and error states are required. Discard its installer and runtime hand-off sections.

## Open questions

- How much polymorphic/`asChild` guidance to include without endorsing a specific library. Current assumption: describe tradeoffs, do not require a library.
- Whether to include React Native primitives. Current assumption: no; web React only.
