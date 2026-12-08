---
name: testing-visual
description: "Detect unintended visual and accessibility change with reviewed screenshot baselines, a bounded viewport/theme/locale/state matrix and automated plus manual accessibility checks. Use when adding visual regression to a design system or page, when screenshots fail only in CI, or when automated accessibility checks need honest coverage. Does not own browser harness setup, journey design or accessibility implementation."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: testing
  category: testing-quality
  kind: capability
---

# Visual and accessibility regression testing

A visual test is evidence only when the rendering environment is deterministic, the baseline was reviewed, and an intentional change makes it fail. An accessibility scan is evidence only when its rule coverage and manual gaps are stated. This capability verifies appearance and accessibility outcomes; it does not design the fix or configure the browser harness.

## Purpose and activation

Activate when the task is to:

- add screenshot checks for a design system, component library or stable page;
- cover responsive breakpoints, light/dark/high-contrast themes, RTL or long-string locales;
- add automated accessibility checks to CI and decide which rules are reliable;
- explain why screenshots pass locally but fail in CI, or why a CSS change broke one breakpoint with no functional failure;
- review, update or quarantine visual baselines after a design change.

Outcome: a deliberately small set of surfaces and variants, deterministic rendering, reviewed baselines, a diff/update policy, automated accessibility results separated from manual checks, and an explicit statement of coverage and exclusions.

## When not to use

- The task is a Playwright locator, project or artifact-pipeline question: use the Playwright family (`playwright-setup`, `playwright-flows`, `playwright-operations`; all planned) or `testing-end-to-end`.
- The task is to implement keyboard access, focus management, semantics or contrast: use `frontend-accessibility`; this skill verifies, it does not design the fix.
- The task is a cross-page user journey with functional assertions: use `testing-end-to-end`; visual checks can run on that journey.
- The task is layout implementation, CSS architecture or motion design: use `html-css` or `frontend-layout`.
- The task is rendering performance or layout-shift measurement: use `performance`; add `frontend-performance` (planned) for browser-specific depth.
- The output is a generated document (PDF, invoice, report) whose pipeline differs: use the document-generation or backend testing skill; screenshot the rendered result only if appearance is the contract.
- A purely dynamic region cannot be stabilized or masked: exclude it explicitly rather than accepting constant noise.

## Project discovery

Record before writing a visual test:

1. **Surface and contract.** Components, pages, states and variants where appearance or accessibility is part of the contract. Exclude decorative or fully dynamic content.
2. **Rendering stack.** Framework, component library, Storybook or harness, CSS pipeline, fonts, icon system and client-side data.
3. **Browser and environment.** Installed browser versions, OS, device scale factor, font packages, GPU/software rendering and CI image. Baselines are environment-specific.
4. **Visual tooling.** Playwright screenshots, Vitest browser visual regression, Storybook test runner, Chromatic or another service. Read the config; APIs differ by major.
5. **Accessibility tooling.** axe-core or equivalent, integration package, rule tags, current violations and known exceptions.
6. **Product matrix.** Supported breakpoints, themes, locales, writing modes, zoom/reflow needs and target WCAG level. Use requirements, not a device catalog.
7. **Stability controls.** Clock, locale, timezone, random data, fonts, images, animation, lazy loading and third-party embeds.
8. **Acceptance.** Who reviews a baseline change, where snapshots are stored, and what the suite budget allows.

## Workflow

1. **Choose the smallest surface that contains the contract.** A component state is cheaper and less noisy than a full page; a page is appropriate when layout, composition or real data flow is the contract.
2. **Stabilize rendering.** Pin the browser/environment, load fonts deliberately, disable or freeze animation and transitions, hide the caret, freeze time and random data, and wait for images, fonts and layout before capture.
3. **Build a bounded matrix.** Add only the breakpoints, themes, locales and states that change the contract. Record why each variant exists.
4. **Capture and review the first baseline.** Treat it as a reviewed design artifact, not automatic truth. Note intentional differences from production and any masked region.
5. **Verify sensitivity.** Change a color, spacing, label or layout intentionally; confirm the test fails. Revert and confirm green. An insensitive visual test is decoration.
6. **Add automated accessibility checks.** Run the installed rules on each meaningful state, including dialogs, errors and empty states. Save the full result for triage and treat violations as defects.
7. **Add manual checks automation cannot replace.** Keyboard-only traversal, focus visibility and return, zoom/reflow, screen-reader smoke test, form errors, motion and timing.
8. **Operate the suite.** Review diffs in pull requests, update baselines only with a reason and an owner, quarantine flaky surfaces, and report coverage and exclusions.
9. **Report.** State the surfaces, variants, browser/renderer, baseline version, diff evidence, automated rule set, manual checks performed and what was not verified.

### Baseline strategy

| Surface | Catches | Noise | Use when |
|---|---|---|---|
| Component state | Visual regressions in a controlled contract | Low | Design system, isolated states, variants |
| Page region | Composition and layout of a section | Medium | A page section whose appearance is the contract |
| Full page | Whole-page layout and missing content | High | Stable pages with deterministic data |
| Full page with masking | Layout around dynamic regions | Medium | Timestamps, avatars, ads or live counters exist |
| Text/ARIA snapshot | Structure, names and roles | Low | Accessibility structure, not pixels |

