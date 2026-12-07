---
name: html-css
description: "Implement or review standards-based web interfaces: semantic HTML, maintainable CSS architecture, responsive layout and accessible motion. Use when a page-level task spans structure, styling, layout or animation and the right html-css capability is not yet selected, or when a broad UI quality review is needed. Not for framework component architecture, routing, backend work, or a deep single-concern accessibility audit."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: html-css
  category: web-frontend
  kind: domain
---

# HTML and CSS

## Purpose and activation

Produce a web interface that is correct without JavaScript where possible, understandable to assistive technology, resilient from 320 CSS pixels to wide viewports, and maintainable without a specific framework. This family is an entry point: it frames the page-level problem, selects the narrowest child capability, and keeps the shared rules consistent.

Activate when:

- A request spans markup, styling, layout or motion and the dominant concern is not yet clear.
- A page or component must be reviewed for semantic structure, responsive behavior, focus order, contrast or reduced motion.
- Existing HTML/CSS is hard to change because of specificity conflicts, fixed widths, duplicated breakpoints or unowned global styles.
- A design is being implemented from a mockup and the browser-support and accessibility strategy must be chosen.

Deactivate when the task resolves to one child capability, or when the work belongs to a framework, backend or dedicated audit skill.

## When not to use

| Situation | Use instead |
|---|---|
| Component state, props, composition, hydration or framework rendering | `frontend-components` and the detected framework skill |
| Routes, breadcrumbs, deep links or focus management across navigation | `frontend-navigation` (planned) |
| A dedicated WCAG audit, screen-reader test plan or conformance report | `frontend-accessibility` |
| Web Vitals, bundle size, image optimization or rendering profiles | `frontend-performance` (planned) |
| Visual language, typography scale, brand or interaction design | `ui-ux-design` (planned) |
| Form persistence, authentication, authorization, CSRF or server validation | `backend`, `authentication-authorization` (planned), `security-web-security` (planned) |
| One narrow concern such as a form label, a cascade conflict or a card grid | The matching child skill directly |

This family does not choose a framework, install tooling, configure hosting or replace a product design decision.

## Project discovery

Establish these before proposing changes. Record observed facts and mark unknowns.

| Area | Evidence to collect |
|---|---|
| Browser matrix | `browserslist`, support policy, analytics, test-browser versions. State the oldest browser that must work. |
| HTML delivery | Server-rendered, static, client-rendered or hybrid. Where does the first meaningful markup come from? |
| CSS pipeline | Plain CSS, Sass, PostCSS, Tailwind, CSS modules, CSS-in-JS, component library. Build and purge steps. |
| Architecture | Global entry points, cascade layers, design tokens, breakpoints, reset/normalize policy, third-party CSS. |
| Accessibility target | WCAG version and level, project conventions, known assistive-technology matrix. Default to WCAG 2.2 AA when the project has no stated target. |
| Content | Languages, writing modes, RTL support, long translations, user-generated text, zoom and text-resize requirements. |
| Performance | CSS and font budget, critical CSS, layout-shift constraints, animation frame budget. |
| Acceptance | The observable result, the viewports and input methods to test, and who confirms the design. |

Read-only discovery, run only where the files exist:

```bash
node -p "JSON.stringify(require('./package.json').browserslist ?? null)"
rg -n '"browserslist"|postcss|tailwind|sass|styled-components|@layer|container-type|prefers-reduced-motion' package.json src
rg -n '<html|<main|<form|<button|aria-|role=' src --glob '*.{html,jsx,tsx,vue,svelte}'
```

Do not infer browser support from the developer's machine, and do not assume a design token exists because the design system normally has one.

## Workflow

1. **Restate the outcome.** Name the page or component, the user task, the target browsers and the acceptance evidence.
2. **Capture a baseline.** Record the current markup outline, computed styles, screenshots at the declared viewports, console errors and existing automated checks. A red baseline is reported before editing.
3. **Classify the concern.** Decide whether the work is primarily document semantics, CSS architecture, layout, motion, or a genuine mix. A mix is expected at family level.
4. **Select the smallest child set.** Use the table below. Do not load every child because the task touches a page.
5. **Fix structure before appearance.** Correct the document outline, landmarks, labels and reading order first; styling a broken structure hides the defect.
6. **Choose progressive enhancement.** Core content and navigation work without JavaScript. Add enhancement behind feature queries or script checks.
7. **Change in one coherent increment.** Prefer the smallest markup/CSS change that satisfies the acceptance criteria. Keep unrelated refactors out.
8. **Verify in the browser matrix.** Use the project's runner plus manual keyboard, zoom and reduced-motion checks. Record what was not tested.
9. **Report.** State the artifact, evidence, remaining risk and whether the work is complete or blocked.

