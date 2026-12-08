# The visual variant matrix

## When to load this reference

Load when deciding which viewports, themes, locales, states and input modes to capture; when the matrix has grown too large; or when a layout bug escaped because the relevant combination was never rendered. It covers test-matrix design, not baseline mechanics or accessibility rules.

## Start from requirements, not device catalogs

Supported breakpoints, themes, locales and input methods come from the product contract, analytics and design system, not from a list of popular devices.

| Source | What it tells you |
|---|---|
| Design tokens and breakpoints | Where layout intentionally changes |
| Browser support policy | Which rendering engines matter |
| Analytics | Which viewports and locales real users use |
| Product requirements | Themes, RTL, zoom, high contrast, reduced motion |
| Incident history | Which combination broke before |
| Accessibility target | Reflow, text resize, contrast and focus requirements |

A device catalog multiplies combinations without proving the contract. A product breakpoint names the layout change, so it is the better dimension.

## Core dimensions

| Dimension | Values to consider | Why | Bound by |
|---|---|---|---|
| Viewport | Smallest supported, a middle layout, widest supported | Layout and overflow change at breakpoints | Actual CSS breakpoints |
| Text zoom / reflow | 200% text, 400% zoom, 320 CSS px | WCAG reflow and text-resize behavior | Product support and target level |
| Theme | Light, dark, high contrast | Color, contrast and asset changes | Shipped themes |
| Locale and direction | Long-string locale, RTL, CJK | Text expansion, mirroring, font fallback | Supported locales |
| State | Default, loading, empty, error, disabled, long content | Appearance and accessibility change by state | Contractual states |
| Input state | Hover, focus-visible, expanded, selected, invalid | Visual and announced feedback | Interactive states |
| Motion | Reduced motion, animation end state | Motion preference and final layout | Motion contract |
| Density | Comfortable, compact | Spacing and truncation | Shipped density modes |
| Content | Minimum, typical, maximum, user-generated | Overflow, wrapping and truncation | Data contract |

Not every dimension applies to every surface. A button component may need theme, state, focus and long label; a checkout page may need viewport, theme, locale, error and loading.

## Choosing combinations

A full cross-product is rarely affordable. Use these strategies:

1. **Baseline plus one dimension.** Capture the default, then vary one dimension at a time around it.
2. **Pairwise for interacting dimensions.** If theme and state interact, cover the pairs that matter; do not multiply every locale by every state.
3. **Risk-based pairs.** Add the combination named by an incident, a design change or a legal requirement.
4. **Representative extremes.** Use the smallest and largest supported viewport, the longest locale, the densest content.
5. **One real journey.** A page-level check on a stable journey catches composition errors that isolated components miss.

| Strategy | Coverage | Cost | Use when |
|---|---|---|---|
| Single default | Narrow | Lowest | Smoke only |
| One-factor-at-a-time | Good for independent dimensions | Moderate | Most component suites |
| Pairwise | Good for interacting pairs | Moderate | Theme × state, locale × layout |
| Full cross-product | Broad | High | Small, critical component sets only |
| Risk-based additions | Targeted | Low to moderate | Incidents and regulated surfaces |

Record why each combination exists; a variant with no reason is a maintenance cost.

## Breakpoints and viewports

- Use the project's actual breakpoints, not device names. A breakpoint is a layout decision.
- Include the smallest supported width and the reflow width (320 CSS px where WCAG 2.2 AA applies).
- Include a width where navigation changes (hamburger versus full menu) and a wide layout.
- Test long content and overflow; a short happy-path string hides truncation.
- Do not assume responsive mode simulates text zoom; test browser zoom separately.
- Capture the stable end state, not a transition frame.

## Themes and color schemes

- Cover every shipped theme, including high contrast if supported.
- Set the color scheme explicitly; do not rely on the host OS.
- Check contrast in the actual rendered state, including hover, focus, disabled and error.
- Check images, icons, charts and status colors that may not adapt to the theme.
- Test the theme at the smallest viewport, where controls may collapse.