Prefer the smallest surface that would fail for the defect you care about. A full-page screenshot of a live dashboard usually produces noise, not coverage.

### Rendering determinism

- Fix viewport, device scale factor, color scheme, locale, timezone and reduced-motion preference.
- Load fonts explicitly and wait for `document.fonts.ready` where the tool allows; a fallback font changes every measurement.
- Disable animations, transitions, carousels, videos and caret blinking. Freeze the clock and seeded random data.
- Wait for network idle, images decoded and layout stable before capture. Do not use a fixed sleep.
- Mask only truly dynamic regions; a large mask hides real regressions in the same area.
- Keep the baseline environment identical to the run environment: OS, browser, fonts, container image and rendering mode.
- Capture a stable state; if the page has loading, empty and error states, capture each deliberately.

### Diff thresholds and review

- `threshold` controls per-pixel color tolerance; `maxDiffPixels` controls the count. Both are tool-specific; verify the installed API.
- Prefer masking a dynamic region over raising a global threshold. A threshold large enough to absorb noise can hide a real color or spacing regression.
- Anti-aliasing, subpixel text and font hinting differ across platforms; pin the platform rather than tolerating a broad diff.
- Baselines are reviewed artifacts. A diff needs an owner, a reason and a visual inspection, not a bulk accept.
- Never run update mode automatically in CI. New or changed baselines should fail and be reviewed in a pull request.
- Store baselines with the test that owns them and review deletions; a removed baseline may mean lost coverage.

### Accessibility automation and manual checks

| Check | Automation | Manual |
|---|---|---|
| Accessible names and roles | Reliable for many controls | Meaningful alt text and link text |
| Form labels and error associations | Reliable when state is rendered | Error announcement and recovery flow |
| Landmarks and heading order | Reliable for structure | Reading order and page comprehension |
| Duplicate IDs | Reliable | Impact on assistive technology |
| Color contrast | Reliable in a real browser, unreliable in jsdom | Disabled, hover and error states |
| Keyboard operation | Not reliable | Tab, Shift+Tab, Enter, Space, Escape, arrows |
| Focus order and visibility | Partial | Focus return, sticky-header obstruction, route change |
| Screen-reader experience | Not covered | Name, state, announcement and task completion |
| Zoom and reflow | Partial | 200% text, 400% zoom, 320 CSS px reflow |
| Motion and timing | Partial | Reduced-motion behavior, pause/stop, flashing |

axe-core reports that it finds on average 57% of WCAG issues automatically and returns "incomplete" results where manual review is needed. A zero-violation scan is not a conformance claim.

### Matrix design

| Dimension | Choose from | Bound it by |
|---|---|---|
| Viewport | Product breakpoints, 320 CSS px reflow, wide layout | The breakpoints where layout actually changes |
| Theme | Light, dark, high contrast | Themes the product ships and supports |
| Locale / direction | Long-string locale, RTL, CJK | Locales with layout or translation risk |
| State | Default, loading, empty, error, disabled, long content | States where appearance or accessibility is contractual |
| Input | Keyboard focus, hover, expanded, selected | States that change visible or announced behavior |
| Motion | Reduced motion, animation end state | Only where motion is part of the contract |

A full cross-product explodes quickly. Choose a small set of representative combinations and record why each exists. Add a variant when a real defect class needs it, not because a device catalog lists it.

## Correctness, security, performance and operations

**Correctness.** A visual baseline is correct only for the environment and data that produced it. Verify sensitivity with a deliberate change. An accessibility scan is evidence for its configured rules, not proof of WCAG conformance.

**Security.** Never capture logged-in customer data, tokens, personal records, internal URLs or secrets into committed images. Use synthetic accounts and data, redact dynamic content, and review screenshots before committing. Treat visual artifacts as potentially sensitive.

**Performance.** Screenshots and browser scans are slower than unit tests. Keep the matrix bounded, reuse a browser context where the tool supports it, capture stable states rather than polling, and run heavy matrices on a schedule or a separate job. Do not turn a visual suite into a load test.

**Operations.** Pin the rendering environment and browser version. Review diffs in pull requests, keep an owner for each baseline, and quarantine flaky surfaces with a fix date. Report environment drift as a suite defect, not as a product regression.

## Failure modes and recovery

| Failure | Detection | Recovery |
|---|---|---|
| Baselines made on a different OS/browser/font set | Constant diffs on every run | Regenerate in the pinned CI image; compare environment metadata |
| Full-page capture of dynamic content | Every run differs | Mask dynamic regions or capture a stable component |
| Huge threshold or aggressive masking | Real layout change passes | Lower the threshold; mask narrowly; add a structural assertion |
| Update mode in CI | Regression accepted silently | Remove the flag; require review and a reason |
| Only the happy path is captured | Loading, empty, error and long-content bugs escape | Add the contractual states |
| Component tested with mocked CSS | Appearance differs from the real app | Render with the real cascade or a reviewed harness |
| Automated a11y treated as conformance | Serious issues remain after a green scan | Add keyboard, focus, zoom and screen-reader checks |
| Contrast scanned only in the default state | Hover, disabled or error state fails | Scan each meaningful state |
| Screenshot contains personal data | Customer content committed | Remove, rotate and replace with synthetic data |
| Unbounded matrix | Suite too slow, disabled or flaky | Bound variants to product requirements |
| Visual test is insensitive | Intentional change still passes | Fix the capture surface, wait or assertion; verify sensitivity |
| Blocked environment | Browser, fonts or baseline approval unavailable | Report blocked; do not claim coverage from skipped tests |

