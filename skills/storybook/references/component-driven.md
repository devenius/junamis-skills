# Component-driven development model

Storybook is not a gallery. It is a development loop in which a component is built in isolation, its states become stories, and those stories become tests and documentation. This file explains the model that the family's selection and workflows assume.

## The loop

1. **Isolate.** Render one component with explicit inputs, outside the full application. Isolation exposes hidden dependencies: a router, a theme provider, a store, a global stylesheet.
2. **Enumerate states.** A component's contract is more than its happy path. List default, variants, loading, empty, error, disabled and extreme-content states. Each state that matters becomes a story.
3. **Make state explicit.** Args are the inputs; parameters are static feature configuration; decorators supply context. A story that relies on ambient app state is not isolated.
4. **Exercise behavior.** A play function drives the component and asserts outcomes. This turns a rendered example into a component test.
5. **Verify appearance and accessibility.** Visual comparison catches unintended pixel change; the accessibility addon catches a subset of WCAG issues. Both are evidence with limits, not proof.
6. **Document.** Docs pages, argTypes and descriptions make the story a usage reference for the component.
7. **Reuse.** Stories can run in a test runner as portable stories, and args can be composed into parent components. One source of truth, several consumers.

## What Storybook is good at

- Hard-to-reach states: error, loading, permission-denied, long content, narrow viewport.
- Component variants with live controls for review.
- Fast feedback before an application shell exists.
- A shared review surface for designers, engineers and product.
- Turning existing stories into component tests with little extra code.

## What it does not replace

- A unit test for pure logic, reducers or utilities.
- An end-to-end test for routing, authentication and backend integration.
- A contract or API test.
- A load test.
- Accessibility implementation and manual assistive-technology testing.
- Deployment verification.

The story tests a component state. The E2E test tests the journey. The unit test tests the function. Keep them distinct so a failure is attributable.

## Isolation and fidelity

Isolation is a dial, not a binary. A fully mocked story is fast and stable but can drift from the app. A story that boots the real app is faithful but slow and flaky. Choose the least context that renders the contract honestly, and name what is mocked:

- providers (theme, i18n, router, state store, query client);
- network (mocked handlers, fixtures, MSW, recorded data);
- time, locale and randomness;
- assets (fonts, icons, images).

If a story needs the whole app to render, the component may be too coupled or the story may actually be an E2E scenario. Say which and route accordingly.

## Story to test progression

| Level | What it proves | Cost |
|---|---|---|
| Render story | The component mounts in this state | Low |
| Play assertion | A user interaction produces an observed outcome | Medium |
| Accessibility check | The rendered DOM has no violations for the configured rules | Low, with limited coverage |
| Visual baseline | Pixels did not change unintentionally | Medium; needs review |
| Portable story in Vitest/Jest | The story runs in the project's test runner and CI | Medium |
| Story reused in E2E | The same state participates in a real journey | High |

Add levels when a risk needs them, not to complete a ladder.

## Documentation as a byproduct

Good stories double as docs: a name that describes the state, accurate argTypes, a description where the type is not self-explanatory, and a docs page assembled from the stories. Documentation that must be maintained separately drifts. Prefer generating it from the story file and the component types.

## Design-system use

For a design system, stories are the public examples of a component's contract. Treat them as API documentation: every supported variant has a story, deprecated variants are marked, and composition patterns are shown. Visual baselines then protect the documented contract. The `ui-ux-design` (planned) and `frontend-components` skills own the design and API decisions; Storybook records and tests them.
