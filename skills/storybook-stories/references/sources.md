# Sources

All pages were opened on 2026-12-08. npm versions are the latest stable at that time; a project may use older ones.

## Storybook documentation

| Page | Version | URL | Used for |
|---|---|---|---|
| How to write stories | 11 | https://storybook.js.org/docs/writing-stories | Meta, stories, render, args, play, parameters, decorators |
| Component Story Format (CSF) | 11, CSF 4 reference | https://storybook.js.org/docs/api/csf | CSF 4 versus CSF 3, preview file, annotations, non-story exports |
| Args | 11 | https://storybook.js.org/docs/writing-stories/args | Arg scopes, composition, URL args, `useArgs` |
| ArgTypes | 11 | https://storybook.js.org/docs/api/arg-types | Controls, options, mapping, conditionals, table metadata |
| Parameters | 11 | https://storybook.js.org/docs/writing-stories/parameters | Scope and merge rules |
| Decorators | 11 | https://storybook.js.org/docs/writing-stories/decorators | Levels, context, inheritance order |
| Play function | 11 | https://storybook.js.org/docs/writing-stories/play-function | Canvas queries, composing play functions |
| Interaction tests | 11 | https://storybook.js.org/docs/writing-tests/interaction-testing | `userEvent`, `expect`, `fn`, `step`, `mount`, hooks |
| Accessibility tests | 11 | https://storybook.js.org/docs/writing-tests/accessibility-testing | axe-core integration, parameters, `test` levels, limits |
| Package composition | 11 | https://storybook.js.org/docs/sharing/package-composition | Composed Storybooks and refs |

## Versions at the check date

| Package | Version |
|---|---|
| `storybook` | 11.0.3 |
| `@storybook/react-vite` | 11.0.3 |
| `@storybook/vue3-vite` | 11.0.3 |
| `@storybook/svelte-vite` | 11.0.3 |
| `@storybook/angular` | 11.0.3 |
| `@storybook/addon-a11y` | 11.0.3 |
| `@storybook/addon-vitest` | 11.0.3 |
| `@storybook/test` (legacy) | 8.6.15 |
| React | 19.3.1 |
| Vue | 3.5.47 |
| Svelte | 5.60.2 |
| Angular (`@angular/core`) | 22.3.2 |
| Vite | 8.4.2 |
| Vitest | 5.1.2 |

Registry URL pattern used: `https://registry.npmjs.org/<package>/latest` (for example https://registry.npmjs.org/storybook/latest).

## Caveats

- CSF 4 is the current documented format in Storybook 11; CSF 1-3 remain supported and are not deprecated.
- `storybook/test` is the current test entry point. The standalone `@storybook/test` package is legacy and last published at 8.6.15.
- Addon parameter names and portable-story APIs change across majors; verify against the installed version.
- axe-core coverage is partial by design; the documented "up to 57%" figure is not a conformance guarantee.
- No story, interaction test or accessibility scan was executed for this skill.
