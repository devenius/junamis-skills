---
name: storybook-stories
description: "Author and review Storybook stories: CSF 3 and CSF 4 shape, args and argTypes, decorators, parameters, controls, play functions and portable/composed stories. Use when a component needs documented variants, a story needs realistic state or providers, an interaction test is flaky or unassertive, or stories must be reused outside the Storybook UI. Does not own Storybook configuration, addon installation, builds or deployment."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: storybook
  category: web-frontend
  kind: capability
---

# Storybook stories

A story is a test case for a component state. Good stories are small, named for the state they prove, driven by args, and honest about the setup they need. This capability owns the story file and its annotations; it does not own the workshop's configuration or its build.

## Purpose and activation

Activate when:

- a component needs stories for its meaningful variants, states or edge cases;
- args, argTypes or controls are wrong, missing or misleading;
- a story needs providers, routing, theming, layout or mocked data through decorators or parameters;
- a play function must assert behavior rather than merely click through it;
- stories are being composed, reused in another component's stories, or run as portable stories in Vitest/Jest/Playwright;
- an interaction test is flaky, order-dependent or passes without proving anything.

Outcome: a story file with a clear meta, minimal but sufficient args, accurate argTypes, explicit parameters, bounded decorators, meaningful play assertions and a stated way to run it.

## When not to use

- **Installing or configuring Storybook, addons, builders or CI.** Use `storybook-operations`.
- **Establishing the Storybook major, framework integration or family choice.** Use `storybook`.
- **Component API design or whether a variant should exist.** Use `frontend-components` and `ui-ux-design` (planned).
- **Visual baseline strategy, screenshot thresholds or accessibility evidence limits.** Use `testing-visual`.
- **Accessibility implementation.** Use `frontend-accessibility`; the a11y addon only reports.
- **Framework-specific component behavior or test-runner setup.** Use `react`, `vue` or `svelte` and their testing skills.
- **End-to-end journeys.** Use `testing-end-to-end`; a story tests a component state, not a whole flow.

## Project discovery

| Area | What to find |
|---|---|
| Storybook major | From the lockfile. CSF 4 factories require Storybook 11+; CSF 3 works across 7-11. |
| Story format in use | Read existing files. Do not mix CSF 3 and CSF 4 in one file. |
| Framework | React, Vue, Svelte, Angular or Web Components. Story shape, slots and render functions differ. |
| Component contract | Props/inputs/events, required context, async data, slots and expected states. |
| Existing conventions | File naming, meta `title`, arg naming, decorator location, mock utilities, test imports. |
| Addons in play | Controls, Actions, Docs, A11y, Vitest, backgrounds, viewport. Their parameters shape the story. |
| Test API | `storybook/test` for `expect`, `fn`, `userEvent`, `screen`. The standalone `@storybook/test` package is legacy. |
| Data and privacy | Whether fixtures are synthetic, whether any real customer data would enter a story. |
| Acceptance | Render only, interaction assertions, docs page, portable reuse or a visual baseline. |

## Workflow

1. **Model the states.** List the states that matter: default, variants, loading, empty, error, disabled, long content, narrow layout. One story per meaningful state; do not encode a matrix as one story with knobs.
2. **Write the meta.** Set `component`, a stable `title`, shared `args`, shared `argTypes`, global `parameters` and only the decorators every story needs. In CSF 4 this is `preview.meta({...})`; in CSF 3 it is the default export.
3. **Set args as the source of truth.** Prefer args over hard-coded props. Reuse args from another story by spreading its args rather than duplicating values.
4. **Annotate argTypes.** Describe the contract, choose controls that expose real choices, set options and mapping for non-primitive values, and disable controls that would produce an impossible state.
5. **Add parameters deliberately.** Parameters configure features and addons; they are not component props. Keep them close to the scope that needs them and remember story values merge over meta, which merges over preview.
6. **Bound decorators.** Add a provider, theme, router or layout wrapper only when the component needs it. Decorators run global, then component, then story, innermost story decorator first. Do not hide the component under test.
7. **Write the play function.** Arrange through args, act with `userEvent`, assert with `expect`. Assert observable outcomes: visible text, roles, call arguments, emitted events. Group steps with `step` when the flow is long.
8. **Control the environment.** Reset mocks and modules in `beforeEach`; freeze time and randomness when they affect output; await every `userEvent` and `expect`.
9. **Compose and reuse.** Import args from child stories for composite components. For portable stories, compose them through the framework's portable-stories API and run them in the project's test runner.
10. **Run and report.** Open the story, run interaction and accessibility checks, then the CLI test command if the Vitest addon is configured. Report what ran and what did not.

If two stories differ only by a value that Controls can change, keep one story. If they differ by a state that changes behavior or appearance structurally, keep both. The goal is a readable contract, not the largest possible story count.

### Args, argTypes and controls

- `args` are the component inputs; they are serializable and editable in Controls. Use them for anything that should be visible and adjustable.
- `argTypes` describe how args behave. They can be inferred from the component's types; manual entries override inference.
- Use `control: false` for args that must not be edited. Use `mapping` when a control's simple option must become a complex value.
- Do not encode secrets or real personal data as default args; args appear in URLs and docs.

### Play function rules

- A play function without an assertion is a scripted click path, not a test.
- Query by role, label or text first; `data-testid` is a last resort.
- Await every interaction and assertion so the Interactions panel can attribute failures.
- Test the state transition the story claims, not implementation details.
- A flaky play function usually depends on timing, animation, network or shared state; fix the cause, do not add sleeps.

### Story review checklist

