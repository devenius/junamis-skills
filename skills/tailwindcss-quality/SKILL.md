---
name: tailwindcss-quality
description: "Use when reviewing or improving a Tailwind CSS codebase for consistency, token discipline, class ordering, dead CSS, output size, bundle performance or visual regression. Covers duplicated recipes, arbitrary-value drift, Prettier plugin setup, content detection, measured CSS output and review gates. Not for implementing a single component variant or configuring Tailwind from scratch."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tailwindcss
  category: web-frontend
  kind: capability
---

# Tailwind CSS quality

## Purpose and activation

Make the Tailwind layer predictable at scale: one token vocabulary, a small number of intentional patterns, deterministic class ordering, no silently dead utilities, and a compiled stylesheet whose size and visual result are measured. The deliverable is evidence — before/after CSS, diffs, screenshots and commands — not a style preference.

This skill audits and improves the result. It does not define a new component API (`tailwindcss-components`), install the framework (`tailwindcss-configuration`) or replace an accessibility audit (`frontend-accessibility`).

Activate when:

- the same class strings, spacing values or breakpoints are copied across many components;
- raw palette values, arbitrary colors or one-off font sizes bypass the token system;
- classes are in inconsistent order, reviews argue about ordering, or Prettier does not sort them;
- the compiled CSS is larger than expected, contains rules nothing uses, or grows after a small change;
- dark mode, focus, contrast or responsive states are inconsistent across components;
- visual snapshots are noisy, accepted without review, or missing for changed states;
- a release needs a repeatable Tailwind quality gate.

## When not to use

| Situation | Use instead |
|---|---|
| Designing one component's variants, slots or `cn` boundary | `tailwindcss-components` |
| Theme tokens, `@theme`, source detection, plugins or a v3→v4 migration | `tailwindcss-configuration` |
| Cascade, specificity or hand-written CSS architecture | `html-css-css` |
| A dedicated WCAG audit, keyboard model or assistive-technology test | `frontend-accessibility` |
| Core Web Vitals, JavaScript bundles, images or rendering profiles | `frontend-performance` (planned); this skill measures CSS only |
| One missing utility or one broken class | Fix it with `tailwindcss-components` or `tailwindcss-configuration`; do not start a programme |
| Copied shadcn/ui component verification | `shadcn-ui-validation` |
| General code review, formatting policy or dependency upgrades | The relevant engineering or tooling skill |

Quality review does not invent a design system, choose a visual language or approve a brand change.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Tailwind architecture | Core and integration versions, CSS entry, config style, number of builds and outputs. |
| Token map | `@theme` namespaces, semantic color pairs, radius/spacing/type scales, dark values, brand overrides. |
| Class sources | Component files, templates, server-rendered markup, CMS content, third-party packages, generated files. |
| Composition | `cn`, `clsx`, `tailwind-merge`, CVA, tailwind-variants; one helper or several. |
| Ordering and lint | Prettier version and plugin order, `tailwindStylesheet`/`tailwindConfig`, `tailwindFunctions`, `tailwindAttributes`, ESLint or Stylelint. |
| Output baseline | Compiled CSS bytes, gzip/brotli bytes, build time, warnings, committed or served output. |
| Visual baseline | Existing snapshots, viewports, themes, fonts, animation policy, known diffs and flaky tests. |
| Browser matrix | Oldest supported engine; v4 requires modern engines, v3.4 may still be the target. |
| Ownership | Who owns shared tokens, who approves visual change, what CI enforces and what is advisory. |
| Acceptance | The pages, components, states, themes and size threshold that define “better”. |

Read-only discovery, run only where files exist:

```bash
node -p "require('./node_modules/tailwindcss/package.json').version" 2>/dev/null
rg -n 'prettier-plugin-tailwindcss|tailwindStylesheet|tailwindFunctions|tailwindAttributes' .prettierrc* prettier.config.* package.json 2>/dev/null
rg -n 'bg-\[#|text-\[#|text-\[[0-9]|w-\[[0-9]|h-\[[0-9]|p-\[[0-9]' src app 2>/dev/null
rg -n '@source|source\(none\)|@source inline|@apply|@utility|@theme' src app styles --glob '*.css' 2>/dev/null
find . -path ./node_modules -prune -o -name '*.css' -print 2>/dev/null | head -20
```

Measure the real production build, not the dev server. Do not compare an unminified development stylesheet with a minified production asset.

## Workflow

