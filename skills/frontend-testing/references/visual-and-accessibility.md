# Visual and accessibility checks

## When to load this reference

Load when adding screenshot regression or automated accessibility checks, reviewing why they are noisy, or defining the manual checks a scanner cannot replace.

## Visual regression scope

Screenshot tests compare rendered output. They are valuable for stable, high-value surfaces and noisy for content that changes constantly.

| Include | Exclude |
|---|---|
| Design-system primitives and variants | Live feeds, timestamps, random content |
| Key page layouts at supported widths | Every route at every width |
| Themes, density and direction (RTL) | Hover-only states with no contract |
| Error, empty and loading states | Third-party widgets you cannot control |
| Destructive confirmation dialogs | User-generated images |
| Localized layouts that changed structurally | Text-only copy edits |

A visual baseline is a review artifact. Every accepted diff needs a human who can explain why it is correct.

## Determinism

| Source of noise | Control |
|---|---|
| Fonts | Load the same font files in CI; wait for `document.fonts.ready` |
| Animations and transitions | Disable them or wait for a stable state |
| Caret and focus ring | Blur the page or mask the caret region |
| Time and dates | Freeze the clock |
| Random or personalized data | Use fixtures and mask volatile regions |
| Images and avatars | Use stable fixtures or mask them |
| Viewport and DPR | Pin width, height and device scale factor per project |
| Scrollbars and OS chrome | Use a headless browser with a fixed platform |
| Locale | Run visual tests in one declared locale unless testing layout |
| Antialiasing | Pin the browser, OS image and GPU settings where possible |

Mask only regions that are genuinely volatile. A large mask can hide the regression the test exists to catch.

## Thresholds and baselines

- Prefer a small, justified pixel tolerance over a broad ratio that hides real shifts.
- Store baselines in version control or the runner's approved storage, with an owner.
- Update baselines in a dedicated change with the diff reviewed; never auto-accept on every run.
- Keep one baseline per browser and viewport that the support matrix requires.
- Record the browser, platform and device scale with the baseline.
- A changed font or browser version is a legitimate reason to regenerate; state it.

## Visual review process

1. Capture the state in a deterministic environment.
2. Compare against the approved baseline.
3. Review the diff image, not only the failure count.
4. Classify as intended change, regression or environment noise.
5. Update the baseline only for intended change, with a reviewer.
6. Quarantine a persistently noisy test with an owner and expiry.

## Automated accessibility checks

Automated rules catch a useful subset: missing names, invalid ARIA, some contrast failures, duplicate ids, form label issues and landmark structure. They do not prove usability or WCAG conformance.

| Check | Automated | Manual |
|---|---|---|
| Accessible name and role | Often | Ambiguous or generated names |
| Keyboard reachability and order | Partly | Full flow and focus traps |
| Visible focus | Partly | Visibility and contrast in context |
| Color contrast | Often for text | Images, gradients, states, large text |
| Form labels and errors | Often | Error announcement and recovery |
| Heading and landmark structure | Often | Logical order and page meaning |
| Dynamic content announcement | Rarely | Live regions and screen reader behavior |
| Zoom and reflow | Rarely | 200% text, 400% zoom, 320 px width |
| Motion and timing | Rarely | Reduced motion, pause and stop |
| Touch target size | Partly | Real-device usability |

Run the scanner on representative states, not only the initial render. A modal, error summary or expanded menu may contain violations the closed page does not.

## Manual accessibility pass

For each critical flow:

1. Navigate with the keyboard only. Confirm every control is reachable in a logical order.
2. Confirm a visible focus indicator on every interactive element.
3. Operate dialogs, menus, tabs and date pickers with the documented keys; confirm focus moves in and returns on close.
4. Submit a form with errors and confirm the error is associated, announced and recoverable.
5. Zoom to 200% text and 400% page zoom; confirm no clipped content and no horizontal page scroll at 320 CSS pixels.
6. Check landmarks, headings and the page title.
7. Test with a screen reader for at least one critical flow where the team has access.
8. Respect reduced motion and confirm no essential information is conveyed by color alone.

Automated results plus a keyboard pass are evidence, not certification. Report the assistive technology and browser used, or state the gap.

## CI integration

| Job | Frequency | Failure behavior |
|---|---|---|
| Automated accessibility rules on changed routes | Pull request | Fail on new violations; baseline existing ones with owners |
| Visual diff on design-system and key pages | Pull request or nightly | Fail on unreviewed diff |
| Manual keyboard checklist | Release or significant UI change | Recorded evidence, not a CI gate |
| Screen reader spot check | Release or critical flow change | Recorded evidence |

Keep visual and accessibility jobs separate from functional tests so a failure is easy to attribute. Attach the diff image, the rule id and the affected selector to the failure.

## Common false confidence

| Claim | Reality |
|---|---|
| "The scanner passes, so it is accessible" | Rules cover a subset; keyboard and screen reader behavior remain |
| "We have screenshots, so visual regressions are covered" | Only the captured states and viewports are covered |
| "The diff is under threshold, so it is fine" | A small shift can still break alignment or overlap |
| "It passes in Chromium, so it works everywhere" | Fonts, layout and platform behavior differ by browser |
| "Automated contrast is enough" | Gradients, images and state changes need manual review |
| "The baseline was updated automatically" | Unreviewed baselines hide regressions |

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024: https://www.w3.org/TR/WCAG22/
- W3C WAI, *How to Meet WCAG (Quick Reference)* (living document, checked 2026-12-08): https://www.w3.org/WAI/WCAG22/quickref/
- W3C, *Accessible Name and Description Computation 1.2* (checked 2026-12-08): https://www.w3.org/TR/accname-1.2/
- Deque, *axe-core* rules and documentation (living repository, checked 2026-12-08): https://github.com/dequelabs/axe-core
- Playwright, *Visual comparisons* (checked 2026-12-08): https://playwright.dev/docs/test-snapshots
