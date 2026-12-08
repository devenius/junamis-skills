# Interaction tests and accessibility

A play function turns a story into a component test. An accessibility check audits the rendered DOM. Both produce evidence with limits; neither replaces manual testing.

## Play function anatomy

```ts
play: async ({ canvas, canvasElement, userEvent, args, step }) => {
  await step('open menu', async () => {
    await userEvent.click(canvas.getByRole('button', { name: 'Menu' }));
  });
  await step('choose item', async () => {
    await userEvent.click(canvas.getByRole('menuitem', { name: 'Share' }));
    await expect(args.onShare).toHaveBeenCalledWith({ id: 1 });
  });
}
```

- `canvas` is scoped to the story root; `screen` queries the whole document for portals and dialogs.
- `userEvent` simulates user behavior; await every call.
- `expect` combines Vitest matchers with Testing Library DOM matchers; await assertions.
- `fn()` creates spies for callback args.
- `step` groups interactions in the panel and makes failures readable.
- `mount` renders inside the play function when setup must precede rendering.
- `beforeEach`/`afterEach` at meta or preview level handle setup and cleanup.

## What to assert

Assert the outcome the story claims:

- visible text, roles, states (`toBeVisible`, `toHaveAccessibleName`, `toHaveAttribute`);
- callback arguments and event emission;
- navigation or state transition;
- absence of an error state.

Do not assert implementation details (internal class names, component internals, call counts that do not matter). Do not write a click path with no assertion; it proves only that clicks did not throw.

## Determinism checklist

- Await all interactions and assertions.
- Let animation settle or disable it; avoid fixed sleeps.
- Freeze time and randomness when output depends on them.
- Reset module mocks and shared state in `beforeEach`.
- Mock network deterministically; do not depend on a live service.
- Keep stories independent; never rely on execution order.
- Prefer role/label queries; `data-testid` is a last resort.

## Running

With the Vitest addon: `vitest --project=storybook`, the Run component tests button, or the editor integration. Without it, play functions run in the browser preview but are not a CI gate. Report which mode produced the result.

## Accessibility addon

The `@storybook/addon-a11y` addon is built on axe-core. Storybook documents that axe-core automatically catches up to 57% of WCAG issues. That number is a coverage warning, not a guarantee.

- Results have three useful buckets: violations, passes and incomplete. Incomplete requires human judgement.
- Default rules target WCAG 2.0/2.1 A and AA plus best practices. Change the set with `runOnly` only deliberately.
- `parameters.a11y.test` controls CI behavior: `off`, `todo` (warnings) or `error` (failing).
- `context` selects or excludes DOM; exclude only with a reason.
- `config` tunes axe rules; disabling a rule needs a recorded justification.
- `globals.a11y.manual = true` disables automatic analysis for a story, for example an antipattern demo.

Automation cannot check keyboard operation, focus order and return, screen-reader experience, zoom/reflow or motion. Record those as manual checks performed or not performed. A green scan is not a WCAG conformance claim.

## Reporting

For each story: the command run, browser, pass/fail, the accessibility rule set and any accepted violations with an owner. Distinguish "rendered", "interaction passed" and "a11y scan passed". If the runner could not execute, say so.