A dark-theme default-state screenshot does not cover a disabled button.

## Locales, direction and text expansion

- Use a long-string locale (for example German or Finnish) to expose truncation and wrapping.
- Use an RTL locale to verify mirroring of layout, icons, progress and navigation.
- Use a CJK locale to check font fallback and line breaking.
- Test dates, numbers, currency, pluralization and first day of week where they appear.
- Keep the test locale deterministic; do not inherit the developer's OS locale.
- Check that translated text does not overflow buttons, tabs, tables or sticky headers.

A pseudo-locale that lengthens strings is a cheap way to find overflow before real translations exist.

## States and content

| State | What to capture | Common miss |
|---|---|---|
| Loading | Skeleton, spinner, pending button | Layout shift when content arrives |
| Empty | Empty message, illustration, action | Missing or duplicated empty state |
| Error | Field error, form summary, retry | Error text overflow and announcement |
| Disabled | Disabled control and tooltip | Contrast and cursor behavior |
| Long content | Maximum title, list, table cell | Truncation, wrapping and scroll |
| Overflow | Narrow container with wide content | Two-dimensional scroll where reflow is required |
| Success | Confirmation, toast or updated value | Focus and live-region behavior |
| Permission | Read-only or denied view | Hidden actions and leaked data |

Capture each state in the theme, viewport and locale where it is contractual. A default-state screenshot does not cover the error path.

## Interaction states

- Hover: only where hover is a supported input; do not hide essential content behind it.
- Focus-visible: capture the focus ring and check it is not obscured by sticky headers.
- Expanded/collapsed: menus, accordions, disclosures and popovers.
- Selected/current: tabs, navigation, filters and table rows.
- Invalid: field-level and form-level error styling.

Visual capture of a focus state supplements, but does not replace, a keyboard test. The screenshot proves the ring is visible; it does not prove tab order or focus return.

## Cost control

| Cost | Control |
|---|---|
| Too many variants | One-factor-at-a-time plus risk-based pairs |
| Slow browser startup | Reuse a context or project where the tool supports it |
| Flaky dynamic regions | Mask narrowly; freeze data |
| Full matrix on every PR | Core matrix on PRs; full matrix on a schedule |

A suite that is too slow will be skipped or deleted. Keep the pull-request matrix small.

## Matrix worksheet

| Surface | Contract | Viewports | Themes | Locales | States | Reason |
|---|---|---|---|---|---|---|
| Button | Label, icon, focus, disabled | 320, 1280 | light, dark | long-string | default, hover, focus, disabled | Design-system primitive |
| Checkout page | Layout, summary, errors | 320, 768, 1280 | light, dark | en, de, ar | default, loading, error, empty cart | Revenue-critical |
| Data table | Columns, overflow, RTL | 320, 1280 | light | en, ar | default, empty, long cell | Reflow and mirroring risk |
| Toast | Position, contrast, announcement | 320, 1280 | light, dark | long-string | success, error | Live-region behavior |

Use the worksheet to justify the matrix, then delete combinations that no longer map to a contract.

## Sources

- W3C, *WCAG 2.2*, Success Criteria 1.4.3, 1.4.4, 1.4.10, 1.4.11 and 1.4.13 (contrast, resize, reflow, non-text contrast, content on hover or focus; checked 2026-12-07): https://www.w3.org/TR/WCAG22/
- W3C WAI, *How to Meet WCAG 2.2* (checked 2026-12-07): https://www.w3.org/WAI/WCAG22/quickref/
- MDN, *Using media queries* (breakpoints and preferences; checked 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_media_queries/Using_media_queries
- MDN, *`prefers-color-scheme`* (checked 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme
- MDN, *`prefers-reduced-motion`* (checked 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- Playwright, *Emulation* (viewport, color scheme, locale, timezone and reduced motion; 1.65.2; checked 2026-12-07): https://playwright.dev/docs/emulation
- Playwright, *Visual comparisons* (1.65.2; project and snapshot naming; checked 2026-12-07): https://playwright.dev/docs/test-snapshots
