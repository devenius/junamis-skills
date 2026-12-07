---
name: frontend-accessibility
description: "Use when auditing or implementing web accessibility: semantic markup, accessible names, keyboard operation, focus management, forms and errors, dynamic announcements, contrast, target size, reduced motion, zoom/reflow or screen-reader behavior. Applies to WCAG 2.2 and earlier targets without requiring a specific framework."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: frontend
  category: web-frontend
  kind: capability
---

# Frontend accessibility

## Purpose and activation

Make a web surface usable by people who navigate by keyboard, see with magnification or reduced contrast, use a screen reader, or rely on voice and switch input. The deliverable is evidence: the target standard, the surfaces checked, findings ordered by user impact, fixes, and a clear statement of what was not verified.

Activate when:

- a page, flow, component or design change needs an accessibility review;
- a keyboard path, focus order, modal, menu, tabs, combobox or route change is being implemented;
- forms, validation errors, status messages or live updates need accessible behavior;
- a team asks whether a surface meets WCAG, Section 508, EN 301 549 or an internal standard;
- automated scanning reports violations or a screen-reader user reports a barrier.

## When not to use

- Native mobile or desktop accessibility: use the platform skill.
- Visual design, brand contrast choices or interaction concept before markup exists: use `ui-ux-design` (planned), then return here to verify.
- A specific component's API and variants: use `frontend-components`; this skill owns the accessibility contract and audit.
- Performance, SEO or security as the primary question: use the matching capability.
- A legal conformance certification or formal audit by an accredited auditor: provide technical evidence, but do not claim legal certification.
- A live incident: stabilize first; audit afterwards.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Target standard | WCAG version and level, Section 508, EN 301 549 or an internal policy. If absent, propose WCAG 2.2 AA and confirm; do not silently choose. |
| Scope | Pages, routes, components, states and user journeys in scope; explicitly list exclusions. |
| Users and technology | Supported browsers, screen readers, magnifiers, voice/switch input and operating systems. |
| Existing baseline | Prior audits, known exceptions, accessibility statement, component-library guarantees, open bugs. |
| Design tokens | Foreground/background pairs, focus ring, disabled and error colors, target sizes, motion tokens. |
| Semantics | Document language, landmarks, heading structure, page titles, form structure and table structure. |
| Third parties | Embedded widgets, maps, payment fields, chat, video players and their accessibility ownership. |
| Content | Link text, alt text, error copy, instructions, reading level and translated locales. |
| Acceptance | The conformance target, the evidence format and who accepts the result. |

Read the project's accessibility statement and exceptions before auditing. An exception may change severity, not the underlying user impact.

## Workflow

1. **Fix the target and scope.** Record the standard, level, pages and states. Note that WCAG 2.2 adds focus-not-obscured, dragging alternatives, target size, consistent help, redundant entry and accessible authentication; a 2.1 target does not automatically require them.
2. **Inventory semantics.** Check page title, `lang`, landmarks, one coherent heading outline, lists, tables, form groups and native controls. Semantic failures are cheaper to fix than ARIA patches.
3. **Check accessible names.** Every control, link, image, frame and region that needs one has a name that makes sense out of context. Icon-only buttons need a name; decorative images need empty alt or CSS presentation.
4. **Walk the keyboard path.** Start at the address bar, press Tab through the page, and record order, visibility, operation and traps. Test Shift+Tab, Enter, Space, Escape and arrow keys for composite widgets.
5. **Verify focus management.** Focus follows DOM order, is always visible, is not obscured by sticky headers, moves into a modal and returns to the trigger, and lands sensibly after route or step changes.
6. **Audit forms and errors.** Labels are persistent and associated; instructions and errors are programmatically connected; invalid fields expose state; an error summary is focusable; success and failure are announced.
7. **Audit dynamic content.** Loading, filtering, validation, toasts, progress and optimistic updates expose status without stealing focus or spamming announcements.
8. **Audit visual access.** Measure text and non-text contrast, check focus indicators, target size, color-only meaning, text spacing, 200% resize and 320 CSS px reflow.
9. **Audit motion and media.** Respect `prefers-reduced-motion`, provide pause/stop for moving content, captions and transcripts for media, and no unavoidable flashing.
10. **Test with assistive technology.** Use at least one screen reader and browser combination from the project's support matrix. Record the exact combination, version and task.
11. **Report worst first.** For each finding: element or route, what happens, who is affected, the relevant criterion, severity, evidence and suggested fix. Separate automated, manual and AT evidence.

