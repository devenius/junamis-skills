---
name: tailwindcss
description: "Use when a task needs Tailwind CSS work that spans configuration, component styling or output quality, or when the installed major, build integration, content detection or migration state is unknown. Covers v3/v4 architecture discovery, CSS-first setup, Vite/PostCSS/CLI integration, content sources, migration and child selection. Not for plain CSS architecture, design decisions or a single narrow styling fix."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: tailwindcss
  category: web-frontend
  kind: framework
---

# Tailwind CSS

## Purpose and activation

Make a Tailwind CSS codebase predictable: know which major is installed, how the stylesheet is built, where classes come from, and which capability owns the change. This family is an entry point for Tailwind-specific work; it selects the narrowest child and keeps cross-cutting rules consistent.

Activate when:

- A request names Tailwind but the installed major, configuration style, build integration or migration state is not established.
- A change spans setup, theme tokens, content detection, component styling or CSS output.
- Tailwind classes are missing, duplicated, conflicting or unexpectedly large in the bundle.
- A project is moving between v3 and v4, or already mixes `@config`, `@theme` and `@plugin`.
- A team needs to decide which Tailwind capability should own a piece of work.

Deactivate when the task resolves to one child capability, or when the concern is ordinary CSS architecture, bundler mechanics or visual design.

## When not to use

| Situation | Use instead |
|---|---|
| Cascade layers, specificity, custom properties or logical properties in hand-written CSS | `html-css-css` |
| Component contracts, variants, slots, controlled state or accessibility wiring | `frontend-components` |
| The same component patterns expressed through Tailwind variants and class merging | `tailwindcss-components` |
| Lint, formatting, token discipline, dead CSS, ordering, output size or review gates | `tailwindcss-quality` |
| Theme tokens, source detection, plugins, dark mode, container queries or migration detail | `tailwindcss-configuration` |
| Visual language, typography scale, brand or interaction design | `ui-ux-design` (planned) |
| Bundler or deployment configuration unrelated to the Tailwind plugin | The detected build, `devops` or deployment skill |
| A copied component system that happens to use Tailwind | `shadcn-ui` and its children |

This family does not install a design system, choose a component library or replace a design decision.

## Project discovery

Establish these before proposing changes. Record observed facts and mark unknowns.

| Area | Evidence to collect |
|---|---|
| Installed major | `package.json`, lockfile, `node_modules/tailwindcss/package.json`; resolve every `@tailwindcss/*` package, not just the core package. |
| Configuration style | `@import "tailwindcss"` plus `@theme`/`@source` (v4) or `@tailwind base/components/utilities` plus `tailwind.config.js` (v3); check for `@config` bridging. |
| Build integration | `@tailwindcss/vite` in Vite config, `@tailwindcss/postcss` in PostCSS config, `@tailwindcss/cli` in scripts, or a framework wrapper. |
| Content detection | Working directory, `.gitignore`, `node_modules`, monorepo packages, `@source`, `source(none)`, runtime-composed class names. |
| Output | Which CSS file is produced, whether it is committed, how it is served, and whether more than one Tailwind build targets the same page. |
| Theme and variants | Token namespaces, CSS variable conventions, dark mode mechanism, prefix, custom variants, plugins. |
| Browser matrix | Tailwind v4 targets Chrome 111+, Safari 16.4+ and Firefox 128+; an older matrix is a v3.4 constraint, not a styling preference. |
| Composition and tests | `cn`, `tailwind-merge`, CVA or tailwind-variants; visual, computed-style or screenshot checks; lint and format commands. |
| Acceptance | The rendered result, affected routes and states, viewports, themes and the command that proves the change. |

Read-only discovery, run only where the files exist:

```bash
node -p "require('./node_modules/tailwindcss/package.json').version" 2>/dev/null
rg -n '"tailwindcss"|@tailwindcss/(vite|postcss|cli)' package.json pnpm-lock.yaml package-lock.json yarn.lock 2>/dev/null
rg -n '@import "tailwindcss"|@tailwind |@theme|@source|@config|@plugin|@custom-variant|@utility' src app styles --glob '*.css' 2>/dev/null
rg -n 'tailwindcss\(\)|@tailwindcss/postcss' vite.config.* postcss.config.* 2>/dev/null
rg -n 'tailwind\.config\.' . --glob '!node_modules' --glob '!dist' 2>/dev/null
```

Do not infer the major from a blog post, a snippet or the presence of `tailwind.config.js`; v4 loads a JavaScript config only through `@config`.

## Workflow

