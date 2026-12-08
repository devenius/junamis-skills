# CSF, args, argTypes and parameters

This file is about the shape of a story file. Check the installed Storybook major: CSF 4 factories are Storybook 11+, CSF 3 is the default export plus named exports and works across majors 7-11.

## CSF 4 versus CSF 3

| Concept | CSF 4 (Storybook 11+) | CSF 3 |
|---|---|---|
| Preview config | `definePreview({...})` default export in `preview.ts` | Plain object default export in `preview.ts` |
| Meta | `const meta = preview.meta({ component, ... })` | `export default { component, ... }` |
| Story | `export const Primary = meta.story({ args })` | `export const Primary = { args }` |
| Reading another story's args | `Primary.input.args` | `Primary.args` |
| Custom typed args | `preview.type<{ args: T }>().meta({...})` | Generic typing per framework |

Rules:

- One format per file. Do not mix CSF 3 and CSF 4 in the same file.
- Both formats can coexist across files in one project during migration.
- Use the official codemod (`storybook automigrate csf-factories` in Storybook 11) rather than hand-converting a large tree.

## Meta

The meta describes the component and defaults for all its stories:

```ts
const meta = preview.meta({
  title: 'Inputs/Button',        // stable hierarchy; otherwise derived from path
  component: Button,
  args: { size: 'medium' },       // shared defaults
  argTypes: { onPress: { action: 'pressed' } },
  parameters: { layout: 'centered' },
  decorators: [withTheme],
});
```

Keep `title` stable: story ids and visual baseline names depend on it. Put only defaults that every story wants in the meta.

## Args

- Args are the component inputs, serializable and editable in Controls.
- Story args override meta args; meta args override global args in `preview`.
- Reuse instead of duplicating: spread the source story's args (`...Primary.input.args` in CSF 4, `...Primary.args` in CSF 3).
- Use `useArgs` from `storybook/preview-api` when a story must update its own args in response to an event.
- Args appear in URLs and docs. Never put secrets or real personal data in them.

## ArgTypes

ArgTypes describe how args behave and how Controls render them:

```ts
argTypes: {
  variant: { control: 'select', options: ['primary', 'secondary'] },
  label: { control: 'text', description: 'Visible button text' },
  onPress: { action: 'pressed' },
  internalId: { control: false },
}
```

- Manual argTypes override inferred ones.
- `control: false` removes an editor for values that must not be changed.
- `mapping` translates a simple control option into a complex value; `labels` changes the displayed option text.
- `if` shows a control conditionally on another arg or global.
- `table` controls documentation (type summary, default, category, hiding a row).
- Do not rename an arg with `name` when the documented name is not the real prop; users will copy the wrong API.

## Parameters

Parameters are static metadata for features and addons, not component props:

```ts
parameters: {
  layout: 'fullscreen',
  backgrounds: { options: { dark: { name: 'Dark', value: '#111' } } },
  a11y: { test: 'error' },
}
```

- Merged by scope: story over meta over preview. Keys are overwritten, not dropped.
- Keep addon parameters near the scope that needs them; global parameters belong in `preview`.
- Read the installed addon's own documentation for its parameter names.

## Controls hygiene

- Expose real choices, not every internal field.
- Constrain number controls with `min`, `max` and `step`.
- Use `options` for finite sets and `mapping` for non-serializable values.
- A control that can produce an impossible state is a documentation bug.

## Docs

Docs are generated from stories and component metadata. `argTypes` descriptions, story names and stable titles are the cheapest way to make the docs accurate. MDX doc pages are optional and should reference stories by id rather than duplicating markup.