### Child selection

| Child | Select when | Do not select when |
|---|---|---|
| `html-css-html` | Document structure, landmarks, headings, forms, labels, tables, media or native interactive elements are the concern. | The markup is fixed and only presentation changes. |
| `html-css-css` | Cascade conflicts, layers, specificity, custom properties, logical properties, color or theme tokens are the concern. | The visual result is correct and only the grid structure is wrong. |
| `html-css-layouts` | Grid, Flexbox, container queries, breakpoints, overflow, intrinsic sizing or responsive type are the concern. | The layout is correct and the issue is motion or semantics. |
| `html-css-motion` | Transitions, keyframe animation, reduced motion, view transitions or animation performance are the concern. | Motion is incidental to a layout or form fix. |
| Fallback: this family | The child is unavailable, or the task genuinely spans several concerns. | A child exists and matches the dominant concern. |

Only load a child that exists in the installed set. When it is unavailable, apply the family checklist and say which specialist guidance was missing; do not improvise detailed child guidance from memory.

### Decision points

- **Semantics versus ARIA.** Prefer a native element with the right behavior. Add ARIA only to fill a real gap, and never to compensate for a non-interactive element that should be a button or link.
- **Global versus local CSS.** Put resets, tokens and base typography in explicit layers. Keep component styles near the component and avoid new global selectors.
- **Fluid versus stepped layout.** Use fluid sizing within a range and step at content-driven breakpoints. Do not chase device names.
- **Motion on by default versus opt-in.** Add non-essential motion only when `prefers-reduced-motion: no-preference`; keep essential state feedback.
- **Refactor versus contain.** If a global rule change would affect unrelated pages, contain the fix and report the broader issue instead of rewriting the design system.

## Correctness, accessibility and performance

- **Semantics:** one `<main>`, meaningful landmarks, a logical heading outline, native controls, and a visible-on-focus skip link. Do not use `div`/`span` with click handlers where a button or link is correct.
- **Keyboard and focus:** every interactive element is reachable and operable, focus is visible and not obscured, and focus order matches reading order. Test with Tab, Shift+Tab, Enter and Space.
- **Perception:** text contrast at least 4.5:1 (3:1 for large text), non-text UI boundaries at least 3:1, information never conveyed by color alone, and content usable at 200% text size and 400% zoom.
- **Responsive:** content reflows at 320 CSS pixels without two-dimensional scrolling, except for genuinely two-dimensional content such as data tables or maps. Use logical properties for spacing and sizing.
- **CSS architecture:** declare `@layer` order once, keep specificity low, avoid `!important` outside narrow utilities or third-party overrides, and keep tokens in custom properties with documented fallbacks.
- **Motion:** respect `prefers-reduced-motion`, avoid autoplaying parallax or zoom, provide a pause mechanism for movement longer than five seconds, and never flash more than three times per second.
- **Performance:** keep critical CSS small, load fonts with a deliberate strategy, reserve image dimensions, animate only compositor-friendly properties, and measure rather than assume.
- **Security:** CSS and HTML are public. Never put secrets or sensitive data in markup, class names, custom properties or source maps. Sanitize untrusted HTML, avoid untrusted CSS injection, and use `rel="noopener"` on new-tab links.
- **Version-dependent advice:** cascade layers, container queries, `:has()`, subgrid, view transitions and `@starting-style` depend on the browser matrix. Verify support with the target browsers and use `@supports` or a graceful fallback.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Styling a broken document outline | Fix landmarks, headings, labels and reading order first; then re-evaluate the visual change. |
| `!important` or deep selectors added to win a conflict | Move the rule into the correct layer, lower specificity with `:where()`, or scope the component; remove the escalation. |
| Fixed pixel widths that break at 320 px or 200% text | Replace with `min()`, `max-width`, `minmax(0, 1fr)` or intrinsic sizing; retest at the smallest viewport. |
| Hover-only interaction | Add focus and keyboard equivalents; do not hide essential content behind hover. |
| Animation ignores user preference | Gate non-essential motion behind `prefers-reduced-motion: no-preference`; test with the OS or DevTools emulation. |
| Mobile viewport looks correct but desktop zoom fails | Test browser zoom separately from responsive mode; responsive mode does not simulate text zoom or reflow. |
| Design token missing or changed silently | Read the token source, provide a fallback, and report the drift instead of hardcoding a color. |
| Unverified accessibility claim | State which automated and manual checks ran; do not claim screen-reader or conformance results that were not observed. |

