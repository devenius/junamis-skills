# Accessibility verification

## When to load this reference

Load when adding automated accessibility checks, deciding which axe-style rules are trustworthy, planning the manual checks automation cannot replace, or recording accessibility coverage for a visual surface. The implementation method (semantics, ARIA, focus design) belongs to `frontend-accessibility`; this reference covers verification and evidence.

## What automation can and cannot prove

axe-core reports that it finds on average 57% of WCAG issues automatically and returns elements as "incomplete" where manual review is needed. A zero-violation scan is not a conformance claim.

| Area | Automated rule | Manual check |
|---|---|---|
| Accessible names | Many missing/empty names are detected | Whether the name is meaningful in context |
| Roles and semantics | Invalid or conflicting roles are detected | Whether a custom widget behaves like its role |
| Form labels | Missing label association is detected | Error identification and recovery flow |
| Landmarks and headings | Some structure checks | Reading order and page comprehension |
| Duplicate IDs | Detected | Actual assistive-technology impact |
| Color contrast | Detected in a real browser; not reliable in jsdom | Hover, focus, disabled and error states |
| Keyboard operation | Not reliably testable | Tab order, activation, Escape, arrows |
| Focus order and visibility | Partial | Focus return, sticky obstruction, route change |
| Screen-reader output | Not covered | Names, states, announcements and task completion |
| Zoom and reflow | Partial | 200% text, 400% zoom, 320 CSS px reflow |
| Motion | Partial | Reduced-motion behavior, pause/stop, flashing |
| Alt text meaning | Presence can be checked | Whether the description conveys the purpose |

A scan complements manual evidence; it does not replace it.

## Rule selection

- Start from the project's target: WCAG 2.2 A/AA, Section 508, EN 301 549 or an internal standard.
- Use the tool's WCAG tags for the target level, then review which best-practice rules add value. Playwright's axe integration supports tag filtering such as `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`; the exact tag set depends on the axe-core version.
- Do not enable every rule blindly. A rule that does not apply to the surface creates noise; a rule that is disabled needs a reason.
- Treat "incomplete" results as manual-review items, not passes.
- Keep a documented exception list with an owner, a reason and an expiry. `exclude()` removes the element and its descendants from all rules; prefer disabling a specific rule or fixing the element.
- Do not snapshot the entire violations array; it embeds rendered HTML and breaks for unrelated changes. Snapshot a small fingerprint of rule IDs and targets if you need to track known issues.

```ts
// Playwright + @axe-core/playwright. Verify installed versions.
const results = await new AxeBuilder({ page })
  .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
  .analyze();

expect(results.violations).toEqual([]);
```

Run the scan in the state you care about. Interact first, wait for the dialog or error state, then analyze. A scan of the initial render misses dialogs, menus, validation errors and empty states.

## Manual checks

### Keyboard

| Step | What to record |
|---|---|
| Tab from the address bar through the surface | Order, visible focus, skipped or trapped controls |
| Shift+Tab back | Reverse order and focus visibility |
| Enter / Space | Activation of buttons, links, checkboxes and menu items |
| Escape | Dialog, menu, popover or combobox closes without losing work |
| Arrow keys / Home / End | Composite widgets follow their expected pattern |
| Focus return | Focus returns to the trigger after a dialog or menu closes |
| No keyboard trap | The user can leave every component |

A screenshot of a focus ring proves the ring is visible. It does not prove tab order, focus return or keyboard operation.

### Focus and route changes

- Focus is visible and not obscured by sticky headers, banners or overlays.
- Modal focus moves inside on open, stays inside while open and returns to the trigger.
- Route changes in a single-page app move focus to the main heading or region, or announce the new page.
- Content that is visually hidden or collapsed is not focusable.
- A skip link is the first focusable element and actually moves focus.

### Forms and errors

- Labels are persistent and programmatically associated.
- Instructions and errors are connected to the field.
- Invalid fields expose state, not only a red border.
- An error summary is focusable and links to the fields.
- Success and failure messages are announced without stealing focus unnecessarily.

### Zoom and reflow

- Text resizes to 200% without loss of content or function.
- The page reflows at 320 CSS px without two-dimensional scrolling, except for genuinely two-dimensional content.
- Content remains usable at 400% zoom.
- Sticky elements and fixed widths do not hide content.

### Screen reader

Run at least one supported screen-reader and browser combination. Record the exact combination, version and task. Do not infer screen-reader output from markup alone. Check names, roles, states, error announcements, dialog behavior and task completion.

### Motion and media

- Non-essential motion respects `prefers-reduced-motion: reduce`.
- Moving content longer than five seconds can be paused or stopped.
- Nothing flashes more than three times per second.
- Video has captions and audio has a transcript where required.
- Essential state feedback remains visible with reduced motion.

## Mapping to WCAG 2.2

| Theme | Relevant success criteria | Verification |
|---|---|---|
| Perceivable | 1.1.1, 1.3.1, 1.3.2, 1.4.1, 1.4.3, 1.4.4, 1.4.10, 1.4.11, 1.4.13 | Alt text, structure, contrast, resize, reflow, non-text contrast, hover/focus content |
| Operable | 2.1.1, 2.1.2, 2.2.2, 2.4.3, 2.4.7, 2.4.11, 2.5.8 | Keyboard, no trap, pause, focus order, focus visible, focus not obscured, target size |
| Understandable | 3.1.1, 3.2.1, 3.3.1, 3.3.2, 3.3.7 | Language, predictable focus, error identification, labels, redundant entry |
| Robust | 4.1.2, 4.1.3 | Name/role/value, status messages |
| Selected new in 2.2 (AA) | 2.4.11, 2.5.7, 2.5.8, 3.2.6, 3.3.7, 3.3.8 | Focus not obscured, dragging alternatives, target size, consistent help, redundant entry, accessible authentication |
| Selected new in 2.2 (AAA) | 3.3.9 | Accessible authentication (enhanced) |

Use the W3C quick reference for the exact wording and level. A 2.1 target does not automatically require the 2.2 criteria, and a 2.2 target does not require AAA criteria unless stated.

## Recording conformance

A conformance statement must separate:

- the target standard, level and scope (pages, states, components);
- the automated rule set and result;
- the manual checks performed, with browser and assistive-technology versions;
- known exceptions, their user impact and owner;
- what was not tested.

Do not say "WCAG AA compliant" from a zero-violation scan. Say "automated checks for the configured WCAG A/AA rule set reported no violations; manual keyboard, zoom and one screen-reader pass were recorded; the following exclusions remain".

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024 (checked 2026-12-07): https://www.w3.org/TR/WCAG22/
- W3C WAI, *How to Meet WCAG 2.2*, updated 22 September 2025 (checked 2026-12-07): https://www.w3.org/WAI/WCAG22/quickref/
- W3C WAI, *ARIA Authoring Practices Guide* (keyboard patterns; checked 2026-12-07): https://www.w3.org/WAI/ARIA/apg/
- Deque, *axe-core* README (4.14.1; average 57% of WCAG issues, incomplete results, jsdom limitation; checked 2026-12-07): https://github.com/dequelabs/axe-core
- Playwright, *Accessibility testing* (1.65.2; `@axe-core/playwright`, tags, exclusions and attachments; checked 2026-12-07): https://playwright.dev/docs/accessibility-testing
- MDN, *`prefers-reduced-motion`* (checked 2026-12-07): https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
