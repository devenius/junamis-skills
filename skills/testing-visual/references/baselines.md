# Visual baselines and rendering determinism

## When to load this reference

Load when creating the first screenshot baseline, choosing between component and page capture, diagnosing constant diffs, setting diff thresholds, or deciding who may update a baseline and why. It covers the baseline lifecycle, not the viewport/theme matrix or accessibility rules.

## Choosing the capture surface

| Surface | What it proves | Noise | Prefer when |
|---|---|---|---|
| Component in a harness | The component's own visual contract | Low | Design system, variants, isolated states |
| Page region | A section's composition and layout | Medium | The section is the contract; surrounding chrome is stable |
| Full page | Whole-page layout, missing content, ordering | High | Stable page with deterministic data |
| Full page with masking | Layout around known dynamic regions | Medium | Live data, timestamps, avatars or counters exist |
| ARIA/text snapshot | Structure, names, roles, text order | Low | Accessibility structure, not pixels |

The smallest surface that would fail for the defect is usually the right one. A full-page shot of a live dashboard detects everything weakly and nothing precisely.

## Rendering determinism checklist

- [ ] Viewport width, height and device scale factor are fixed.
- [ ] Color scheme, locale, timezone and reduced-motion preference are fixed.
- [ ] Fonts are loaded from the project, and capture waits for them; no fallback font.
- [ ] Animations, transitions, carousels, videos and blinking carets are disabled or frozen.
- [ ] The clock and random data are frozen; seeded data is stable.
- [ ] Images, icons and lazy content are loaded and decoded before capture.
- [ ] Layout is stable; no fixed sleep is used as the wait mechanism.
- [ ] Dynamic regions are masked narrowly, not hidden wholesale.
- [ ] Hover, focus and scroll position are reset to a known state.
- [ ] The baseline and run use the same browser, OS, fonts and container image.

A screenshot taken before fonts or images settle is a snapshot of a race, not a design.

## Environment parity

Browser rendering varies with OS, browser version, font packages, device scale factor, GPU versus software rendering, headless mode, power state and available memory. Playwright's own documentation warns that rendering can differ across host OS, version, settings, hardware and headless mode, and recommends generating and comparing in the same environment.

| Drift source | Symptom | Control |
|---|---|---|
| Different OS | Text metrics, anti-aliasing, scrollbars | Pin the CI image and generate there |
| Different browser build | Layout, font fallback, compositing | Pin the browser version |
| Missing font | Every text block shifts | Install the project's fonts in the image |
| Device scale factor | Blurrier or larger pixels | Fix `deviceScaleFactor` per project |
| GPU vs software | Shadows, gradients, video frames | Pin the rendering mode |
| Locale/timezone | Dates, numbers, first day of week | Fix locale and timezone |
| Theme preference | Wrong palette | Set color scheme explicitly |

A baseline created on a developer laptop and compared on Linux CI is a false-diff generator. Regenerate in the pinned environment; do not raise the threshold to compensate.

## Waiting for stability

Use the tool's auto-waiting and explicit readiness conditions:

- wait for the network to settle where the page depends on it;
- wait for `document.fonts.ready` where the API allows;
- wait for images to decode and layout to stop changing;
- assert the final visible state before capture, not an arbitrary delay;
- disable animation through the test stylesheet or media emulation;
- capture after the page reaches the intended state (default, loading, empty, error).

A fixed sleep is either too short (flake) or too long (slow). Replace it with a condition.

## Thresholds and masking

Playwright's `toHaveScreenshot` uses pixelmatch; `threshold` is the acceptable perceived color difference per pixel, and `maxDiffPixels` is the acceptable count. Defaults and option names are version-specific; verify the installed API.

| Control | Use | Risk |
|---|---|---|
| `threshold` | Small tolerance for anti-aliasing | Too high hides color and contrast changes |
| `maxDiffPixels` | Small allowance for subpixel noise | Too high hides a real layout shift |
| `maxDiffPixelRatio` | Proportional allowance on large images | Large pages can hide a local regression |
| `stylePath` | Hide or freeze dynamic elements | Broad CSS can hide the area under test |
| `mask` | Cover specific dynamic regions | Mask grows until it covers the contract |
| Animations disabled | Remove motion noise | Hides animation defects; test those separately |
| Font loading | Remove text shift | A fallback font can still slip through |

Mask narrowly and document each mask. Prefer a structural or text assertion alongside the image when the region matters.

## Baseline review and update governance

A baseline is a reviewed artifact:

1. **First baseline:** review it against the design and the real product. Note intentional differences (test data, environment, known gaps).
2. **Change:** a diff must have an owner, a reason and a visual inspection. Link the design or copy change.
3. **Update:** run update mode locally or in a dedicated job, inspect the diff, and commit the baseline with the code change that justifies it.
4. **CI:** never run update mode automatically. New snapshots should fail and require review.
5. **Deletion:** review deletions; a missing baseline may mean lost coverage.
6. **Quarantine:** a flaky surface needs an owner, a linked issue and a fix date. Disabling it silently hides the risk.

| Update practice | Acceptable | Not acceptable |
|---|---|---|
| Local update with diff review | Yes | — |
| Dedicated baseline-update PR | Yes | — |
| `--update-snapshots` in CI | — | Silently accepts regressions |
| Bulk accept all diffs | — | No inspection, no reason |
| Threshold raised to make it pass | — | Hides the regression |
| Deleting a failing baseline | — | Removes coverage |

## Baseline storage

- Store baselines next to the owning test or in the tool's configured snapshot directory.
- Commit them to version control with the test and the reviewed change.
- Keep the baseline name stable and descriptive; a rename loses history unless handled deliberately.
- Record the browser/project in the name or path when multiple projects produce different images.
- Do not store large binary baselines in an artifact store that is not part of the review flow.
- Treat baselines as source: review, diff and revert them like code.

## Sensitivity check

After creating or changing a baseline:

1. Change one visible property intentionally: a color, spacing value, label or alignment.
2. Run the visual test; confirm it fails on that surface and variant.
3. Restore the change; confirm it passes.
4. If it does not fail, the capture is insensitive: wrong surface, stale baseline, masked region or a wait that captures the old state.

A visual suite that cannot fail is worse than no suite because it creates false confidence.

## Sources

- Playwright, *Visual comparisons* (1.65.2; `toHaveScreenshot`, environment warning, `threshold`, `maxDiffPixels`, `stylePath`, `--update-snapshots`; checked 2026-12-07): https://playwright.dev/docs/test-snapshots
- Playwright, *Screenshots* (1.65.2; capture options and animations; checked 2026-12-07): https://playwright.dev/docs/screenshots
- Vitest, *Visual Regression Testing* (v5.1.2 browser mode; checked 2026-12-07): https://vitest.dev/guide/browser/visual-regression-testing
- Storybook, *Visual tests* (checked 2026-12-07; verify the installed major): https://storybook.js.org/docs/writing-tests/visual-testing
- MDN, *`prefers-reduced-motion`* (checked 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