1. **Restate the outcome.** Name the surface, the user-visible result, the browser matrix and the command that will prove it.
2. **Discover the installed architecture.** Resolve the core and integration package versions, the CSS entry point, the config style and every build that emits Tailwind CSS.
3. **Capture a baseline.** Record the compiled CSS size, a representative rendered state, current console/build warnings and existing checks. Report a red baseline before editing.
4. **Classify the concern.** Decide whether the dominant work is configuration, component styling, output quality or a genuine cross-cutting change.
5. **Select the smallest child set.** Use the table below; do not load every child because the task mentions Tailwind.
6. **Choose the version-valid mechanism.** Apply v4 advice only to v4. In v3, keep the JavaScript config and PostCSS plugin conventions. Never translate a v3 `theme.extend` block into `@theme` without checking namespace semantics.
7. **Change one coherent increment.** Keep unrelated refactors, class rewrites and dependency upgrades out of the same change.
8. **Verify the compiled result.** Confirm the expected CSS rule exists, the browser computes the intended value, and the output did not grow unexpectedly.
9. **Report.** State the artifact, versions inspected, commands run, observed evidence, untested areas and whether the work is complete or blocked.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `tailwindcss-configuration` | Theme tokens, `@theme`, content detection, `@source`, variants, plugins, dark mode, container queries, arbitrary-value policy or v3→v4 migration is the concern. | The configuration is fixed and the issue is a component API or output review. |
| `tailwindcss-components` | Component variants, slots, `cn`/tailwind-merge, CVA/tailwind-variants, responsive/state variants and design-system boundaries are the concern. | The problem is one global token or a missing generated class. |
| `tailwindcss-quality` | Consistency, duplication, token discipline, lint/format, ordering, dead CSS, bundle size, visual regression or review gates are the concern. | The immediate task is to make a specific token, source or variant work. |
| Fallback: this family | The child is unavailable, or the task genuinely spans setup plus components plus output. | A child exists and matches the dominant concern. |

Load a child only if it exists in the installed set. When unavailable, apply this family checklist and state which specialist guidance was missing; do not invent detailed child procedures from memory.

### Decision points

- **v4 versus v3.4.** Choose by browser support and migration budget, not novelty. v4 requires modern browser engines; v3.4 remains the answer for older matrices.
- **Vite plugin versus PostCSS versus CLI.** Prefer `@tailwindcss/vite` in a Vite project, `@tailwindcss/postcss` when the framework pipeline requires PostCSS, and `@tailwindcss/cli` for static or standalone builds. Do not run two integrations for one stylesheet.
- **Automatic detection versus explicit sources.** Rely on automatic scanning for an ordinary source tree. Add `@source` for ignored packages or monorepo paths. Use `source(none)` only with a complete explicit source list.
- **CSS-first versus legacy config.** Use `@theme`, `@source`, `@custom-variant` and `@plugin` in v4. Load a JavaScript config with `@config` only as an incremental compatibility step, not as the default architecture.
- **Safelist versus complete class names.** Replace dynamic string construction with static maps. Use `@source inline()` only for classes that genuinely cannot appear literally in source.
- **Upgrade versus contain.** If the change would force a major migration, contain the fix in the current major and report the upgrade as separate work with its own acceptance criteria.

## Correctness, accessibility and performance

- **Correctness:** the compiled stylesheet is the source of truth. A class in markup is not proof that a rule exists; confirm it in the build output and computed styles.
- **Version-dependent advice:** v4 directives, renamed utilities, default border/ring colors, variant stacking order, `@utility`, prefix syntax and browser requirements differ from v3. Record the version each claim depends on.
- **Content detection:** Tailwind scans files as plain text. Dynamic fragments such as `` `bg-${color}-600` `` produce no CSS; use complete class names in lookup tables.
- **Theming:** use `@theme` for tokens that must generate utilities and plain `:root` custom properties for values that must not. Removing a namespace removes its utilities.
- **Accessibility:** preserve visible focus (`focus-visible`), meet contrast in every theme, test forced-colors mode, and keep motion behind `motion-reduce` where it is non-essential. Tailwind changes syntax, not WCAG obligations.
- **Dark mode:** the default `dark` variant follows `prefers-color-scheme`; a class or data-attribute toggle requires an explicit custom variant and a pre-paint boot script to avoid a flash.
- **Performance:** output size is driven by detected classes, arbitrary values and safelisted ranges. Measure the compiled file and build time; do not optimize selector count while ignoring duplicated CSS or multiple builds.
- **Security:** compiled CSS and class names are public. Never place secrets, tokens or personal data in class names, custom properties or source maps. Never interpolate untrusted input into arbitrary properties such as `[background:url(...)]`.
- **Maintainability:** one build per page, one token vocabulary and one composition helper. Report duplicate Tailwind instances instead of layering a second configuration over them.

## Failure modes and recovery