1. **Set the quality bar.** Name the pages or components in scope, the supported themes and viewports, the current CSS baseline and the acceptance evidence. “Cleaner” is not a criterion.
2. **Capture a baseline.** Record compiled CSS bytes and gzip bytes, build warnings, lint/format results and representative screenshots. A red baseline is reported before editing.
3. **Inventory duplication.** Find repeated class recipes, repeated breakpoint values, repeated arbitrary values and repeated `@apply` blocks. Distinguish a real shared component from incidental similarity.
4. **Check token discipline.** List raw palette colors, arbitrary colors, one-off font sizes and hardcoded radii that should be semantic tokens. Confirm each proposed token has one meaning, not three.
5. **Fix structure before formatting.** Extract a component or variant when the same recipe appears repeatedly; use `@utility` for a genuine custom utility; do not create an `@apply` layer that hides the markup contract.
6. **Make ordering deterministic.** Configure the Prettier plugin correctly for the installed major, include the project's class functions and attributes, and run it on the files in scope. Ordering is not conflict resolution.
7. **Audit dead CSS and sources.** Reconcile `@source`, `source(none)`, ignored directories and dynamic class construction. Remove rules and safelists that exist only for classes no source can produce.
8. **Measure output and performance.** Compare raw and compressed CSS before and after; check that the build still emits one stylesheet per intended surface. Do not optimize bytes at the expense of correctness or accessibility.
9. **Run visual and state regression.** Snapshot the changed variants, states, themes and viewports in a deterministic environment, then review every diff rather than accepting a threshold.
10. **Report.** State the scope, baseline, changes, measured output, visual diffs reviewed, commands run and anything not checked.

### Decision table

| Need | Safe default | Avoid |
|---|---|---|
| Same recipe in many components | Extract a component or closed variant | Copying the string and hoping it stays in sync |
| One repeated custom CSS rule | `@utility` or a real component class | A growing `@apply` pile in a global file |
| One brand value used once | Token if it has semantic meaning; otherwise a local arbitrary value with a comment | A new global token per screen |
| A class not found by scanning | Complete class name in a static map | Broad `@source inline()` range |
| Class order debates | Prettier plugin plus CI check | Manual ordering rules in review |
| Lint rule disagrees with the framework | Verify version support; disable with a reason | Adding a second linter that fights the first |
| CSS output grows | Find the source, safelist or duplicate build | Minifying harder and moving on |
| Visual diff is noisy | Stabilize fonts, data, animations and viewport | Raising the pixel threshold until it passes |
| Focus or contrast is inconsistent | Fix the component and verify with accessibility method | Treating it as a lint warning |

## Correctness, accessibility and performance

**Correctness**

- The compiled stylesheet is the source of truth. A class in source does not prove a rule exists; a rule in output does not prove it is used.
- Class attribute order does not decide conflicts; stylesheet order does. Formatting makes diffs readable, not behavior correct.
- `tailwind-merge` resolves known class groups at composition time; it does not remove duplicate CSS, fix specificity or replace a lint rule.
- Duplicate breakpoints, spacing values and radii are consistency defects even when each individual screen looks fine.
- A utility that exists only because of a broad safelist is dead weight unless a real runtime path needs it.

**Accessibility**

- Check focus visibility, contrast, target size, reduced motion and forced-colors mode on the changed surfaces; a visual review that skips them is incomplete.
- `outline-none` in v4 removes the indicator; `outline-hidden` preserves the forced-colors behavior. Do not “fix” a focus ring by disabling it.
- Dark mode and high-contrast modes are separate test passes, not a CSS token swap you can assume.
- Automated scanners cover only a subset; the quality gate is not a WCAG conformance claim.

**Performance**

- Measure both raw and compressed CSS; a large source file can compress well and still cost parse time.
- CSS is render-blocking. A regression in the critical stylesheet matters more than the same bytes in a lazy chunk.
- One build per surface. Duplicate Tailwind instances or overlapping outputs waste bytes and produce order surprises.
- Arbitrary values and safelisted ranges are the usual causes of unexpected growth; find the source before adding minification.
- Build time matters for developer feedback but is not a user-facing metric; report it separately.

**Maintainability**

- Prefer one token vocabulary, one composition helper and one variant approach. Two of each is a migration, not a style choice.
- Prettier ordering is mechanical; document only the exceptions the plugin cannot express.
- Keep visual snapshots tied to meaningful states. A snapshot of a static default state is weak evidence for an interactive component.
- Record known exceptions with an owner and review date; an exception is not a permanent pass.

**Security**

- Class names, custom properties and compiled CSS are public. Never put secrets, tokens or personal data in them.
- Treat third-party CSS and plugins as code: review the package, version and output effect.
- Do not interpolate untrusted input into arbitrary properties such as `[background:url(...)]`; that is an injection surface, not a styling trick.

Version-dependent advice: v4 content detection, `@source` syntax, variant stacking and renamed utilities differ from v3; a Tailwind v4 project requires the Prettier plugin's `tailwindStylesheet`. Verify the installed majors before applying a rule.

## Failure modes and recovery

