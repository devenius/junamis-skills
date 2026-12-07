# Component sources

## When to load this reference

Load when you need to confirm the standard or article behind a component rule, check which version introduced an API, or record the evidence behind an accessibility claim in a review.

## Primary sources

| Source | What it supports | Date |
|---|---|---|
| [W3C, WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) | Roles, states, properties and accessible name computation | W3C Recommendation 6 June 2023; accessed 2026-12-07 |
| [W3C, ARIA in HTML](https://www.w3.org/TR/html-aria/) | Which ARIA roles are allowed on which native elements | W3C Recommendation 11 August 2026; accessed 2026-12-07 |
| [W3C WAI, ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/) | Keyboard patterns for dialogs, menus, tabs, comboboxes and disclosure | Accessed 2026-12-07 |
| [W3C, WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Conformance criteria for names, focus, contrast and input assistance | W3C Recommendation 12 December 2024; accessed 2026-12-07 |
| [WAI, WCAG 2.2 Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/) | Locating the specific success criterion behind a finding | Updated 22 September 2025; accessed 2026-12-07 |
| [MDN, Constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Constraint_validation) | Native validity states, `aria-invalid` context and form behavior | Last modified 2026-10-14; accessed 2026-12-07 |
| [MDN, The dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog) | Native modal and non-modal dialog behavior and focus | Last modified 2026-11-10; accessed 2026-12-07 |
| [MDN, Structuring content with HTML](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content) | Semantic elements, headings, lists and document structure | Last modified 2026-11-30; accessed 2026-12-07 |
| [WHATWG, HTML Living Standard](https://html.spec.whatwg.org/) | Native element semantics, form participation and parsing | Accessed 2026-12-07 |
| [MDN, The button element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button) | Button types, default submit behavior and disabled semantics | Accessed 2026-12-07 |
| [MDN, `:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible) | Visible focus styling for keyboard users | Accessed 2026-12-07 |
| [React, `useId`](https://react.dev/reference/react/useId) | Stable ids for label and ARIA relationships across SSR | Accessed 2026-12-07 |

## Version statements used in this skill

- ARIA 1.2 is the W3C Recommendation cited for roles, states and properties (6 June 2023). ARIA in HTML (11 August 2026) governs which roles may be applied to native elements.
- WCAG 2.2 is the current Recommendation cited for conformance (12 December 2024). It is the accessibility floor, not a component API.
- The APG describes keyboard patterns; it is guidance for custom widgets, not a requirement to add ARIA when a native element already provides the behavior.
- Native `<dialog>` support and `showModal()` behavior vary by browser and version. Verify the project's support matrix and fallback before relying on it.
- Stable id utilities, ref forwarding, slot syntax and portals vary by framework and major version. Confirm the installed version.
- These are documentation facts, not claims about any project. The installed version and observed behavior win.

## How to use sources

1. Prefer native semantics and the installed library over a new ARIA pattern.
2. When a source describes a behavior, record the minimum version and whether the project has it.
3. Do not turn an APG example into a claim that the project implements the full pattern.
4. Do not cite a benchmark, bundle size or accessibility-score number unless it comes from the project or a reproducible measurement.
5. When documentation and observed behavior disagree, report both and treat the project's tested behavior as the working constraint.
6. A scanner result is evidence of what the scanner checks, not proof of accessibility. Pair it with keyboard and tree inspection.

## What this skill does not source

- Full accessibility audit method, assistive-technology testing and focus policy: use `frontend-accessibility`.
- Form validation workflow, error summaries and submission: use `frontend-forms`.
- Visual language, tokens and interaction design: use `ui-ux-design` (planned).
- Framework-specific component mechanics: use the matching framework skill.
- XSS, URL handling and sanitization policy beyond component defaults: use `security`.
- Test strategy and visual regression: use `testing` and `testing-visual` (planned).

## Maintenance note

Re-check this register when a W3C Recommendation is revised, when the project upgrades its framework or component library, or when browser support for a native element changes. Record the date of the check and the installed version; do not update a claim from memory.

## Sources

- W3C, *WAI-ARIA 1.2*, W3C Recommendation 6 June 2023.
- W3C, *ARIA in HTML*, W3C Recommendation 11 August 2026.
- W3C WAI, *ARIA Authoring Practices Guide (APG)*, accessed 2026-12-07.
- W3C, *WCAG 2.2*, W3C Recommendation 12 December 2024; WAI, *Quick Reference*, updated 22 September 2025.
- MDN, *Constraint validation*, last modified 2026-10-14; *The dialog element*, last modified 2026-11-10; *Structuring content with HTML*, last modified 2026-11-30.
- WHATWG, *HTML Living Standard*, accessed 2026-12-07.
