# Sources

Opened 2026-12-08. Versions are the latest stable on npm at that time; a project may differ.

## Storybook documentation

| Page | Version | URL | Used for |
|---|---|---|---|
| Configure Storybook | 11 | https://storybook.js.org/docs/configure | `.storybook` folder, main/preview/manager roles |
| Main configuration | 11 | https://storybook.js.org/docs/api/main-config | `main.*` fields |
| Builders | 11 | https://storybook.js.org/docs/builders | Vite, Webpack 5, Rspack/Rsbuild, CLI detection |
| Introduction to addons | 11 | https://storybook.js.org/docs/addons | Manager/preview split, addon anatomy |
| Testing overview | 11 | https://storybook.js.org/docs/writing-tests | Component-test model, Vitest addon |
| Testing in CI | 11 | https://storybook.js.org/docs/writing-tests/in-ci | `vitest --project=storybook`, CI images, `SB_URL`, coverage |
| Accessibility tests | 11 | https://storybook.js.org/docs/writing-tests/accessibility-testing | axe-core, parameters, `test` levels |
| Visual tests | 11 | https://storybook.js.org/docs/writing-tests/visual-testing | Chromatic addon, baselines, config |
| Publish Storybook | 11 | https://storybook.js.org/docs/sharing/publish-storybook | Static build, Chromatic, GitHub Pages, CPP levels |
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
| `@chromatic-com/storybook` | 5.6.1 |
| `@storybook/test` (legacy) | 8.6.15 |
| Vite | 8.4.2 |
| Vitest | 5.1.2 |
| React | 19.3.1 |
| Vue | 3.5.47 |
| Svelte | 5.60.2 |
| Angular (`@angular/core`) | 22.3.2 |

Registry URL pattern: `https://registry.npmjs.org/<package>/latest`, for example https://registry.npmjs.org/storybook/latest.

## Caveats

- Storybook 11 is the current major; addon APIs, builder defaults and test integration differ in 9 and 10.
- The Playwright image tag and Node version quoted in the CI reference are examples from the docs at the check date, not a support guarantee.
- Chromatic is a hosted service; the skill treats it as optional and states the static-hosting fallback.
- axe-core coverage is partial; a clean scan is not WCAG conformance.
- No Storybook command, build, test or deployment was executed for this skill.
