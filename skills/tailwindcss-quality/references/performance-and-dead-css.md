# Performance and dead CSS

## When to load this reference

Load when the compiled stylesheet is larger than expected, a utility is missing in production, a safelist or `@source inline()` keeps growing, there are multiple Tailwind builds, or a change needs a measured CSS budget rather than an opinion.

## How v4 decides what to emit

Tailwind scans source files as plain text and generates only the utilities it finds, plus theme variables and custom CSS that the stylesheet declares. Default exclusions matter:

| Excluded by default | Consequence |
|---|---|
| Files matched by `.gitignore` | Generated, vendored or build directories are not scanned |
| `node_modules` | A package's own class names need explicit `@source` if it is built with Tailwind |
| Binary files, CSS files and lockfiles | Class-like text in them is not a source |
| Files outside the source root | Monorepo packages need `source("../src")` or `@source` |

Registration and narrowing:

```css
@import "tailwindcss" source("../src");

@source "../packages/ui/src";
@source not "../src/components/legacy";
```

`source(none)` disables automatic detection; use it only with a complete explicit list. A missed source produces missing CSS, which is worse than a slightly larger bundle.

## Dynamic classes are the usual “dead CSS” cause

Tailwind cannot see a class that is assembled at runtime:

```tsx
// Not emitted: the scanner never sees a complete utility.
<div className={`bg-${tone}-600`} />

// Emitted: complete strings in source.
const toneClass = { danger: "bg-red-600", success: "bg-green-600" }[tone];
```

When a class genuinely cannot appear literally, safelist a small explicit set:

```css
@source inline("bg-red-600 bg-green-600");
@source inline("{hover:,focus:,}underline");
```

Brace expansion and ranges are available, but a range is a bundle decision: `bg-red-{50,{100..900..100},950}` can emit dozens of rules and variants. Prefer a static map in the component, which is also easier to type and review.

## Dead CSS audit

| Symptom | What to inspect | Action |
|---|---|---|
| Class never appears in output | Dynamic construction, ignored file, `source(none)` | Complete class or register the source |
| Rule remains after a component was deleted | Stale source, committed output, broad safelist | Delete the source, regenerate, confirm the rule is gone |
| Output grows without new UI | New scanned tree, safelist range, duplicate build | Narrow the source; remove the range or duplicate build |
| Third-party widget styling leaks | Package CSS or a plugin with broad selectors | Scope or replace it; review the package |
| Custom CSS is always emitted | `@layer components`/plain CSS not tree-shaken like utilities | Audit it as authored CSS; remove unused rules |
| `@apply` appears in many selectors | Inlined declarations duplicated per selector | Use `@utility` for a reusable utility, or utilities in markup |

A utility is “dead” when no supported runtime path can produce it. A class that appears only in a safelist is not proof of use.

## `@apply` versus `@utility`

`@apply` inlines declarations into the selector where it is written. Ten selectors using the same `@apply` produce ten copies of those declarations. `@utility` registers a real utility that participates in variants and is emitted once when used.

```css
/* Reusable custom utility: one rule, variant-aware. */
@utility tab-4 {
  tab-size: 4;
}

/* Third-party override: @apply is reasonable here. */
.select2-dropdown {
  @apply rounded-b-lg shadow-md;
}
```

Use `@apply` for third-party markup you do not control, or a narrow base-layer rule. Do not build a parallel component stylesheet out of `@apply`; it hides the class contract and duplicates CSS.

In Vue, Svelte or CSS modules, `@apply` may need `@reference "../app.css"` to see the theme and custom utilities without duplicating the whole stylesheet.

## Measure the real output

Use the project's production build. Then measure the emitted file, not the source CSS.

```bash
# Replace with the actual output path from the build.
wc -c dist/assets/*.css
gzip -c dist/assets/*.css | wc -c
# If brotli is available:
brotli -c dist/assets/*.css | wc -c
```

Record:

| Metric | Why |
|---|---|
| Raw bytes | Parse and transfer cost; catches large outputs |
| Gzip/brotli bytes | Real transfer approximation for text assets |
| Number of CSS files | Duplicate builds and code-splitting mistakes |
| Build time | Developer feedback, not a user-facing metric |
| Whether CSS is render-blocking | Critical-path impact |
| Diff versus baseline | Attribution; a number without a baseline is not evidence |

Do not claim a performance improvement from a smaller file alone. CSS is render-blocking; placement, caching and critical-path strategy matter.

## Duplicate builds and stale output

- Search for more than one Tailwind integration (Vite plus PostCSS plus CLI) emitting for the same page.
- Check whether a compiled CSS file is committed and served alongside a freshly built one.
- In a monorepo, confirm each package resolves one Tailwind version; duplicate instances can produce different utilities and order.
- Confirm the production build actually runs the Tailwind integration; a dev-only plugin can hide a production failure.
- Remove stale generated files rather than editing them by hand.

## Budget method

1. Record the baseline raw and compressed size for the same surface and build mode.
2. Make one coherent change.
3. Rebuild and measure the same files.
4. Explain the delta: new utilities, new tokens, a safelist, a new source tree, a duplicate build, or noise.
5. Reject unexplained growth; accept explained growth with an owner.
6. Recheck visual and accessibility behavior — a smaller stylesheet that removed a needed state is a regression.

A budget is useful when it is tied to a surface and a baseline. A repository-wide byte target that ignores page composition invites gaming.

## Checklist

- Content sources cover every package and template that produces classes.
- Dynamic class construction has been replaced with complete strings or a small explicit safelist.
- `@source inline()` ranges are justified and bounded.
- `@apply` is limited to third-party overrides and base rules.
- One Tailwind build emits each surface; no stale committed output is served.
- Raw and compressed CSS are measured against a recorded baseline.
- The output change is explained, and the visual/accessibility result still passes.

## Sources

- Tailwind CSS documentation, v4.3: Detecting classes in source files (`@source`, `source(none)`, `@source not`, `@source inline`), Functions and directives (`@utility`, `@apply`, `@reference`), Styling with utility classes. Accessed 2026-12-07. <https://tailwindcss.com/docs>
- Tailwind CSS documentation, Compatibility and browser requirements. Accessed 2026-12-07. <https://tailwindcss.com/docs/compatibility>
- MDN, CSS performance and render-blocking resources. Accessed 2026-12-07. <https://developer.mozilla.org/en-US/docs/Web/Performance>
