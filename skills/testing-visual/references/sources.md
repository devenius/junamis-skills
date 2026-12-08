# Visual and accessibility sources and version gates

## When to load this reference

Load when a claim depends on screenshot behavior, a browser rendering detail, axe rule coverage, a WCAG success criterion or an accessibility conformance statement, or when recording the evidence for a visual change. Use it to separate stable verification principles from version- and environment-specific behavior.

## What is stable and what is versioned

| Stable | Version- or environment-dependent |
|---|---|
| A baseline must be reviewed before it is trusted | Screenshot API names and diff defaults |
| The rendering environment must match the baseline | Which fonts and browser builds CI has |
| A visual test must fail for an intentional change | Threshold and masking options |
| A baseline update is a code review | Update-mode flags and snapshot paths |
| Automated accessibility rules cover only a subset | Rule IDs, tags and incomplete results |
| Keyboard, focus, zoom and screen-reader checks are manual | Browser and assistive-technology behavior |
| A WCAG conformance claim needs scoped evidence | Which success criteria the target requires |
| Captured artifacts can contain personal data | Tool-specific trace and video retention |

Do not present a stable principle as a tool feature, or a tool default as a standards requirement.

## Screenshot claims

| Claim | Source | Gate |
|---|---|---|
| Playwright compares screenshots with `toHaveScreenshot` | Playwright, *Visual comparisons* | Confirmed on 1.65.2 docs; verify installed version |
| First execution writes a reference; later runs compare | Playwright, *Visual comparisons* | Behavior is tool-specific |
| Rendering varies by OS, browser, settings, hardware and headless mode | Playwright, *Visual comparisons* | Generate and compare in the same environment |
| `threshold` is the perceived color difference per pixel, default 0.2 | Playwright, *Visual comparisons* | Verify the installed version before quoting a default |
| `maxDiffPixels` is unset by default | Playwright, *Visual comparisons* | Tool-specific; do not assume across tools |
| `stylePath` injects CSS to hide dynamic elements | Playwright, *Visual comparisons* | Narrow the CSS to volatile regions |
| `--update-snapshots` rewrites references | Playwright, *Visual comparisons* | Never automatic in CI |
| Snapshot names include browser and platform by default | Playwright, *Visual comparisons* | Project configuration changes the name |

## Accessibility claims

| Claim | Source | Gate |
|---|---|---|
| axe-core finds on average 57% of WCAG issues automatically | Deque, *axe-core* README | Vendor claim; cite as an average, not a per-page guarantee |
| axe returns "incomplete" where manual review is needed | Deque, *axe-core* README | Treat incomplete as manual work |
| `color-contrast` is known not to work with jsdom | Deque, *axe-core* README | Verify contrast in a real browser |
| Playwright integrates axe through `@axe-core/playwright` | Playwright, *Accessibility testing* | Verify the installed package version |
| `withTags` limits rules to WCAG tags | Playwright, *Accessibility testing* | Tags depend on the axe-core version |
| `exclude` removes an element and its descendants from all rules | Playwright, *Accessibility testing* | Prefer a narrower rule disable or a fix |
| Snapshotting the full violations array is fragile | Playwright, *Accessibility testing* | Snapshot a fingerprint instead |
| Automated tests cannot detect all WCAG violations | Playwright, *Accessibility testing* | Pair with manual checks |

## WCAG claims

| Claim | Source | Gate |
|---|---|---|
| WCAG 2.2 is a W3C Recommendation dated 12 December 2024 | W3C, *WCAG 2.2* | Confirm the target version, not "latest" |
| WCAG 2.2 adds focus not obscured, dragging alternatives, target size, consistent help, redundant entry and accessible authentication | W3C, *WCAG 2.2* / WAI quick reference | A 2.1 target does not automatically require them |
| Reflow at 320 CSS px and 400% zoom is SC 1.4.10 | W3C, *WCAG 2.2* | Check the exact criterion and exceptions |
| Text resize to 200% is SC 1.4.4 | W3C, *WCAG 2.2* | Check the exact criterion |
| Text contrast is 4.5:1 (3:1 for large text) and non-text contrast is 3:1 | W3C, *WCAG 2.2* | Check the applicable criterion, not a blanket number |
| Content on hover or focus must be dismissible, hoverable and persistent | W3C, *WCAG 2.2*, SC 1.4.13 | Verify with keyboard and pointer |
| A zero-violation axe scan is not conformance | Deque; W3C WAI | State automated and manual evidence separately |