If the required browser, device, assistive technology or design reference is unavailable, report `blocked`, name the missing artifact, and leave the recommendation conditional.

## Verification and completion criteria

Use the project's own checks first, then targeted manual evidence:

- HTML validity and duplicate-ID checks with the project validator or an HTML validator.
- Automated accessibility scan (for example axe) with the understanding that it covers only a subset of WCAG.
- Keyboard walkthrough of the changed flow, including focus visibility, focus order, Escape behavior and no keyboard trap.
- Viewports at 320, 768 and 1280 CSS pixels, plus 200% text size and 400% zoom.
- `prefers-reduced-motion: reduce` and `no-preference` runs.
- RTL or long-translation smoke test when the project supports them.
- Visual or computed-style assertions for the changed states, not only a screenshot of the happy path.

Complete when the stated acceptance criteria are met, the changed surface works in the declared browser matrix, keyboard and zoom checks pass, no new automated violations are introduced, and the report lists commands, observed results and untested areas.

## Related first-party skills

Load only what the task needs; none is mandatory.

- Children: `html-css-html`, `html-css-css`, `html-css-layouts`, `html-css-motion` (all ready in this repository). Select by the table above.
- `frontend`: broader UI implementation, framework detection and component conventions. Load when the task needs application-level composition.
- `frontend-accessibility`: a dedicated audit, assistive-technology test plan or conformance report. Load when accessibility is the deliverable, not a quality gate.
- `frontend-performance` (planned): measured Web Vitals, bundles or rendering budgets.
- `frontend-components`: component contracts. `frontend-navigation` (planned): routing behavior.
- `software-engineering`: risk, verification and reporting discipline when the change is part of a larger engineering task.
- `testing-end-to-end` (planned): browser-test strategy and stable selectors when the acceptance path needs automation.

When a named skill is planned or unavailable, apply this family's method and record the gap.

## External recommendations

None. The four first-party capabilities cover this family. No external skill is required, and none should be bundled. If a project already uses an approved external recommendation, treat it as optional and keep these first-party rules as the fallback.

## Sources

- WHATWG HTML Living Standard, last updated 5 December 2026, accessed 2026-12-07.
- W3C, Web Content Accessibility Guidelines (WCAG) 2.2, W3C Recommendation 12 December 2024, accessed 2026-12-07.
- W3C WAI, How to Meet WCAG 2.2 quick reference, updated 22 September 2025, accessed 2026-12-07.
- MDN Web Docs, HTML, last modified 11 September 2026, accessed 2026-12-07.
- MDN Web Docs, CSS, last modified 24 November 2026, accessed 2026-12-07.
- MDN Web Docs, Container queries, last modified 8 July 2026; Cascade layers (`@layer`), last modified 20 April 2026; `prefers-reduced-motion`, last modified 10 June 2026.
- W3C CSS Cascading and Inheritance Level 5, Candidate Recommendation Snapshot 13 January 2022, accessed 2026-12-07.
- W3C CSS Containment Module Level 3, Working Draft 18 August 2022, accessed 2026-12-07.
- W3C CSS Grid Layout Module Level 2, Candidate Recommendation Draft 26 March 2025, accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| `references/selection.md` | Choosing between the four children, scoping a mixed page task, or reviewing the family workflow in detail. |
| `references/cross-cutting-checklist.md` | Running the page-level quality gate across semantics, responsiveness, accessibility, performance and security. |
| `references/sources.md` | Checking source editions, feature dates and the evidence rules for version-dependent claims. |
