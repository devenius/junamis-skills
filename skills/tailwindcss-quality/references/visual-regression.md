# Visual regression

## When to load this reference

Load when adding or reviewing screenshot checks for Tailwind surfaces, when snapshots are flaky or accepted without review, or when a token, variant, density, theme or Tailwind upgrade change needs visual evidence.

## Define the matrix first

A screenshot suite is only as good as the states it captures. List the meaningful combinations; do not multiply every axis blindly.

| Surface | Minimum states |
|---|---|
| Button, badge, toggle | Every variant and size; hover, focus-visible, active, disabled, loading, icon-only |
| Input, select, textarea | Default, filled, focus, invalid, disabled, readonly, long value, placeholder |
| Dialog, sheet, popover | Closed, open, narrow viewport, long content, destructive confirmation, focus state |
| Menu, tabs, accordion | Closed/open, selected, keyboard focus, overflow or collision |
| Card, table, list | Default, empty, loading, error, long text, narrow container, dark theme |
| Page shell | Representative route, 320/768/1280 px, light/dark, zoomed text, RTL if supported |

A state that changes behavior but not pixels may still need a behavioral test. A snapshot of a static default state proves very little about an interactive component.

## Make rendering deterministic

| Variable | Control |
|---|---|
| Viewport and device scale | Pin width, height and DPR for each snapshot |
| Fonts | Load the same font files; wait for `document.fonts.ready`; avoid fallback flashes |
| Animation and transition | Disable or finish animations; set `prefers-reduced-motion` for a stable run |
| Caret and selection | Hide the text caret; blur inputs unless focus is the state under test |
| Time and randomness | Freeze clocks, IDs, avatars, chart data and generated copy |
| Data | Use fixed fixtures; avoid live API responses and personal data |
| Theme | Set the class or data attribute before capture; verify first paint |
| Color scheme | Emulate light, dark, and forced colors where supported |
| Locale and direction | Pin `lang`, locale and `dir`; include one long-translation case |
| Scroll position | Reset to a known position; capture full page or a fixed component frame intentionally |

If fonts or animation are not controlled, a pixel diff measures the environment, not the change.

## Choose the level

| Level | Good for | Risk |
|---|---|---|
| Component snapshot | Variants, sizes, states and tokens in isolation | Misses page composition and real content |
| Page screenshot | Layout, responsive behavior, spacing and theme | Noisy from dynamic data; slow |
| Region screenshot | A stable panel or dialog | Clipping and portal issues |
| Computed-style assertion | Focus ring, color, spacing, visibility | Does not catch visual composition |
| Accessibility snapshot | Names, roles and states | Not a substitute for pixels or manual keyboard testing |

Use component snapshots for the variant matrix and a small number of page screenshots for composition. Do not snapshot every page in every state.

## Review every diff

A snapshot update is a product decision. For each diff, name what changed and why:

- Is the change intentional and described in the task?
- Does it affect only the expected variant, state, theme or viewport?
- Is spacing, color, radius, shadow or typography different beyond the intended token?
- Did focus, disabled, invalid or dark-mode treatment regress?
- Did a font fallback, image, animation or dynamic value cause the diff?
- Is the new result still accessible and readable?

Accept the snapshot only after this review. Raising a pixel threshold until a real regression passes is not a fix.

## Tooling

Use the project's existing runner. Common shapes:

| Tool | Fit | Caveat |
|---|---|---|
| Playwright screenshots | Browser-level pages and components | Needs deterministic fixtures and a stable server |
| Storybook + a visual service | Component matrix and review UI | Story coverage can lag the real app |
| Chromatic, Percy or similar | Hosted diff review and baselines | Cost, network dependency and data policy |
| Vitest/Jest DOM snapshots | Markup or computed style | Markup snapshots do not prove visual output |
| Manual screenshot review | One-off or high-risk changes | Not repeatable at scale |

Do not add a second visual tool when the project already has one. Check browser coverage, baseline storage, approval workflow and whether screenshots leave the environment (data policy).

## CI practice

- Run on a pinned browser and OS image; browser updates change rendering.
- Build the production CSS and serve the same assets the user receives.
- Wait for fonts, data and animation completion before capture.
- Store the baseline with the branch or an approved service; make the diff artifact easy to open.
- Separate “new snapshot” from “changed snapshot”; both need review.
- Retry only known infrastructure flakes, and record the retry. Repeated retries hide nondeterminism.
- Keep visual checks scoped to changed components/pages where the runner supports it; full-suite runs are for release gates.

## Upgrade checks

| Change | Visual risk |
|---|---|
| Tailwind major upgrade | Renamed scales, default border/ring color, variant order, preflight changes |
| Token or theme change | Every consumer of the token, in both themes |
| Variant/default change | Existing consumers that relied on the old default |
| Prettier-only change | Should be zero visual diff; investigate any diff |
| Content-detection change | Missing utilities appear as unstyled regions |
| Primitive-library change | Focus, overlay, animation and layout behavior |
| Font or icon change | Metrics, wrapping, alignment and icon size |

Capture a baseline before the upgrade and compare after. A “formatting-only” change that alters pixels is a real defect.

## Checklist

- The state matrix is written down and tied to component behavior.
- Viewports, fonts, time, data, animation, theme and direction are controlled.
- Component and page levels are used for the right risks.
- Every diff is reviewed and explained; no blind threshold increase.
- Focus, disabled, invalid and dark-mode states are included.
- The production build and assets are what is captured.
- Flaky tests are investigated, not normalized.
- The report names browsers, viewports, themes and anything not captured.

## Sources

- Playwright documentation, screenshots, visual comparisons and emulation. Accessed 2026-12-07. <https://playwright.dev/docs/test-snapshots>
- Storybook documentation, visual testing and test runner. Accessed 2026-12-07. <https://storybook.js.org/docs/writing-tests/visual-testing>
- Tailwind CSS documentation, v4.3: Upgrade guide and Preflight changes. Accessed 2026-12-07. <https://tailwindcss.com/docs/upgrade-guide>
- W3C, WCAG 2.2, W3C Recommendation 12 December 2024; focus, contrast and reflow criteria used when judging a diff. Accessed 2026-12-07. <https://www.w3.org/TR/WCAG22/>