## Evidence ledger

Record for each visual or accessibility claim:

- the source URL and access date;
- the installed Playwright, axe-core, browser and OS versions;
- the rendering environment (fonts, device scale factor, headless mode);
- the command and the surface/variant captured;
- the automated rule set or tags;
- the manual checks and assistive-technology combination;
- known exceptions, owner and expiry;
- what was not verified.

Example entry:

> Claim: the checkout button meets the configured WCAG A/AA rule set.
> Source: axe-core 4.14.1 rules via `@axe-core/playwright`, accessed 2026-12-07.
> Evidence: scan of default, error and disabled states in Chromium on the pinned CI image; no violations, two incomplete results reviewed manually.
> Manual: keyboard walkthrough and one screen-reader pass recorded.
> Limit: hover state and high-contrast mode were not tested.

## Citation rules

- Cite the official Playwright, axe-core or W3C page before a blog or vendor summary.
- Include the version, platform and access date for anything that can change.
- Mark a claim as unverified when the installed version or environment was not checked.
- Do not claim a screenshot, scan or manual check was performed unless it was.
- Do not generalize a vendor average (57%) to a specific page or claim.
- Do not call an automated result "WCAG conformance"; name the rules and the manual scope.
- Replace dead or unstable links with the official source and note the substitution.
- Distinguish a design-system baseline from a production page baseline; they prove different contracts.

## Source freshness

Re-check before relying on:

- screenshot APIs, defaults and update flags when Playwright, Vitest or Storybook changes major;
- browser rendering and font packages when the CI image changes;
- axe-core rule IDs, tags and incomplete behavior when axe-core changes;
- WCAG criteria when the target version changes;
- assistive-technology behavior when the support matrix changes.

A stale command or rule set looks authoritative while silently testing the wrong thing.

## Sources

- Playwright, *Visual comparisons* (1.65.2; checked 2026-12-07): https://playwright.dev/docs/test-snapshots
- Playwright, *Accessibility testing* (1.65.2; checked 2026-12-07): https://playwright.dev/docs/accessibility-testing
- Playwright, *Emulation* (1.65.2; viewport, color scheme, locale, timezone, reduced motion; checked 2026-12-07): https://playwright.dev/docs/emulation
- Deque, *axe-core* README (4.14.1; checked 2026-12-07): https://github.com/dequelabs/axe-core
- Deque, *axe-core rule descriptions* (checked 2026-12-07): https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024 (checked 2026-12-07): https://www.w3.org/TR/WCAG22/
- W3C WAI, *How to Meet WCAG 2.2*, updated 22 September 2025 (checked 2026-12-07): https://www.w3.org/WAI/WCAG22/quickref/
- W3C WAI, *ARIA Authoring Practices Guide* (checked 2026-12-07): https://www.w3.org/WAI/ARIA/apg/
- MDN, *`prefers-reduced-motion`* (checked 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- Storybook, *Visual tests* (checked 2026-12-07; verify the installed major): https://storybook.js.org/docs/writing-tests/visual-testing
- Vitest, *Visual Regression Testing* (v5.1.2 browser mode; checked 2026-12-07): https://vitest.dev/guide/browser/visual-regression-testing
- npm registry, `@playwright/test` 1.65.2 and `axe-core` 4.14.1 at 2026-12-07: https://registry.npmjs.org/@playwright%2ftest/latest
