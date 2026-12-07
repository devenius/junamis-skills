# React component implementation guide

## When to load this reference

Load when writing a prop contract, choosing a composition pattern, resolving controlled/uncontrolled behavior, fixing keys or identity, exposing a ref, or planning a public component API change.

## Prop contract checklist

- [ ] Every prop has a deliberate type; no `any` and no untyped `...rest` that hides the contract.
- [ ] Required props are required; optional props have documented defaults.
- [ ] Mutually exclusive modes use a discriminated union, not contradictory booleans.
- [ ] `children` is typed as `ReactNode` unless only text is accepted.
- [ ] Render slots are explicit and named (`renderCell`, `emptyState`), not inferred from a magic prop.
- [ ] DOM and ARIA pass-through props are listed; the component does not silently swallow `id`, `name`, `className`, `style` or `aria-*`.
- [ ] Event names match platform conventions and argument shapes are documented.
- [ ] No internal setter is exposed; the public API exposes intent or actions.
- [ ] Default values are function parameters, not function-component `defaultProps` (React 19 ignores the latter).
- [ ] The contract works in every promised state: default, loading, empty, error, disabled and overflow.

## Composition decision table

| Need | Pattern | Enforce | Avoid |
|---|---|---|---|
| One visual primitive with a few variants | Plain props and a variant map | Prop union and defaults | Many booleans that combine unpredictably |
| Caller controls content | `children` | Typed `ReactNode` | Parsing child types to infer layout |
| Subcomponents coordinate | Compound components with context | Provider error, documented structure | Context that returns `undefined` silently |
| Caller replaces one region | Named render prop or slot | Stable callback contract | Recreating the callback every render without need |
| One primitive adopts another element | Polymorphic `as` or `asChild` | Preserved semantics, ref and typing | Unconstrained `as` that erases element props |
| Behavior shared without markup | Custom hook | Explicit inputs and return value | Hidden effects in the hook |

Let the second real consumer justify an abstraction. A generic component built for one call site usually grows flags instead of becoming simpler.

## Controlled and uncontrolled matrix

| Caller passes | Component behavior | Must test |
|---|---|---|
| `value` and `onChange` | Controlled: render exactly `value`, report edits, never keep a private copy | Prop update, edit, reset, submit, `undefined`/`null` |
| `defaultValue` only | Uncontrolled: initialize once, let the DOM own edits | Initial value, user edit, form reset, submit |
| Neither | Uncontrolled with a documented default | Empty and required states |
| Both | Invalid or explicitly resolved by mode detection; document precedence and warn once | Mixed usage does not silently switch mode |
| `value` without `onChange` | Read-only or rejected in development; decide and document | Attempted edit does not mislead the user |

Rules:

- Choose the mode from whether `value` is `undefined`, then keep it stable.
- `undefined` means "not provided"; `null` is a real value. Align with the form schema and serialization.
- Do not copy `value` into state. Format or mask during render.
- Do not synchronize props to state in an effect; see `react-hooks`.
- For forms, preserve `name`, `autoComplete`, `required`, `disabled` and native validation. Use the project's form library rather than a parallel validation system.
- With React 19 Actions, `useActionState` supplies returned state and pending status; `<form action>` submits a function. Use the framework's progressive-enhancement support where it exists.

## Keys and identity

| Situation | Key choice | Why |
|---|---|---|
| Static list, never reordered | Index is tolerable | Position is stable |
| Reorderable list | Stable domain id | State and focus follow the item |
| Insert at the front | Stable id | Index keys shift every row's identity |
| Stateful row with filters | Stable id plus an explicit reset rule | Filtering should not remount unrelated rows |
| Reset a form for a new record | `key={record.id}` deliberately | Remount is the intended reset |
| Render a component defined inside another component | Move the type outside | A new function identity remounts the subtree |

Do not use a random value as a key; it remounts on every render. Do not use a key to hide a state-ownership problem.

## Ref conventions

| React version | Convention |
|---|---|
| React 19+ | `ref` is a normal prop on function components; pass it to the DOM node or use `useImperativeHandle`. `forwardRef` still works but is deprecated in documentation. Ref callbacks may return a cleanup function. |
| React 18 and earlier | Wrap the component in `forwardRef` to receive a ref. A ref callback must not return a value. |
| Class components | Use `createRef` or a callback ref; string refs are removed in React 19. |

- Expose a DOM node only from a low-level primitive. Higher-level components should expose a narrow imperative handle.
- If a prop can express the behavior, prefer the prop: `<Modal isOpen>` over `ref.open()`.
- Do not read or write a ref during render except the narrow lazy-initialization pattern.
- Test focus and measurement after mount, not only that the ref is non-null.

## Public API migration template

1. **Inventory**: list consumers, stories, docs, tests and rendered DOM that consumers may target.
2. **Classify**: additive, behavior change, rename, removal or default change.
3. **Deprecate**: keep the old prop working, mark it deprecated in types and docs, and name the replacement.
4. **Bridge**: implement the old and new forms in one place; warn once in development when both are used.
5. **Migrate**: provide a codemod or a short migration note; update first-party consumers.
6. **Test**: add coverage for old and new forms during the transition.
7. **Remove**: only after the deprecation window and a major release, with a changelog entry.
8. **Record**: state the semver impact and the verification evidence.

## Accessibility and form wiring checklist

- [ ] A visible label is associated with the control; generated ids use `useId` where duplicates are possible.
- [ ] Errors and help text are connected with `aria-describedby`; invalid state uses `aria-invalid`.
- [ ] Icon-only controls have an accessible name.
- [ ] Native semantics are preserved; ARIA is added only for a real gap.
- [ ] Keyboard path is complete and does not rely on pointer events.
- [ ] Focus moves in, is contained where required, and returns to the trigger on close.
- [ ] Escape closes overlays that should close; other keys are not swallowed.
- [ ] Disabled and read-only states are distinguishable and announced.
- [ ] Reduced motion is respected for animated components.
- [ ] Loading and error states are announced without stealing focus.

## Review checklist

- Prop contract and ownership are explicit.
- Controlled/uncontrolled mode is unambiguous and tested.
- Keys and component identity are stable for stateful content.
- Refs are minimal and version-appropriate.
- Loading, empty, error, disabled and overflow states exist.
- Server/client props are serializable; authorization is server-side.
- Raw HTML is sanitized at the trust boundary.
- Public API changes have a compatibility path.
- Type check, behavior tests, keyboard tests, build and visual check ran.

## Sources

- React documentation, "Passing Props to a Component", "Keeping Components Pure", "Rendering Lists", "Sharing State Between Components" and "Manipulating the DOM with Refs", accessed 2026-12-07.
- React reference, `useState`, `useId`, `forwardRef`, `useImperativeHandle` and `useActionState`, accessed 2026-12-07.
- React 19 Upgrade Guide (2024-04-25) and React 19.3 release (2026-09-09), accessed 2026-12-07.
