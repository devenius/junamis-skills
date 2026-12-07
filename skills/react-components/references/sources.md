# React component sources

## When to load this reference

Load when checking the official support for a prop, key, ref, form or composition claim, or when recording the dated evidence behind a component review.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component) | Prop contracts, defaults, spread and children | Accessed 2026-12-07 |
| [Keeping Components Pure](https://react.dev/learn/keeping-components-pure) | Render purity and why side effects in render break | Accessed 2026-12-07 |
| [Rendering Lists](https://react.dev/learn/rendering-lists) | Keys, identity and list rendering | Accessed 2026-12-07 |
| [Sharing State Between Components](https://react.dev/learn/sharing-state-between-components) | Lifting state and controlled ownership | Accessed 2026-12-07 |
| [Manipulating the DOM with Refs](https://react.dev/learn/manipulating-the-dom-with-refs) | Ref use, focus and DOM access | Accessed 2026-12-07 |
| [`useState` reference](https://react.dev/reference/react/useState) | State initialization, updater functions and avoiding prop copies | Accessed 2026-12-07 |
| [`useId` reference](https://react.dev/reference/react/useId) | Unique ids for labels and descriptions; React 18+ | Accessed 2026-12-07 |
| [`forwardRef` reference](https://react.dev/reference/react/forwardRef) | Legacy ref forwarding; deprecated in React 19 documentation | Accessed 2026-12-07 |
| [`useImperativeHandle` reference](https://react.dev/reference/react/useImperativeHandle) | Constrained imperative APIs | Accessed 2026-12-07 |
| [`useActionState` reference](https://react.dev/reference/react/useActionState) | Form actions, returned state, pending status and validation errors | Accessed 2026-12-07 |
| [React DOM Components](https://react.dev/reference/react-dom/components) | Form, input and DOM component behavior | Accessed 2026-12-07 |
| [React 19 Upgrade Guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) | Ref as a prop, ref cleanup, removed `propTypes` and function `defaultProps` | Published 2024-04-25; accessed 2026-12-07 |
| [React 19.3 release](https://react.dev/blog/2026/09/09/react-19-3) | Fragment refs and RSC context rendering | Published 2026-09-09; accessed 2026-12-07 |

## Version statements used in this skill

- React 19 accepts `ref` as a prop on function components; `forwardRef` remains available but is deprecated in the documentation and will be removed in a future release.
- React 19 removes `propTypes` checks and `defaultProps` for function components; class components keep `defaultProps`.
- React 19 supports ref cleanup functions; a ref callback may return a cleanup function and must not return anything else.
- `useId` is available from React 18.
- `useActionState` and form Actions are React 19 APIs.

## How to use sources

1. Read the installed React and `@types/react` versions before choosing a ref convention.
2. Prefer the project's existing component and form conventions over a documentation example.
3. Do not copy an example as a claim that the project implements it.
4. When a component is public, verify the compatibility claim against its consumers and semver policy, not only the docs.
5. Do not cite visual or performance results without a project measurement.

## Related authorities

- Generic design-system, form and accessibility method: `frontend-components`, `frontend-forms`, `frontend-accessibility`.
- Type-level prop contracts: `typescript`.
- Effect and ref lifecycle inside the component: `react-hooks`.
- State ownership beyond the component: `react-state`.
- Test harness and user-event behavior: `react-testing`.

## Maintenance note

Re-check the ref and form sections when React releases a new minor or major, when `@types/react` changes, or when the project upgrades its design system. Record the date and the installed version with the claim.
