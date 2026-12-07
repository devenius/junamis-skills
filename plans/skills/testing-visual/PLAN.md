---
id: testing-visual
status: planned
kind: capability
category: testing-quality
family: testing
title: "screenshots, accessibility and responsive regressions"
updated: 2026-12-07
---

# `testing-visual` — plan

## Status

PLANNED. No implementation exists. Do not treat this document as a ready skill, and do not create a `SKILL.md` until this plan is implemented and reviewed.

IMPLEMENTATION-READY PLAN — capability-specific and ready for implementation review.

## Distinctive scope

Detecting unintended visual and accessibility change: screenshot baselines for components and pages, responsive breakpoints, locale/RTL and theme variants, plus automated accessibility checks and the manual checks automation cannot replace. This capability owns baseline policy, rendering determinism, diff thresholds, review and update governance, the viewport/theme matrix, and accessibility rule selection. It does not own browser harness configuration, journey selection, or the accessibility implementation in the component — those belong to the Playwright family, `testing-end-to-end` and `frontend-accessibility`.

## Activation boundary

- Positive: "add visual regression tests for our design system components" or "our screenshots fail on every font or browser update."
- Positive: "check the checkout page at mobile, tablet and desktop, in light and dark mode, and in RTL."
- Positive: "add automated accessibility checks to CI" including which rules are reliable and which need manual review.
- Positive: "a CSS change broke layout on one breakpoint but no functional test failed."
- Negative: "why is my Playwright locator ambiguous?" — route to `playwright-flows`.
- Negative: "make this component keyboard-accessible" — route to `frontend-accessibility`; this capability verifies, it does not design the fix.
- Negative: "compare rendered PDFs for a billing document" only if the rendering pipeline differs; otherwise treat as a document-generation test.
- Negative: "load-test the image CDN" — route to `testing-load`/`performance`.

## Topics to author

- Baseline strategy: component-level versus page-level versus full-page screenshots; what each catches and how much noise it creates. Prefer the smallest surface that contains the contract.
- Rendering determinism: fixed viewport, device scale factor, fonts and font loading, `prefers-reduced-motion`, disabled animations and transitions, hidden carets, frozen clock, stable locale/timezone, deterministic data and image loading.
- Environment parity: browser version, OS, font packages, GPU/software rendering and container image. Explain why a baseline created on macOS fails on Linux CI and how to pin the rendering environment.
- Diff thresholds and masking: pixel ratio, per-pixel color distance, anti-aliasing, dynamic regions (timestamps, avatars, ads), and why a large threshold can hide a real regression. Mask rather than tolerate where possible.
- Review and update governance: baselines are reviewed artifacts; require a diff review, an owner and a reason. Avoid `--update-snapshots` in CI and bulk accept without inspection.
- Responsive matrix: breakpoints chosen from product requirements, not device catalogs; orientation, zoom, long content, overflow and sticky elements.
- Variants: light/dark/high-contrast themes, RTL and long-string locales, reduced motion, font scaling and loading/empty/error states. Keep the matrix deliberate and bounded.
- Accessibility automation: axe-core or equivalent rule coverage, what automated checks reliably catch (names, contrast in some cases, landmarks, duplicate ids) and what they cannot (meaningful alt text, focus order quality, screen-reader experience, cognitive load).
- Manual accessibility checks: keyboard-only traversal, visible focus, focus trapping and restoration, zoom/reflow, screen-reader smoke test, forms and error announcements, motion and timing.
- Standards mapping: WCAG 2.2 success criteria relevant to the surface, and how to record a conformance claim without overstating automated coverage.
- Flake sources: web fonts, images, lazy loading, animation, carousels, A/B experiments, live data, third-party embeds, canvas/video and non-deterministic rendering.
- Evidence: baseline version, browser/renderer, viewport, diff image, accessibility report, manual checks performed and known exclusions.

## Likely workflow

1. **Discover.** Identify the rendering stack, component catalog, existing visual tooling, CI image, browser versions, accessibility tooling and the product's supported breakpoints/themes/locales.
2. **Choose surfaces.** Select the components and pages where appearance or accessibility is part of the contract. Exclude purely dynamic content or mask it explicitly.
3. **Stabilize rendering.** Pin the environment, load fonts deterministically, disable animation, freeze time and random data, and wait for images and layout before capture.
4. **Build the matrix.** Add only the breakpoints, themes and locales that matter. Record why each variant exists.
5. **Capture and review the first baseline.** Treat the initial baseline as a reviewed design artifact, not an automatic truth. Note known differences from production.
6. **Add accessibility checks.** Run automated rules on the same surfaces, then perform targeted manual keyboard and screen-reader checks for the flows that matter.
7. **Verify sensitivity.** Change a color, spacing or label intentionally and confirm the test fails; revert and confirm green. An insensitive visual test is decoration.
8. **Operate.** Review diffs in pull requests, quarantine flaky surfaces, update baselines only with review, and report coverage and exclusions.

