# Sources

Dated register for `astro-frontend`. Opened **2026-12-08**. Versions are observations; re-check the project lockfile before relying on one.

## Documentation

| Source | URL | Used for |
|---|---|---|
| Astro: Components | https://docs.astro.build/en/basics/astro-components/ | Component anatomy, props, slots, server-only frontmatter |
| Astro: Layouts | https://docs.astro.build/en/basics/layouts/ | Layout composition and markdown layouts |
| Astro: Styles and CSS | https://docs.astro.build/en/guides/styling/ | Scoped styles, `is:global`, `:global()`, cascade order, preprocessors |
| Astro: Images | https://docs.astro.build/en/guides/images/ | `<Image />`, `<Picture />`, `src/` vs `public/`, remote authorization, responsive behavior |
| Astro: View transitions | https://docs.astro.build/en/guides/view-transitions/ | `<ClientRouter />`, transition directives, lifecycle events, accessibility |
| Astro: Front-end frameworks | https://docs.astro.build/en/guides/framework-components/ | Hydration, prop serialization, children, mixing frameworks |
| Astro: Template directives | https://docs.astro.build/en/reference/directives-reference/ | `client:*`, `class:list`, `set:html`, `is:global`, `define:vars` |
| Astro: Islands architecture | https://docs.astro.build/en/concepts/islands/ | Client versus server islands |
| Astro: Upgrade to v7 | https://docs.astro.build/en/guides/upgrade-to/v7/ | Rust compiler strictness, `compressHTML` default |
| Astro: Upgrade Astro | https://docs.astro.build/en/upgrade-astro/ | Latest release 7.4.14; Node `>=22.23.4` |

## Package versions observed on npm (2026-12-08)

| Package | Version | Constraint |
|---|---|---|
| `astro` | 7.4.14 | `vite ^8.4.0`, `node >=22.23.4` |
| `@astrojs/react` | 7.1.9 | React 17/18/19 |
| `@astrojs/svelte` | 9.1.6 | Svelte `^5.43.6` |
| `@astrojs/vue` | 7.1.6 | Vue `^3.5.24` |

## Version caveats

- The docs describe the latest major (Astro 7). Behavior for Astro 4/5/6 differs; use the linked older snapshots from the upgrade guides.
- Directive availability and image options have grown over several minors. Confirm the option exists for the installed version rather than assuming from the current docs.
- Framework renderer versions are independent of Astro; a compatible peer range is not proof that a specific framework version is configured correctly.