### Keyboard contract

| Key | Expected behavior |
|---|---|
| Tab / Shift+Tab | Move through focusable elements in visual and DOM order; no positive `tabindex` reordering. |
| Enter | Activate a link or button; submit a form only from an intentional submit control. |
| Space | Activate a button; toggle a checkbox; scroll the page when no control handles it. |
| Escape | Close a dialog, menu, popover or combobox without losing the user's work where possible. |
| Arrow keys | Move within a composite widget (tabs, menu, listbox, radio group, grid) according to its pattern. |
| Home / End | Move to the first or last item in a composite widget where the pattern specifies it. |

A custom widget that does not implement the keyboard model of its role is not accessible, even if it has ARIA attributes.

### Focus rules

- Keep a visible focus indicator with at least 3:1 contrast against adjacent colors. Do not remove outlines without an equally visible replacement.
- Do not use positive `tabindex`. It creates an order that diverges from the DOM and breaks unexpectedly.
- Modal dialogs: move focus inside on open, keep it there while open, close on Escape when appropriate, and return focus to the invoking control. Prefer native `<dialog>` with `showModal()` where the support matrix allows.
- Route changes in a single-page app: move focus to the main heading or main region and announce the new page, or provide an equivalent status message.
- Skip links must be the first focusable element and must actually move focus, not only scroll.
- Content hidden visually or collapsed must not remain focusable. Use `hidden`, `inert`, `display: none` or remove it from the DOM; `aria-hidden` alone does not remove tab stops.
- Sticky headers and overlays must not cover the focused element; add scroll padding or adjust the layout.

### ARIA rules

- Prefer a native element with the required semantics and behavior. Add ARIA only when no native element fits.
- Do not change native semantics without a strong reason; a button that behaves like a heading confuses both keyboard and screen-reader users.
- All interactive ARIA widgets must be keyboard operable. ARIA supplies semantics, not behavior.
- Do not put `aria-hidden="true"` on a focusable element or an ancestor of one.
- Every element with a role that requires a name must have one. Use visible text first, then `aria-label`, then `aria-labelledby`.
- Keep states accurate: `aria-expanded`, `aria-selected`, `aria-checked`, `aria-current`, `aria-invalid`, `aria-busy`. A stale state is worse than no state.
- Test the accessibility tree, not only the DOM attributes.

## Correctness, security and operations

**Correctness**

- Automated scanners catch only a subset of issues. They do not prove keyboard operation, focus order, reading order, meaningful names or screen-reader output.
- Headings structure content; they are not a font-size tool. Do not skip levels merely to achieve a look.
- Tables need a caption where context is not obvious, header cells with `scope`, and no layout tables for visual alignment.
- Error messages must identify the field, describe the problem and suggest a correction; color alone is insufficient.
- `aria-live` regions should exist before the update and be used sparingly. `role="status"` is polite; `role="alert"` is assertive and can interrupt.

**Security and privacy**

- Accessibility overlays and third-party widgets can inject scripts, collect data and conflict with the page's semantics. Review them as third-party code; they do not replace fixes.
- Screen-reader testing may expose personal data, credentials or internal URLs. Use test accounts and redact evidence.
- Do not weaken authentication to satisfy accessibility; provide an accessible alternative that preserves the security property.
- Captions and transcripts are content artifacts; check permissions before publishing recorded sessions.

**Performance and operations**

- Heavy accessibility overlays and audit scripts can degrade performance; measure before adding them to production.
- Accessibility regressions are release risks. Add keyboard and scanner checks to CI where they are deterministic, and keep manual checks in the release checklist.
- Record known exceptions with an owner and review date. An exception is not a permanent pass.

Version-dependent advice: WCAG 2.2 criteria, ARIA role support, native `<dialog>`, `inert` and browser/assistive-technology behavior vary. Verify the target standard and the actual combination before claiming conformance.

