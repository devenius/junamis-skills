# Visual and accessibility failure modes

## When to load this reference

Load when screenshot tests fail constantly, pass when they should fail, or claim more accessibility coverage than they provide. Use it to separate environment drift, visual flake, baseline misuse, masking and false conformance before changing the product or the suite.

## Triage sequence

1. **Is the difference real?** Open the diff image and inspect the changed region, not only the percentage.
2. **Did the environment change?** Compare browser, OS, fonts, device scale factor, theme, locale and container image.
3. **Is the surface stable?** Look for animation, live data, lazy images, ads, third-party widgets or a clock.
4. **Was the baseline reviewed?** Check who accepted the last update and why.
5. **Is the test sensitive?** Change a visible property intentionally; if it still passes, the test is decoration.
6. **Is the accessibility claim honest?** Separate automated rules from manual checks and look for disabled rules or excluded regions.

## Diagnosis table

| Symptom | Likely cause | Diagnostic | Recovery |
|---|---|---|---|
| Every run has a small diff | OS, browser, font or device-scale drift | Compare metadata and regenerate on the CI image | Pin the environment; regenerate the baseline |
| Diff varies run to run | Animation, lazy loading, live data or a carousel | Capture at two different times | Freeze, mask narrowly or wait for a stable condition |
| Diff only on CI | Fonts or rendering mode differ | List fonts and browser build in both environments | Install fonts; use the same container image |
| Real change passes | Threshold too high, mask too broad or stale baseline | Deliberately change a color and rerun | Lower threshold; narrow the mask; fix the capture |
| Baseline updated automatically | Update mode in CI | Inspect the pipeline command | Remove the flag; require review |
| Huge baseline diff accepted | Bulk acceptance without inspection | Review the diff and the reason | Revert; replace with explicit assertions where possible |
| Full page always noisy | Dynamic data and third-party embeds | Inspect masked regions | Capture a smaller surface or mask precisely |
| Component looks different from app | Mocked CSS or missing cascade | Compare the harness with the real page | Render with the real tokens and cascade |
| axe green but users blocked | Automated rules cover only part of WCAG | Run keyboard and screen-reader checks | Add manual evidence; fix the barrier |
| Contrast passes only in default state | Hover, focus, disabled or error state not scanned | Scan each state | Add state-specific scans and manual checks |
| Screenshot contains customer data | Real account or live data captured | Inspect committed images | Remove, rotate and replace with synthetic data |

## Environment drift

Rendering depends on more than the browser version:

| Variable | Effect | Control |
|---|---|---|
| OS | Font rendering, anti-aliasing, scrollbars | Pin the CI image |
| Browser build | Layout, compositing, font fallback | Pin the browser version |
| Font packages | Text metrics and wrapping | Install the project's fonts |
| Device scale factor | Pixel density and image sharpness | Fix per project |
| GPU vs software rendering | Shadows, gradients, video | Pin the mode |
| Locale and timezone | Dates, numbers, first day of week | Fix explicitly |
| Color scheme | Palette and contrast | Set the preference |
| Reduced motion | Animation end state | Set the preference |
| Headless mode | Rendering differences | Use the same mode for baseline and run |

A baseline made on macOS and compared on Linux CI is a false-diff generator. Raise the threshold only after proving the difference is irrelevant; otherwise the threshold becomes the regression.

## Visual flake

- **Animation:** disable transitions and keyframes, or capture the final state after the animation.
- **Fonts:** wait for font loading; a fallback font changes every text measurement.
- **Images:** wait for decode; a placeholder image produces a half-rendered baseline.
- **Lazy content:** scroll or trigger the load, then wait for the content, not a timer.
- **Carousels and video:** freeze on a deterministic frame or mask the region.
- **Live data:** seed deterministic data; mask timestamps, counters and avatars narrowly.
- **Third-party embeds:** remove from the test surface or mask the whole embed and document it.
- **Hover and focus:** reset pointer position and focus before capture.
- **Scrollbars:** hide or stabilize them; overlay scrollbars differ by OS.
- **A/B experiments:** pin the variant or exclude the surface from visual checks.

