# Sources

All sources were opened on 2026-12-08 for this skill. Versions are the latest stable published to npm at that time; a project may run older ones.

## Storybook

| Item | Version | URL | Used for |
|---|---|---|---|
| Storybook core | 11.0.3 | https://registry.npmjs.org/storybook/latest | Current major, package metadata |
| Storybook docs | 11 | https://storybook.js.org/docs | Workshop model, supported frameworks |
| Configure Storybook | 11 | https://storybook.js.org/docs/configure | `.storybook` layout, main/preview roles |
| Builders | 11 | https://storybook.js.org/docs/builders | Vite, Webpack 5, Rspack/Rsbuild |
| Writing stories | 11 | https://storybook.js.org/docs/writing-stories | Story model, meta, args, decorators |
| CSF reference | 11 (CSF 4; CSF 3 supported) | https://storybook.js.org/docs/api/csf | Format differences and migration |

## Framework packages at the check date

| Package | Version |
|---|---|
| `@storybook/react-vite` | 11.0.3 |
| `@storybook/vue3-vite` | 11.0.3 |
| `@storybook/svelte-vite` | 11.0.3 |
| `@storybook/angular` | 11.0.3 |

These are the Storybook integration packages, not the UI frameworks. Framework versions are recorded in the stories and operations references.

## Version caveats

- Storybook 11 introduced CSF 4 factories. CSF 1-3 remain supported and are not deprecated, but examples in the current docs are written in CSF 4.
- Addon APIs and parameter names change between majors. Always check the installed addon version.
- The docs site shows the current major by default. Use its version selector for older majors.
- No Storybook command was executed for this skill; version facts come from the npm registry and documentation.