## Verification and completion criteria

Use the project's real commands and record the output:

- Focused visual run for the changed surface, then the full visual suite or the configured project.
- A deliberate visual change observed to fail the test, then reverted to green.
- Accessibility scan output for each meaningful state, with the rule set or tags recorded.
- Keyboard walkthrough: tab order, focus visibility, activation, Escape, focus return.
- Zoom/reflow check at 200% text and 320 CSS px where the product supports it.
- Environment record: browser, OS, fonts, device scale factor, container image and baseline version.
- Snapshot diff review or a link to the reviewed diff.

Complete when:

- each surface and variant has a stated reason tied to the contract;
- rendering is deterministic and the baseline environment matches the run environment;
- an intentional visual change makes the test fail;
- baselines are reviewed and update mode is not automatic in CI;
- automated accessibility results are separated from manual keyboard, zoom and screen-reader checks;
- the manual checks performed, the rule set and the exclusions are recorded;
- no personal data, secret or real customer content is captured;
- the report names what was not verified and does not claim WCAG conformance from automation alone.

## Related first-party skills

Load only what the task needs.

- `testing` — where visual and accessibility evidence fits the portfolio.
- `testing-end-to-end` — the journeys on which page-level checks run.
- `testing-test-data` — deterministic, privacy-safe content for screenshots.
- `testing-regression` — retaining a visual or accessibility regression after an incident.
- `playwright-setup`, `playwright-flows`, `playwright-operations` (planned) — screenshot APIs, projects, traces and artifact handling when Playwright is the tool.
- `frontend-accessibility` — semantic, keyboard, focus and assistive-technology method; this skill verifies outcomes.
- `frontend`, `frontend-layout`, `html-css` — the implementation and design standards being verified.
- `security` — redaction and safe handling of captured artifacts.
- `performance` — rendering cost and layout stability when that is the concern.

Do not duplicate harness configuration, journey design or accessibility implementation guidance.

## External recommendations

None. Use the official documentation of the installed visual-testing, browser and accessibility tooling. No hosted visual-review service, design-tool integration or screenshot vendor is assumed, bundled or required. If the project already uses one, treat it as optional; this skill's baseline, matrix and evidence rules remain the fallback.

## Sources

- Playwright, *Visual comparisons* (1.65.2; `toHaveScreenshot`, thresholds, `stylePath`, `--update-snapshots`; checked 2026-12-07): https://playwright.dev/docs/test-snapshots
- Playwright, *Accessibility testing* (1.65.2; `@axe-core/playwright`, tags, exclusions, attachments; checked 2026-12-07): https://playwright.dev/docs/accessibility-testing
- Deque, *axe-core* README (4.14.1; average 57% of WCAG issues, incomplete results, jsdom contrast limitation; checked 2026-12-07): https://github.com/dequelabs/axe-core
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024 (checked 2026-12-07): https://www.w3.org/TR/WCAG22/
- W3C WAI, *How to Meet WCAG 2.2* quick reference, updated 22 September 2025 (checked 2026-12-07): https://www.w3.org/WAI/WCAG22/quickref/
- MDN, *`prefers-reduced-motion`* (checked 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- Storybook, *Visual tests* (checked 2026-12-07; verify the installed Storybook major): https://storybook.js.org/docs/writing-tests/visual-testing
- Vitest, *Visual Regression Testing* (v5.1.2 browser mode; checked 2026-12-07): https://vitest.dev/guide/browser/visual-regression-testing
- npm registry, `@playwright/test` 1.65.2, `axe-core` 4.14.1 at 2026-12-07: https://registry.npmjs.org/@playwright%2ftest/latest

Version-dependent note: screenshot APIs, diff options, browser rendering, font packages and axe rules change by version and environment. Discover the installed versions and pin the rendering environment before trusting a baseline.

## Reference map

| File | Load when |
|---|---|
| [Baselines](references/baselines.md) | Choosing surfaces, making rendering deterministic, setting thresholds and governing baseline review and updates |
| [Matrix](references/matrix.md) | Selecting breakpoints, themes, locales, states and input modes without an unbounded cross-product |
| [Accessibility](references/accessibility.md) | Combining axe-style rules with manual keyboard, focus, zoom and screen-reader checks and mapping to WCAG |
| [Failure modes](references/failure-modes.md) | Diagnosing environment drift, flake, masking, false conformance and unsafe artifacts |
| [Sources](references/sources.md) | Checking a version-specific screenshot or axe behavior, source date or conformance claim |
