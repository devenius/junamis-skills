# Accessibility sources

## When to load this reference

Load when confirming which criterion, ARIA rule or APG pattern supports a finding, recording the evidence behind an audit, or checking a version-dependent claim such as native dialog, `inert` or WCAG 2.2 additions. Load before citing a standard in a report.

## What counts as a source here

Prefer, in order:

1. the W3C Recommendation or Working Draft that defines the requirement;
2. W3C WAI guidance and the ARIA Authoring Practices Guide for technique and pattern;
3. MDN for browser behavior, element semantics and compatibility;
4. web.dev or another maintained publisher for practice, clearly separated from normative requirements;
5. the project's own target standard, support matrix and test evidence for anything specific to the product.

A remembered screen-reader behavior, an undated blog post or a vendor claim is not evidence. Record what was actually tested and on which versions.

## Source register

| Source | Supports in this skill | Date |
|---|---|---|
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/) | Normative success criteria and conformance levels | Recommendation 12 December 2024 |
| [How to Meet WCAG (Quick Reference)](https://www.w3.org/WAI/WCAG22/quickref/) | Criterion wording, techniques and sufficient techniques | Updated 22 September 2025 |
| [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/) | Roles, states, properties and accessible name computation | Recommendation 6 June 2023 |
| [ARIA in HTML](https://www.w3.org/TR/html-aria/) | Which ARIA roles and attributes are allowed on HTML elements | Recommendation 11 August 2026 |
| [HTML Accessibility API Mappings 1.0](https://www.w3.org/TR/html-aam-1.0/) | How HTML maps to platform accessibility APIs | Accessed 2026-12-07 |
| [ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/) | Keyboard patterns for composite widgets | Accessed 2026-12-07 |
| [APG: Keyboard Interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) | Focus, tab order and composite-widget keyboard behavior | Accessed 2026-12-07 |
| [APG: Names and Descriptions](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/) | Name computation and labeling guidance | Accessed 2026-12-07 |
| [APG: Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) | Modal focus lifecycle and keys | Accessed 2026-12-07 |
| [APG: Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) | Tab list keyboard model and roving tabindex | Accessed 2026-12-07 |
| [APG: Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) | Editable combobox, active descendant and selection | Accessed 2026-12-07 |
| [APG: Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) | Menu button keys and dismissal | Accessed 2026-12-07 |
| [APG: Listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) | Single and multi-select listbox behavior | Accessed 2026-12-07 |
| [APG: Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) | Interactive grid keyboard model | Accessed 2026-12-07 |
| [WCAG-EM 1.0](https://www.w3.org/TR/WCAG-EM/) | Evaluation methodology and sampling | Accessed 2026-12-07 |
| [WAI: Evaluating Web Accessibility](https://www.w3.org/WAI/test-evaluate/) | Manual evaluation approach | Accessed 2026-12-07 |
| [WAI: Easy Checks](https://www.w3.org/WAI/test-evaluate/easy-checks/) | Quick manual checks | Accessed 2026-12-07 |
| [WAI: Forms Tutorial](https://www.w3.org/WAI/tutorials/forms/) | Labels, errors and form structure | Accessed 2026-12-07 |
| [WAI: Tables Tutorial](https://www.w3.org/WAI/tutorials/tables/) | Captions, headers and table relationships | Accessed 2026-12-07 |
| [MDN: Accessibility on the web](https://developer.mozilla.org/en-US/docs/Web/Accessibility) | Browser semantics, ARIA and practical guidance | Last modified 2025-08-12 |
| [MDN: The dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog) | Native modal behavior and support | Last modified 2026-11-10 |
| [MDN: inert](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inert) | Removing a subtree from focus and the accessibility tree | Accessed 2026-12-07 |
| [MDN: Constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation) | Native validity states and error behavior | Last modified 2026-10-14 |
| [web.dev: Learn Accessibility](https://web.dev/learn/accessibility/) | Practice-oriented course material | Accessed 2026-12-07 |

## Normative versus advisory

- **Normative.** WCAG success criteria define conformance for a stated level. ARIA defines roles, states and name computation. A project targeting WCAG 2.2 AA inherits the 2.2 criteria; a project targeting 2.1 does not automatically inherit 2.2-only criteria.
- **Advisory.** MDN, web.dev and the APG explain behavior and accepted technique. The APG is authoritative for pattern design but is not itself a conformance standard; WCAG remains the requirement.
- **Project-specific.** The target standard, support matrix, component-library guarantees and exception policy are product decisions. No external source can replace them.

Do not turn an advisory recommendation into a conformance failure without a criterion and a user impact.

## Version statements used in this skill

- WCAG 2.2 first became a W3C Recommendation on 5 October 2023; the current edition is dated 12 December 2024. Its additions include 2.4.11 Focus Not Obscured (Minimum), 2.5.7 Dragging Movements, 2.5.8 Target Size (Minimum), 3.2.6 Consistent Help, 3.3.7 Redundant Entry and 3.3.8 Accessible Authentication (Minimum).
- WAI-ARIA 1.2 became a W3C Recommendation on 6 June 2023. ARIA in HTML was published as a Recommendation on 11 August 2026.
- Native `<dialog>` with `showModal()`, the `inert` attribute and `:focus-visible` have version-dependent browser support. Check the project's matrix and provide a fallback rather than assuming current support.
- Screen-reader and browser combinations change independently of the standards. A pattern that is correct in the accessibility tree can still be announced differently across AT versions; only a test on the actual combination is evidence.

The installed browser and AT versions and the project's support matrix win over any statement here. A source date is the date of the document, not a claim about the project.

## How to use a source in a finding

1. Name the criterion or ARIA rule at stake, with its number.
2. Cite the document and date, not a paraphrase of a paraphrase.
3. State the project evidence: element, computed role and name, keyboard or AT observation, screenshot.
4. Separate what the source requires from what the project observed. If they disagree, report both and treat the tested behavior as the working constraint pending a decision.
5. If the AT combination was not tested, mark the claim unverified rather than inferring output from markup.

## What this reference does not source

- Visual hierarchy, brand color and interaction concept: `ui-ux-design`.
- Component API and variants: `frontend-components`.
- Layout, reflow and target-size implementation: `frontend-layout`.
- Validation flow and submission states: `frontend-forms`.
- Route-change focus and skip links at the navigation level: `frontend-navigation`.
- Loading, toast and live-region behavior: `frontend-feedback`.
- Native mobile and desktop accessibility: the platform skill.
- Legal conformance certification: an accredited auditor, not this skill.

## Maintenance note

Re-check this register when WCAG is revised, when ARIA or ARIA in HTML is updated, when a target browser changes support for `<dialog>`, `inert` or focus features, or when the support matrix changes. Record the date of the check and the versions tested; do not update a compatibility or AT claim from memory.

## Sources

- W3C, [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/), W3C Recommendation 12 December 2024. Accessed 2026-12-07.
- W3C WAI, [How to Meet WCAG (Quick Reference)](https://www.w3.org/WAI/WCAG22/quickref/), updated 22 September 2025. Accessed 2026-12-07.
- W3C, [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/), W3C Recommendation 6 June 2023; [ARIA in HTML](https://www.w3.org/TR/html-aria/), W3C Recommendation 11 August 2026; [HTML Accessibility API Mappings 1.0](https://www.w3.org/TR/html-aam-1.0/). Accessed 2026-12-07.
- W3C WAI, [ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/) and its keyboard, naming and pattern pages, including Dialog (Modal), Tabs, Combobox, Menu Button, Listbox and Grid. Accessed 2026-12-07.
- W3C, [WCAG-EM 1.0](https://www.w3.org/TR/WCAG-EM/); WAI, [Evaluating Web Accessibility](https://www.w3.org/WAI/test-evaluate/) and [Easy Checks](https://www.w3.org/WAI/test-evaluate/easy-checks/). Accessed 2026-12-07.
- MDN, [Accessibility on the web](https://developer.mozilla.org/en-US/docs/Web/Accessibility) (2025-08-12); [The dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog) (2026-11-10); [Constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation) (2026-10-14); [inert](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inert). Accessed 2026-12-07.
- web.dev, [Learn Accessibility](https://web.dev/learn/accessibility/). Accessed 2026-12-07.