| Failure | Likely cause | Recovery |
|---|---|---|
| Prettier does not sort classes | Plugin missing, wrong plugin order, or Prettier v2 with an ESM-only plugin | Install a compatible Prettier/plugin pair and put the Tailwind plugin last. |
| Classes sort differently in CI | CI uses a different stylesheet or config path | Set `tailwindStylesheet` (v4) or `tailwindConfig` (v3) relative to the Prettier config. |
| A class function is not formatted | Function not listed in `tailwindFunctions` | Add `cn`, `cva`, `clsx`, `tv` or the project's helper names; verify with one file. |
| Custom attribute is ignored | Not listed in `tailwindAttributes` | Add the attribute or a regex pattern; do not reformat it by hand. |
| Formatting churn across the repo | Plugin or class vocabulary changed in one pass | Separate the mechanical commit from behavior changes; review the diff. |
| Arbitrary values multiply | No token exists, or copying a mockup literally | Promote repeated values to tokens; keep one-offs local and documented. |
| Raw palette colors return | New component bypassed semantic tokens | Replace with role tokens; add a review check for `bg-red-*`-style usage. |
| CSS grows after a tiny change | Broad `@source inline()`, new scanned tree, or a duplicate build | Narrow the source/safelist; remove the duplicate build; re-measure. |
| Expected class is missing from output | Dynamic name, ignored file, or `source(none)` without registration | Use a complete class or register the source; confirm in compiled CSS. |
| Dead CSS remains | Old component, committed output or a safelist for a removed feature | Delete the source, regenerate output and verify the class is gone. |
| Visual tests always fail | Fonts, animations, dates, random data or viewport differ | Freeze fonts/data/time, disable animation, pin the viewport, mask only dynamic regions. |
| Visual diff accepted blindly | Threshold raised to hide noise | Review the diff; a changed snapshot is a product decision, not a test update. |
| Dark mode or focus never checked | Quality gate covers only the light default | Add theme and keyboard/focus states to the matrix. |

When the installed version, build command, token owner or browser matrix cannot be established, report `blocked`, name the missing evidence and leave the recommendation conditional.

## Verification and completion criteria

Use the project's own commands first, then targeted evidence:

- Run the production build and record compiled CSS bytes plus gzip or brotli bytes before and after.
- Confirm every changed class exists in the emitted CSS and every removed class is gone.
- Run Prettier in check mode on the files in scope; confirm a second run is stable and the diff is limited to intended files.
- Run the project's lint, type-check and tests; report pre-existing failures separately.
- Review representative pages at the declared viewports and in light and dark themes.
- Check focus, contrast, reduced motion and forced colors for changed interactive surfaces.
- Review visual snapshots for each changed variant and state; do not accept a diff without naming what changed.
- Report commands, versions, measured bytes, screenshots reviewed and anything not checked.

Complete when the scope and baseline are recorded, duplication and token drift are addressed or explicitly accepted, ordering is deterministic, the output change is explained, visual diffs are reviewed, and no new accessibility regression is introduced.

## Related first-party skills

Load only what the task needs; none is mandatory.

- `tailwindcss`: family entry point and child selection for a broad Tailwind problem.
- `tailwindcss-components`: variant APIs, slots, `cn`/tailwind-merge and component-level state styling.
- `tailwindcss-configuration`: theme tokens, `@theme`, `@source`, plugins, dark-mode mechanism and migration.
- `html-css` and `html-css-css`: page semantics, cascade, custom properties and CSS architecture outside Tailwind.
- `frontend-accessibility`: the audit method behind focus, contrast and assistive-technology evidence.
- `frontend-performance` (planned): measured Web Vitals and rendering budgets beyond CSS.
- `testing-visual` (planned): visual-regression strategy and tooling.
- `shadcn-ui-validation`: copied-component validation and upgrade regression.
- `software-engineering-code-review`: review discipline when the quality pass is part of a larger change.

## External recommendations

None. Official Tailwind CSS and Prettier documentation plus the first-party capabilities cover this capability. No external skill is required, and none should be bundled.

## Sources

- Tailwind CSS documentation, v4.3: Detecting classes in source files, Theme variables, Functions and directives, Styling with utility classes, Upgrade guide, Compatibility. Accessed 2026-12-07. <https://tailwindcss.com/docs>
- Version anchor recorded at authoring: `tailwindcss` 4.3.5; `v3-lts` 3.4.19. Checked 2026-12-07.
- Prettier plugin for Tailwind CSS, README: Prettier v3+, plugin order, `tailwindStylesheet`, `tailwindConfig`, `tailwindFunctions`, `tailwindAttributes`. Accessed 2026-12-07. <https://github.com/tailwindlabs/prettier-plugin-tailwindcss>
- Prettier documentation, configuration and CLI `--check`. Accessed 2026-12-07. <https://prettier.io/docs/>
- MDN, `forced-colors` and `prefers-reduced-motion`; used for the accessibility checks that accompany a visual review. Accessed 2026-12-07. <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors>
- W3C, WCAG 2.2, W3C Recommendation 12 December 2024; focus, contrast and reflow criteria. Accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>

## Reference map

| File | Load when |
|---|---|
| [Consistency and tokens](references/consistency-and-tokens.md) | Auditing duplication, token drift, arbitrary values, dark-mode parity and component conventions |
| [Linting and ordering](references/linting-and-ordering.md) | Setting up or debugging Prettier class sorting, plugin order, class functions and CI checks |
| [Performance and dead CSS](references/performance-and-dead-css.md) | Content detection, `@source`, safelists, output measurement, duplicate builds and bundle budgets |
| [Visual regression](references/visual-regression.md) | Building a deterministic state matrix, snapshot review and upgrade visual gates |
| [Sources](references/sources.md) | Checking the exact Tailwind or Prettier source, version boundary or evidence rule |