| Failure | Likely cause | Recovery |
|---|---|---|
| Expected class has no CSS | Dynamic class construction, file ignored by detection, or wrong source root | Use a complete class name; add `@source` or `source("../src")`; confirm in compiled CSS. |
| Styles exist in dev but not production | Build does not run the Tailwind integration, or production uses a stale output file | Inspect the build config and emitted asset; run the real build command, not only the dev server. |
| Two different Tailwind versions or outputs | Duplicate dependency, monorepo hoisting or two integrations | Resolve a single version and one build per stylesheet; remove the redundant plugin or config. |
| Advice assumes v3 config in a v4 project | Major not discovered; `tailwind.config.js` mistaken for active config | Check `@import "tailwindcss"` and `@theme`; v4 ignores the JS config unless loaded with `@config`. |
| Upgrade changes spacing, rings, shadows or borders | v4 renamed scales and changed defaults | Apply the documented replacements (`shadow-sm`→`shadow-xs`, `ring`→`ring-3`, explicit border colors) and review the diff. |
| Component `<style>` block cannot use `@apply` | Separate CSS module or SFC scope lacks theme context | Add `@reference "../app.css"` or use `var(--color-*)` directly. |
| Dark mode flashes or never activates | Toggle class set after paint, or default media variant still in use | Add an inline pre-paint script and override `dark` with `@custom-variant`. |
| Container query variant does nothing | Parent lacks `@container`, or the wrong named container is targeted | Mark the intended parent and use the matching `@sm`, `@max-md` or `@sm/name` variant. |
| CSS file is far larger than expected | Broad `@source inline()` ranges, huge scanned trees or duplicated builds | Narrow sources and safelists; measure the compiled file before and after. |

If the installed version, build command, browser target or source tree cannot be established, report `blocked`, name the missing evidence, and keep the recommendation conditional.

## Verification and completion criteria

Use the project's own commands first, then targeted evidence:

- Run the real production build and confirm the Tailwind integration executes.
- Search the compiled CSS for every class or directive the change depends on.
- Inspect computed styles in the target browser at the declared viewports, themes and interaction states.
- Compare compiled CSS size and build time before and after when the change affects sources, tokens or variants.
- Run lint, type-check and the project's visual or component tests where they exist.
- Check keyboard focus, contrast in light and dark themes, forced-colors mode and reduced motion for changed surfaces.
- Confirm no second Tailwind build, stale committed output or untracked generated CSS was left behind.

Complete when the installed major and integration are recorded, the intended CSS is present, the rendered result matches the acceptance criteria, the declared browser matrix works, and the report lists commands, observed results and untested areas.

## Related first-party skills

Load only what the task needs; none is mandatory.

- Children: `tailwindcss-configuration`, `tailwindcss-components`, `tailwindcss-quality`. Select by the table above.
- `html-css`: page-level semantics, responsive behavior and the shared UI quality gate.
- `html-css-css`: cascade, layers, custom properties, logical properties and token contracts outside Tailwind's directive model.
- `frontend-components`: framework-neutral component contracts before expressing them with utilities.
- `frontend-accessibility`: a dedicated audit, keyboard model or assistive-technology test plan.
- `shadcn-ui`: copied component systems that consume Tailwind; use its customization and validation children rather than duplicating them here.
- `nextjs-frontend`: Next.js rendering and styling integration when the build path matters.
- `ui-ux-design` (planned), `frontend-performance` (planned): visual-language decisions and measured Web Vitals.

When a named skill is planned or unavailable, apply this family's method and record the gap.

## External recommendations

None. Official Tailwind CSS documentation plus the first-party capabilities cover this family. No external skill is required, and none should be bundled. If a project already uses an approved external recommendation, treat it as optional and keep these first-party rules as the fallback.

## Sources

- Tailwind CSS documentation, v4.3: Installation (Vite, PostCSS, CLI), Theme variables, Detecting classes in source files, Functions and directives, Dark mode, Responsive design, Adding custom styles, Compatibility and Upgrade guide. Accessed 2026-12-07.
- Version anchor recorded at authoring: `tailwindcss` 4.3.5 (`latest`) and 3.4.19 (`v3-lts`), with `@tailwindcss/vite`, `@tailwindcss/postcss` and `@tailwindcss/cli` at 4.3.5, checked 2026-12-07. Re-check the installed version before acting.
- Vite documentation, v8.4.1: Features (CSS, PostCSS, CSS Modules, pre-processors). Accessed 2026-12-07.
- PostCSS documentation, postcss.org/docs. Accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Architecture and version](references/architecture-and-version.md) | Deciding between v3 and v4, reading a mixed configuration, or planning a migration boundary. |
| [Build integration](references/build-integration.md) | Setting up or debugging Vite, PostCSS, CLI, monorepo sources, CSS modules or SFC style blocks. |
| [Failure modes](references/failure-modes.md) | Classes are missing, output is stale or oversized, or a migration changed rendering. |
| [Sources](references/sources.md) | Checking documentation versions, feature dates and the evidence rules for version-dependent claims. |
