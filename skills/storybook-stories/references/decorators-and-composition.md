# Decorators and composition

Decorators wrap a story with rendering context. Composition reuses stories across components and test runners. Both are powerful and easy to overuse.

## Decorator levels

| Level | Where | Use for |
|---|---|---|
| Global | `preview.*` `decorators` | Theme provider, router, i18n, global CSS that every story needs |
| Component | meta `decorators` | Context specific to one component |
| Story | story `decorators` | One unusual layout or provider |

Execution order: global decorators in definition order, then component decorators, then story decorators, with the innermost story decorator applied first. Wrappers nest, so the outermost is the first global decorator.

## Writing a decorator

```ts
(Story, context) => (
  <ThemeProvider theme={context.globals.theme}>
    <Story />
  </ThemeProvider>
)
```

The second argument is the story context: `args`, `globals`, `parameters`, `viewMode`, hooks. Read from it rather than duplicating configuration.

Guidelines:

- Add only context the component genuinely needs to render.
- Do not hide the component under a full page shell; that turns every story into a page and makes visual diffs noisy.
- Prefer a provider with a sensible default over per-story copy-paste.
- Keep decorators deterministic; no random ids, clocks or network calls unless mocked.
- Decorators are code: test that they fail loudly when the provider is missing, not silently.

## Global types and toolbars

Global types define toolbar controls that feed `globals` (theme, locale, viewport). Use them when a value changes across all stories and should be switchable in the UI. Do not use global args for the same purpose; the docs recommend globals for globally applied settings.

## Args composition

Child stories are the contract for a child component. A parent can import them and spread their args:

```ts
import * as ButtonStories from './Button.stories';

export const Pair = meta.story({
  args: { buttons: [ButtonStories.Primary.input.args, ButtonStories.Secondary.input.args] },
});
```

This keeps one source of truth: when the child's signature changes, the parent story follows. It can also obscure what a story actually sets; use it when the child contract is genuinely the input.

## Portable stories

Portable stories run story files in an external test runner (Vitest, Jest, Playwright). The idea is to reuse the story's args, decorators, parameters and play function outside the Storybook preview.

- Import the compose helper from the project's framework package or test utilities.
- Compose the meta and story, then render or mount according to the runner.
- Ensure global decorators, parameters and addons used by the story exist in the portable environment.
- A story that only works inside the Storybook UI is not portable; move required setup into configuration the test can load.
- Keep the assertion in the story so both environments test the same behavior.

Check the installed Storybook major's docs for the exact compose API; it has changed across releases.

## Refs and composition between Storybooks

`refs` in `main.*` composes another published Storybook into the sidebar. This is an operations concern (see `storybook-operations`). For stories, the relevant point is that a composed story keeps its own decorators and configuration; do not assume your local providers apply to it.

## Overuse smells

- A global decorator that only one component needs.
- A story that renders a whole page to test a button.
- Duplicated provider setup in every story.
- Args copied from a child story instead of imported.
- A "kitchen sink" story with ten controls instead of ten named states.