## Failure modes and recovery

| Failure | Recovery |
|---|---|
| Clickable `div`/`span` | Replace with a native button or link; restore keyboard and focus behavior. |
| Missing or generic link text | Rewrite the visible text or add a programmatic name that describes the destination. |
| Placeholder as label | Add a persistent label; keep the placeholder as an example. |
| Focus outline removed | Restore a visible `:focus-visible` indicator with sufficient contrast. |
| Focus trapped or lost in a modal | Implement open/close focus transfer, Escape handling and return focus; test with a keyboard. |
| `aria-hidden` on focusable content | Remove the attribute or remove the content from the tab order and the accessibility tree consistently. |
| Live region announces nothing | Ensure the region exists before the update, is not `display: none`, and receives a real text change. |
| Color-only status | Add text, icon or pattern plus a programmatic state. |
| Automated scan treated as an audit | Add keyboard, zoom and screen-reader checks; report the remaining manual scope. |
| Unverified screen-reader claim | State the exact combination tested or mark it not tested. Never infer AT output from markup alone. |

## Verification and completion criteria

Complete when:

- the target standard, level, scope and exclusions are recorded;
- every interactive element is keyboard reachable and operable, with visible focus and no trap;
- names, roles, states and error associations are correct in the accessibility tree;
- text and non-text contrast meet the target, and no meaning relies on color alone;
- content reflows at 320 CSS px and survives 200% text resize without loss;
- dynamic status is announced without unnecessary interruption;
- automated checks have no new violations, and manual keyboard plus at least one screen-reader pass are recorded;
- findings are ordered by user impact with element, criterion and evidence.

Report the commands and tools used, browser and assistive-technology versions, pages and states covered, and anything not tested.

## Related first-party skills

Load only what the task needs.

- `frontend`: cross-cutting interface rules and capability selection.
- `frontend-components`: component contract, variants and native-element choice.
- `frontend-layout`: reflow, focus visibility under sticky elements, target size and RTL.
- `frontend-forms`: validation flow, error summaries and submission states.
- `frontend-navigation` (planned): route-change focus, skip links and current-page state.
- `frontend-feedback`: loading, toast and live-region behavior.
- `html-css`: semantic HTML and CSS fundamentals.
- `ui-ux-design` (planned): contrast tokens, motion and inclusive interaction design.
- `testing` (planned) and `testing-visual` (planned): regression coverage for accessibility.
- `security`: authentication, overlays and third-party script risk.

## External recommendations

- `vercel-design` — upstream `vercel-labs/agent-skills`, selector `web-design-guidelines`. Conditional: optional interface-review heuristics when the client already provides it. It does not replace WCAG testing or assistive-technology verification. Disabled by default and never bundled. First-party fallback: this skill's audit workflow and `references/audit-and-verification.md`.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, W3C Recommendation 12 December 2024. Accessed 2026-12-07.
- W3C WAI, *How to Meet WCAG (Quick Reference)*, updated 22 September 2025. Accessed 2026-12-07.
- W3C, *WAI-ARIA 1.2*, W3C Recommendation 6 June 2023; *ARIA in HTML*, W3C Recommendation 11 August 2026. Accessed 2026-12-07.
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07.
- MDN, *Accessibility on the web*, last modified 2025-08-12; *Constraint validation*, last modified 2026-10-14; *The dialog element*, last modified 2026-11-10. Accessed 2026-12-07.
- MDN, *Structuring content with HTML*, last modified 2026-11-30; *Using media queries*, last modified 2026-09-08. Accessed 2026-12-07.

## Reference map

| File | Load when |
|---|---|
| [Keyboard and focus](references/keyboard-and-focus.md) | Implementing or debugging tab order, composite widgets, modals, route changes or focus return |
| [Semantics and ARIA](references/semantics-and-aria.md) | Choosing native markup, writing accessible names, or deciding whether ARIA is justified |
| [Audit and verification](references/audit-and-verification.md) | Planning an audit, combining automated/manual/AT evidence, or writing findings |
| [Sources](references/sources.md) | Checking the exact WCAG criterion, ARIA rule or source date |