Before declaring a story file done, check:

- Every story name describes a state or behavior a reviewer would recognize.
- The meta has a stable title and only genuinely shared defaults.
- Each arg that appears in Controls is either used by the component or intentionally documentation-only.
- No story relies on another story having run first.
- Loading, empty and error states exist where the component has them, not only the happy path.
- A play function asserts an outcome and would fail if the behavior broke.
- Decorators are the minimum needed to render, and they do not swallow the component.
- Fixtures are synthetic and free of secrets or customer data.
- The file uses one CSF format and matches the installed major.
- The commands used to render and test are recorded.

### Composition and portable stories

- Composite components can reuse child stories' args; this keeps one source of truth for a component's contract.
- Portable stories let a story run in Vitest, Jest or Playwright. Use the framework's compose API rather than copying the render tree.
- When a story is reused as an E2E step, keep the assertions in the story and the journey in the E2E test.
- Decorators and global parameters must exist in the portable environment too; a story that only works in the Storybook preview is not portable.

## Correctness, security and operations

- **Correctness.** A story must render deterministically and assert the state it names. A story that renders but does not exercise the variant is documentation, not a test.
- **Security.** Stories are bundled and often published. Use synthetic fixtures; never put tokens, customer records, internal URLs or secrets in args, decorators or snapshots. Treat screenshots as artifacts that may leak.
- **Performance.** Heavy decorators, large fixtures and full-page renders run for every story. Keep each story focused and reuse setup.
- **Maintainability.** Prefer composition over copy-paste; keep meta-level defaults and override only what differs. Name stories for behavior, not implementation.
- **Operations.** Run interaction tests in CI where the Vitest addon is configured; do not rely on a local browser session as evidence.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Mixed CSF formats | Index errors or inconsistent rendering | Keep one format per file; use the official migration codemod |
| Story depends on app shell | Missing router, theme or store error | Add the narrowest decorator or provider; do not boot the whole app |
| args out of sync with props | Controls show impossible values | Derive argTypes from the component types; fix meta args |
| Play test is flaky | Passes locally, fails in CI | Find timing, animation, network or shared state; await state, mock deterministically |
| Play test asserts nothing | Green despite broken behavior | Add an outcome assertion and verify it fails when the behavior is removed |
| Shared mutable state | A story passes alone but fails in sequence | Reset mocks and modules in `beforeEach`; avoid module-level mutation |
| Over-broad decorator | Every story looks like a page and diffs are noisy | Move layout to the story that needs it |
| Real data in a story | Privacy or secret exposure in build/docs | Replace with synthetic data, rotate anything committed |
| Non-portable story | Works in preview, fails in the test runner | Move required setup into portable configuration or decorators |
| Wrong addon parameter shape | Panel ignores configuration | Check the installed addon major and its docs |

## Verification and completion criteria

- The story renders in `storybook dev` without console errors for every intended state.
- The play function fails when the asserted behavior is broken and passes when it is restored.
- Accessibility checks were run with a stated rule set; known violations are recorded, not hidden.
- `vitest --project=storybook` (or the configured portable-stories command) passes for the changed files when the addon exists.
- No secret, real customer data or internal URL appears in stories or fixtures.
- The meta and story annotations are consistent with the installed CSF version and framework.

Complete when the stories cover the named states, assertions are meaningful and deterministic, and the run evidence is recorded. If the test runner is unavailable, report that the stories were only rendered manually.

## Related first-party skills

- `storybook` for version and family discovery; `storybook-operations` for configuration, addons and CI.
- `frontend-components` for component structure and variants; `ui-ux-design` (planned) for design intent.
- `testing-visual` for screenshot baselines and accessibility evidence limits.
- `react`, `vue`, `svelte` for framework component patterns; `react-testing`, `vue-testing`, `svelte-testing` for their test runners.
- `frontend-accessibility` for remediation; `testing` for test strategy; `testing-end-to-end` for journeys.

## External recommendations

None. No story-generation tool, addon or hosted service is required or bundled. Use the official Storybook documentation for the installed major and the project's own framework/test tooling. Existing addons are optional configuration owned by `storybook-operations`.

## Sources

- Storybook, *How to write stories* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-stories
- Storybook, *Component Story Format (CSF)* (Storybook 11, CSF 4 reference; CSF 1-3 still supported; checked 2026-12-08): https://storybook.js.org/docs/api/csf
- Storybook, *Args* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-stories/args
- Storybook, *ArgTypes* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/api/arg-types
- Storybook, *Parameters* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-stories/parameters
- Storybook, *Decorators* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-stories/decorators
- Storybook, *Play function* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-stories/play-function
- Storybook, *Interaction tests* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-tests/interaction-testing

Version-dependent note: Storybook 11.0.3 was current at the check date and documents CSF 4 as the reference format while keeping CSF 3 supported. The `storybook/test` entry point replaced the legacy `@storybook/test` package (last published 8.6.15). Confirm the installed major before using an API.

## Reference map

| File | Load when |
|---|---|
| [CSF and args](references/csf-and-args.md) | You are shaping meta/story exports, args, argTypes, controls or parameters. |
| [Decorators and composition](references/decorators-and-composition.md) | A story needs context, theming, providers or reuse across components and test runners. |
| [Interaction and accessibility](references/interaction-and-a11y.md) | You are writing play functions, debugging flake or interpreting a11y results. |
| [Failure modes](references/failure-modes.md) | A story renders wrongly, a test is flaky or data may be unsafe. |
| [Sources](references/sources.md) | You need verified versions, URLs or version caveats. |