A fixed sleep is not a stability strategy.

## Baseline misuse

| Misuse | Consequence | Correction |
|---|---|---|
| Auto-update in CI | Regression accepted silently | Fail new/changed snapshots; review in a PR |
| Bulk accept | No one inspects the change | Require a diff review and a reason |
| Threshold raised to pass | Real changes hidden | Fix the environment or narrow the mask |
| Mask over the contract | The tested area is no longer tested | Mask only dynamic subregions |
| Snapshot as the only assertion | Behavior and names unverified | Add explicit structural or text assertions |
| Deleting a failing baseline | Coverage removed | Investigate, then update or delete deliberately |
| Baseline owned by no one | Stale or accidental changes | Assign an owner per surface |

## False accessibility conformance

- **Axe-only claim.** Automated rules find a subset of WCAG issues; keyboard, focus order, reading order and screen-reader output remain manual.
- **Initial-state scan.** Dialogs, menus, errors and empty states are not scanned. Analyze each meaningful state.
- **Disabled rules without a record.** A suppressed rule is an accepted risk; track it with an owner and expiry.
- **Excluded region.** `exclude()` removes the element and its descendants from all rules; it can hide a large part of the surface.
- **Contrast in jsdom.** The `color-contrast` rule is known not to work reliably in jsdom; verify in a real browser.
- **Contrast only in the default theme.** Disabled, hover, focus and error states can fail separately.
- **Focus ring screenshot.** It proves visibility, not tab order, focus return or keyboard operation.
- **Screen-reader inference.** Do not claim screen-reader behavior from markup; record the exact combination and task tested.
- **Conformance claim from a scan.** A zero-violation run is not WCAG conformance.

## Safety of artifacts

Screenshots, videos, traces and accessibility reports can contain personal data, tokens, internal URLs and customer content.

- Use synthetic accounts and seeded data; never commit a logged-in customer's screen.
- Mask or redact avatars, names, emails, order ids and internal hostnames.
- Review new images before committing; a screenshot is a published artifact in the repository.
- Treat traces and videos as sensitive; restrict retention and access.
- If a secret or personal record was captured, remove it, rotate the secret and follow the security process.

## Reporting blocked work

Report `blocked` when:

- the rendering environment or required browser/font set is unavailable;
- a baseline needs design approval that has not been given;
- the accessibility test target or standard is undefined;
- the only way to reproduce is against production data;
- the visual surface cannot be stabilized without masking the contract.

State what was captured, what was compared, what was excluded and what remains unverified. Do not claim visual or accessibility coverage from skipped tests.

## Recovery checklist

- [ ] The diff was inspected, not only counted.
- [ ] Environment metadata matches the baseline.
- [ ] Dynamic regions are masked narrowly or the surface was reduced.
- [ ] The baseline has an owner, a reason and a review.
- [ ] A deliberate visible change makes the test fail.
- [ ] Automated accessibility rules are recorded with tags and exceptions.
- [ ] Manual keyboard, zoom and screen-reader checks are recorded or marked not run.
- [ ] No personal data, secret or customer content is in the artifact.
- [ ] The report separates automated from manual evidence.

## Sources

- Playwright, *Visual comparisons* (1.65.2; environment warning, thresholds, update mode; checked 2026-12-07): https://playwright.dev/docs/test-snapshots
- Playwright, *Accessibility testing* (1.65.2; automated limitations, tags, exclusions; checked 2026-12-07): https://playwright.dev/docs/accessibility-testing
- Deque, *axe-core* README (4.14.1; average 57%, incomplete results, jsdom limitation; checked 2026-12-07): https://github.com/dequelabs/axe-core
- W3C, *WCAG 2.2* (checked 2026-12-07): https://www.w3.org/TR/WCAG22/
- W3C WAI, *How to Meet WCAG 2.2* (checked 2026-12-07): https://www.w3.org/WAI/WCAG22/quickref/
- MDN, *`prefers-reduced-motion`* (checked 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
