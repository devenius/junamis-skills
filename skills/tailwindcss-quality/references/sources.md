# Sources

## When to load this reference

Load when checking the documentation behind a Tailwind quality rule, confirming a version boundary for content detection or class sorting, or deciding what evidence is strong enough for a bundle, ordering or visual claim.

## Version anchors

| Tool | Anchor at authoring | Why it matters |
|---|---|---|
| `tailwindcss` | 4.3.5 (v4); 3.4.19 is the v3 LTS line | Content detection, `@source`, `@utility`, variant order and renamed utilities differ by major |
| `prettier` | v3+ required by the current Tailwind plugin | The plugin is ESM-only in the current line |
| `prettier-plugin-tailwindcss` | Current line with `tailwindStylesheet` for v4 | v4 projects need the CSS entry, not only a JavaScript config |
| `tailwind-merge` | v3 for Tailwind v4.0–v4.3; v2.6.0 for v3 | Conflict groups follow the Tailwind major |
| Browser target | Project-defined | v4 requires modern engines; an older matrix keeps the project on v3.4 |

Record the installed versions and the build command. A source describes the documented line, not the repository's state.

## Primary documentation

### Tailwind CSS

- **Detecting classes in source files** — automatic scan, exclusions, `@source`, `source(none)`, `@source not`, `@source inline`, dynamic names. <https://tailwindcss.com/docs/detecting-classes-in-source-files>
- **Functions and directives** — `@theme`, `@source`, `@utility`, `@variant`, `@custom-variant`, `@apply`, `@reference`, `@config`, `@plugin`. <https://tailwindcss.com/docs/functions-and-directives>
- **Theme variables** — namespaces, defaults, `@theme inline`, `static`, generated CSS variables. <https://tailwindcss.com/docs/theme>
- **Styling with utility classes** — conflict behavior, the `!` modifier, component extraction and `@apply`. <https://tailwindcss.com/docs/styling-with-utility-classes>
- **Upgrade guide** — renamed utilities, default border and ring changes, variant stacking, `outline-hidden`, `@utility`. <https://tailwindcss.com/docs/upgrade-guide>
- **Compatibility** — browser requirements for the v4 line. <https://tailwindcss.com/docs/compatibility>

Accessed 2026-12-07. Confirm the installed major before quoting a directive or utility.

### Formatting and ordering

- **Prettier plugin for Tailwind CSS** — Prettier v3+, ESM, plugin order, `tailwindStylesheet` for v4, `tailwindConfig` for v3, `tailwindFunctions`, `tailwindAttributes`, sorting `@apply`. <https://github.com/tailwindlabs/prettier-plugin-tailwindcss>
- **Prettier** — configuration, plugins, `--check` and `--write`. <https://prettier.io/docs/>

Accessed 2026-12-07. The sorter changes order, not conflict resolution.

### Composition and accessibility

- **tailwind-merge** — conflict groups, `extendTailwindMerge`, version support. <https://github.com/dcastil/tailwind-merge>
- **WCAG 2.2** — contrast, focus appearance, reflow and target size. <https://www.w3.org/TR/WCAG22/>
- **MDN `forced-colors`** — forced-colors behavior and system colors. <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors>

Accessed 2026-12-07.

### Visual regression

- **Playwright** — screenshot assertions, emulation and test configuration. <https://playwright.dev/docs/test-snapshots>
- **Storybook** — visual testing and the test runner. <https://storybook.js.org/docs/writing-tests/visual-testing>

Accessed 2026-12-07. Tool documentation describes capability, not a project's baseline or approval policy.

## Evidence rules

| Claim | Sufficient evidence | Insufficient evidence |
|---|---|---|
| A utility is emitted | The rule exists in the production CSS | The class appears in JSX |
| A utility is dead | No supported source can produce it, and the output no longer contains it | The class is absent from one component |
| CSS size improved | Raw and compressed before/after from the same build | A smaller source file |
| Ordering is stable | `prettier --check` passes and a second run makes no diff | One developer's editor |
| A visual change is intentional | Reviewed diff tied to the task | Snapshot updated automatically |
| Dark mode is consistent | Both themes rendered and checked | The token exists in the `.dark` block |
| Focus is visible | Keyboard walkthrough and computed style | A `focus-visible:` class is present |
| A linter is trustworthy | It supports the installed Tailwind major and is verified on a sample | The rule is enabled |

## Measurement cautions

- Compare the same build mode, entry point and compression settings. Dev CSS is not production CSS.
- Raw bytes measure parse/transfer potential; gzip/brotli approximate transfer. Report both when the decision depends on size.
- CSS is render-blocking; a small file in the wrong place can still hurt more than a larger cached one.
- Build time is a developer metric; do not present it as a user performance improvement.
- A visual diff threshold is a tolerance, not evidence of correctness. Review the image.
- Automated accessibility scans cover a subset; do not turn a clean scan into a conformance claim.

## What is intentionally not covered here

- Implementing variants, slots or merge boundaries: `tailwindcss-components`.
- Installing Tailwind, choosing an integration or migrating v3→v4: `tailwindcss-configuration`.
- Full WCAG audit method and assistive-technology testing: `frontend-accessibility`.
- Core Web Vitals, JavaScript bundles, images and server rendering: `frontend-performance` (planned).
- shadcn/ui upgrade regression: `shadcn-ui-validation`.

## Sources

- Tailwind CSS documentation, v4.3, pages listed above. Accessed 2026-12-07. <https://tailwindcss.com/docs>
- Version anchor: `tailwindcss` 4.3.5, `v3-lts` 3.4.19; checked 2026-12-07.
- Prettier plugin README and Prettier documentation, pages listed above. Accessed 2026-12-07.
- tailwind-merge, WCAG 2.2, MDN, Playwright and Storybook documentation, pages listed above. Accessed 2026-12-07.
