# Sources and evidence rules

## When to load this reference

Load when checking which Tailwind or build-tool documentation supports a claim, recording versions and dates for a review, resolving conflicting advice from older material, or deciding whether a statement is version-dependent and must be gated on discovery.

## Version anchors

| Package or line | Anchor | Status at authoring | Use |
|---|---|---|---|
| `tailwindcss` | 4.3.5 | `latest`, 2026-12-07 | Current CSS-first architecture. |
| `tailwindcss` | 3.4.19 | `v3-lts`, 2026-12-07 | Legacy line for older browsers and preprocessor-bound projects. |
| `@tailwindcss/vite` | Matches the core major | v4 integration | Vite projects. |
| `@tailwindcss/postcss` | Matches the core major | v4 integration | PostCSS-bound frameworks. |
| `@tailwindcss/cli` | Matches the core major | v4 integration | Static and standalone builds. |
| Vite | 8.4.1 | Documentation header, 2026-12-07 | CSS pipeline context only. |
| PostCSS | Current docs | No version printed on the landing page | Plugin model context only. |

These are discovery anchors, not guarantees about a given repository. Resolve the installed package before applying any version-specific statement. Do not copy an anchor from this file into a bug report as if it were the project's version.

## Primary documentation register

All entries were opened on 2026-12-07. Record the access date in reviews; documentation changes without a version bump.

| Topic | Source | Used for |
|---|---|---|
| Installation | `tailwindcss.com/docs/installation` and the Vite, PostCSS and CLI subpages | Package names, config snippets, entry imports. |
| Theme variables | `tailwindcss.com/docs/theme` | `@theme`, namespaces, `inline`, `static`, namespace removal, CSS variable output. |
| Source detection | `tailwindcss.com/docs/detecting-classes-in-source-files` | Automatic scanning, ignored files, `@source`, `source()`, `source(none)`, `@source inline()`. |
| Directives and functions | `tailwindcss.com/docs/functions-and-directives` | `@utility`, `@variant`, `@custom-variant`, `@apply`, `@reference`, `@config`, `@plugin`, `--alpha()`, `--spacing()`. |
| Dark mode | `tailwindcss.com/docs/dark-mode` | Default media strategy, custom variant, data attributes, pre-paint script. |
| Responsive design | `tailwindcss.com/docs/responsive-design` | Breakpoints, `max-*`, ranges, container queries, container size table. |
| Custom styles | `tailwindcss.com/docs/adding-custom-styles` | Arbitrary values and properties, whitespace, type hints, custom utilities and variants. |
| Compatibility | `tailwindcss.com/docs/compatibility` | Browser baseline, preprocessors, CSS modules, Vue/Svelte/Astro style blocks. |
| Upgrade guide | `tailwindcss.com/docs/upgrade-guide` | Upgrade tool, renamed utilities, default changes, migration steps. |
| Vite CSS | `vite.dev/guide/features` | `@import` inlining, PostCSS, CSS modules, preprocessors. |
| PostCSS | `postcss.org/docs` | Plugin pipeline and transforms. |

Do not cite a blog post, a generated snippet, a video or a model memory in place of these when the claim is about a directive, default or breaking change.

## Evidence rules

1. **Gate every version-dependent claim.** State the inspected major or mark the claim conditional. "In v4, use `@theme`" is acceptable; "Tailwind uses `@theme`" is not, because a v3 project exists.
2. **Separate discovered facts from recommendations.** A package version read from disk is evidence. A guess about the framework's build pipeline is not.
3. **Do not claim a command ran unless it ran.** A build, browser check or migration tool invocation needs an observed result.
4. **Do not invent defaults.** Ring width, border color, breakpoint values and container sizes are documented; quote them or verify them in the installed theme.
5. **Mark preview or compatibility behavior.** Compatibility directives such as `@config` and `@plugin` are supported for migration, not the preferred architecture. Say so.
6. **Record what was not checked.** A missing browser, plugin or test runner is a gap, not a pass.
7. **Prefer the installed source of truth.** The compiled CSS, `node_modules/tailwindcss/theme.css` and the project config outrank documentation when they disagree.

## Claims that need special care

| Claim | Why it is risky | Safe formulation |
|---|---|---|
| "Tailwind v4 needs no config." | True for most projects, false when `@config` or `@plugin` is present. | "v4 is CSS-first; a JavaScript config is loaded only through `@config`." |
| "Automatic content detection finds everything." | It skips `.gitignore`, `node_modules`, binaries, CSS and lockfiles. | "Automatic detection covers the working tree except documented exclusions; add `@source` for the rest." |
| "Safelist it." | v4 does not support the v3 `safelist` option. | "Use `@source inline()` in v4; fix dynamic classes with static maps first." |
| "Dark mode is class-based." | The default is `prefers-color-scheme`. | "The default follows the media query; a class toggle requires `@custom-variant`." |
| "Container queries just work." | A parent needs `@container` and the variant must match the container. | "Mark the parent, then use `@sm` or a named variant." |
| "v4 is faster for every project." | CSS modules and SFC style blocks can multiply Tailwind passes; migration has costs. | "Measure the project's build; do not generalize from framework benchmarks." |
| "Sass still works." | v4 is not designed for Sass, Less or Stylus. | "v4 expects plain CSS; keep v3.4 if a preprocessor is mandatory." |

## Documentation gaps and fallbacks

- The Tailwind documentation describes the current major. For v3 behavior, use the v3 documentation or the installed package, and label the answer as v3.
- PostCSS's landing page does not print a version. Cite the documentation without a version, or read the installed `postcss/package.json`.
- Vite's documentation version advances independently of the project's Vite version. Resolve `vite/package.json` before claiming a feature is available.
- Framework guides (Next.js, Nuxt, SvelteKit, Angular, Laravel) change faster than the core docs. Prefer the framework's own styling page for integration and this skill for Tailwind semantics.
- When documentation and the compiled output disagree, report the discrepancy with both artifacts; do not silently choose one.

## Sources

- Tailwind CSS documentation, v4.3: Installation, Theme variables, Detecting classes in source files, Functions and directives, Dark mode, Responsive design, Adding custom styles, Compatibility, Upgrade guide. Accessed 2026-12-07.
- Tailwind CSS version anchors: `latest` 4.3.5 and `v3-lts` 3.4.19, recorded 2026-12-07.
- Vite documentation, v8.4.1: Features. Accessed 2026-12-07.
- PostCSS documentation, postcss.org/docs. Accessed 2026-12-07.