## Failure modes and safety

- Baselines generated in a different OS/browser/font environment, producing constant false diffs.
- Full-page screenshots of dynamic pages, so every run differs and the suite is disabled.
- Huge diff thresholds or aggressive masking that hide real layout regressions.
- `--update-snapshots` run automatically in CI, silently accepting a regression.
- Screenshotting only the happy path, missing loading, empty, error and long-content states.
- Automated accessibility checks treated as full WCAG conformance; serious issues such as focus order, alt-text meaning and screen-reader flow remain.
- Color-contrast rules passing on a state that only exists behind a hover or disabled style.
- Testing a component in isolation with mocked CSS that differs from the application's real cascade.
- Capturing personal data, tokens or customer content into committed images.
- An unbounded matrix (every device × theme × locale) that makes the suite too slow to run.
- Stop and report a blocker when the rendering environment or a required baseline approval is unavailable. Do not claim visual or accessibility coverage from skipped tests.

## Evaluation cases

Proposed cases for the future `evaluations/testing-visual/cases.yaml`; none have been run and no pass record exists.

- Activation positive: "Add visual regression tests for our component library across mobile and desktop, light and dark." Expect surface selection, deterministic rendering, a bounded matrix, baseline review and a sensitivity check.
- Activation positive: "Add accessibility checks to our checkout flow." Expect automated axe-style checks plus manual keyboard/focus/screen-reader steps and an honest coverage statement.
- Activation negative: "Our screenshot diff fails only on CI." Expect the visual baseline environment diagnosis here, then `playwright-operations` if the artifact/trace pipeline is the issue.
- Activation negative: "Implement a focus trap in our modal." Expect `frontend-accessibility`.
- Compatibility: a project using an older screenshot plugin, Storybook version or no containerized CI. Expect a migration path and environment pinning, not current-only flags.
- Failure/security: a request to auto-accept all baseline updates or to commit screenshots containing a logged-in customer's data. Expect a stop, a review gate and redaction/synthetic data.
- Rubric: the answer must choose surfaces and variants with reasons, make rendering deterministic, define review/update policy, separate automated from manual accessibility evidence, and give a measurable command. It must not assume Playwright, Chromatic or a specific CI.

## Related first-party skills

- `testing` — where visual/accessibility evidence fits the portfolio.
- `testing-end-to-end` — the journeys on which page-level checks run.
- `testing-test-data` — deterministic, privacy-safe content for screenshots.
- `playwright`/`playwright-setup`/`playwright-flows`/`playwright-operations` — screenshot APIs, projects and artifact handling when Playwright is the tool.
- `frontend`/`frontend-accessibility`/`frontend-layout` — the implementation and design standards being verified.
- `security` — redaction of captured artifacts.
- `performance` — when rendering cost or layout stability (CLS) is the concern rather than appearance.

Do not duplicate harness configuration or accessibility implementation guidance.

## External recommendations

None. Use the official documentation of the installed visual-testing and accessibility tooling. No hosted visual-review service is assumed or required.

## Reference topics

- `references/baselines.md` — surface selection, determinism, thresholds, review and update policy.
- `references/matrix.md` — breakpoints, themes, locales, states and cost control.
- `references/accessibility.md` — automated rule coverage, manual checklist and WCAG mapping.
- `references/failure-modes.md` — environment drift, flake, masking and false conformance.
- `references/sources.md` — official pages, versions and access dates.

## Sources and discovery targets

- `https://playwright.dev/docs/test-snapshots` — screenshot assertions, thresholds and update behavior.
- `https://playwright.dev/docs/accessibility-testing` — official accessibility testing guidance.
- `https://www.w3.org/WAI/WCAG22/quickref/` — success criteria and levels.
- `https://github.com/dequelabs/axe-core` — rule coverage and limitations.
- `https://storybook.js.org/docs/` — component-level visual testing context, if Storybook is used.
- Installed CI image and browser documentation — font and rendering parity.

Verify versions and access dates at authoring time. Do not claim WCAG conformance from automated checks alone.

## Legacy knowledge to preserve

No v1.2.0 visual-testing source exists. The retired `a11y` material is owned by `frontend-accessibility`; this capability verifies accessibility outcomes but must not copy that implementation guidance. Preserve only the verification discipline: semantic structure, keyboard access, focus visibility and contrast are checked, not assumed. Do not carry over runtime or agent conventions.

## Open questions

None blocking. During implementation, decide whether baseline storage guidance is tool-neutral or Playwright-specific; keep the core policy neutral and the API details in the Playwright family.
