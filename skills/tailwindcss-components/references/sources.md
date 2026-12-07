# Sources

## When to load this reference

Load when checking the exact documentation behind a Tailwind component rule, confirming the version boundary for a directive or helper API, or deciding whether a claim is stable or version-dependent. Read the installed package version first; a source describes the documented behavior, not the project's actual state.

## Version anchors

| Package | Anchor at authoring | What it changes |
|---|---|---|
| `tailwindcss` | 4.3.5 (v4 line); 3.4.19 is the v3 LTS line | CSS-first config, variant stacking, renamed utilities, `@theme`/`@source`/`@utility` |
| `tailwind-merge` | v3 line for Tailwind v4.0–v4.3; v2.6.0 for Tailwind v3 | Conflict groups and default utility knowledge |
| `class-variance-authority` | v1 line at the stable docs; cva 1.0 beta is documented separately | Recipe API, `VariantProps`, compound variants |
| `tailwind-variants` | Current v3 documentation line | Slots, compound variants, extend, `createTV` |
| `cn` | Package used by current shadcn registries; older projects use a local `twMerge(clsx(...))` | Import path and dependency footprint, not call-site behavior |

These are anchors, not assumptions. Run the package-manager or `node_modules` check for every project before applying a version-specific rule.

## Primary documentation

### Tailwind CSS

- **Theme variables** — `@theme`, namespaces, defaults, `@theme inline`, `static`, CSS variable output. <https://tailwindcss.com/docs/theme>
- **Hover, focus and other states** — pseudo-class variants, `group`/`peer`, `has-*`, `in-*`, `aria-*`, `data-*`, `motion-*`, `contrast-*`, `forced-colors`, `supports-*`, custom variants. <https://tailwindcss.com/docs/hover-focus-and-other-states>
- **Responsive design** — min-width breakpoints, `max-*`, container queries, arbitrary breakpoints. <https://tailwindcss.com/docs/responsive-design>
- **Dark mode** — default `prefers-color-scheme`, selector and data-attribute overrides, pre-paint theme setup. <https://tailwindcss.com/docs/dark-mode>
- **Detecting classes in source files** — automatic scanning, ignored files, `@source`, `source(none)`, `@source not`, `@source inline`, dynamic class names. <https://tailwindcss.com/docs/detecting-classes-in-source-files>
- **Functions and directives** — `@theme`, `@source`, `@utility`, `@variant`, `@custom-variant`, `@apply`, `@reference`, `@config`, `@plugin`. <https://tailwindcss.com/docs/functions-and-directives>
- **Styling with utility classes** — conflict behavior, `!` modifier, `@apply`, component extraction. <https://tailwindcss.com/docs/styling-with-utility-classes>
- **Upgrade guide** — renamed utilities, `outline-hidden`, ring width, border default, variant stacking order, `!` placement, `@utility`. <https://tailwindcss.com/docs/upgrade-guide>

Accessed 2026-12-07. The documentation is for the v4.3 line; confirm the installed major before quoting a directive or utility name.

### Composition helpers

- **tailwind-merge** — README, conflict resolution, `extendTailwindMerge`, `twJoin`, custom class groups, version support. <https://github.com/dcastil/tailwind-merge>
- **Class Variance Authority** — variants, compound variants, default variants, TypeScript, extending and composing. <https://cva.style/docs>
- **tailwind-variants** — variants, slots, compound variants, extend, `createTV`, responsive variants. <https://tailwind-variants.org/docs/introduction>

### shadcn/ui as a current consumer

- **Button registry item** — current `new-york-v4` item using CVA, `cn`, `data-slot`, `focus-visible` and `aria-invalid`; useful as a concrete reference pattern, not as a mandate. <https://ui.shadcn.com/docs/components/button>
- **Changelog** — September 2026 moved registry imports to the `cn` package; February 2026 unified the Radix package; July 2026 made Base UI the default. <https://ui.shadcn.com/docs/changelog>

A shadcn/ui example reflects one registry style and primitive base. Read the project's actual component before copying a pattern.

### Accessibility

- **WCAG 2.2** — focus appearance, contrast, target size, reflow and status messages. <https://www.w3.org/TR/WCAG22/>
- **WAI-ARIA Authoring Practices Guide** — keyboard patterns and expected states for composite widgets. <https://www.w3.org/WAI/ARIA/apg/>
- **MDN `forced-colors`** — system colors and forced-colors behavior. <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors>

Accessed 2026-12-07. Class syntax does not change these obligations.

## How to use these sources

| Claim | Stable or version-dependent | Evidence to record |
|---|---|---|
| Tailwind scans complete class names, not interpolated fragments | Stable across v3/v4 | Source file plus compiled CSS result |
| A utility exists in the build | Version- and source-dependent | Search the emitted CSS |
| `outline-none` removes the focus indicator in v4 | Version-dependent | Installed major plus the upgrade guide |
| tailwind-merge resolves a custom utility | Helper-version-dependent | `extendTailwindMerge` config plus a merge test |
| CVA supports slots | Not supported in the stable API | The project's helper and type output |
| An `aria-*` variant matches the component | Project-dependent | The accessibility tree and rendered state |
| A dark-mode selector is active | Project-dependent | The CSS entry and the generated selector |

## Evidence rules

- Do not cite a blog post or a snippet when the official documentation or the installed package can be read.
- Do not claim a browser, keyboard or assistive-technology test ran unless it did.
- Record the exact package versions and the date; Tailwind v4 renamed utilities and changed defaults within the major line.
- Distinguish “documented” from “observed in this project.” A compiled CSS rule is observed; a class name in JSX is only intent.
- When a source describes the latest line but the project is on an older major, state the mismatch and give a version-valid alternative.
- Do not infer tailwind-merge behavior from a Tailwind version alone; the helper has its own major pairing.

## What is intentionally not covered here

- Full Tailwind installation and build integration: `tailwindcss-configuration` and the `tailwindcss` family.
- Output auditing, linting and visual regression: `tailwindcss-quality`.
- Framework-neutral component contracts and accessibility audit method: `frontend-components` and `frontend-accessibility`.
- shadcn/ui ownership, registry and upgrade process: `shadcn-ui` and its children.

## Sources

- Tailwind CSS documentation, v4.3, pages listed above. Accessed 2026-12-07. <https://tailwindcss.com/docs>
- Version anchor: `tailwindcss` 4.3.5, `v3-lts` 3.4.19. Checked 2026-12-07.
- tailwind-merge, CVA and tailwind-variants documentation, pages listed above. Accessed 2026-12-07.
- shadcn/ui documentation and changelog, pages listed above. Accessed 2026-12-07.
- W3C WCAG 2.2 and WAI-ARIA APG, pages listed above. Accessed 2026-12-07.
- MDN `forced-colors` and `prefers-reduced-motion`, pages listed above. Accessed 2026-12-07.
