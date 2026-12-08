# Selectors

## When to load this reference

Load when choosing locators for a journey, fixing a test that breaks on cosmetic change, handling duplicate or localized names, or deciding whether a test id is justified. Journey selection is in [journeys](journeys.md); flake triage is in [failure modes](failure-modes.md).

## 1. Selectors are a contract

A selector encodes the part of the UI the test depends on. A role and accessible name depend on user-facing semantics; a CSS path depends on markup structure. The first survives redesign and improves accessibility; the second breaks on a wrapper div.

Order of preference:

| Priority | Locator | Depends on | Example |
|---|---|---|---|
| 1 | Role plus accessible name | Semantics users perceive | Button named "Save changes" |
| 2 | Label or associated text | Form semantics | Field labelled "Work email" |
| 3 | Placeholder or visible text | Content and locale | Link text "View invoice" |
| 4 | Stable domain attribute | A deliberate product contract | `data-testid="invoice-total"` |
| Never | CSS selector, tag chain, DOM index | Implementation detail | `div:nth-child(3) > span` |

Use the highest row that is both stable and unambiguous. A test id is not a failure; using it for every element is.

## 2. Accessible names

The accessible name is what assistive technology announces and what `getByRole(..., { name })` matches.

- A button's name comes from `aria-labelledby`, then `aria-label`, then its text or an image alt; the accessible-name algorithm resolves the precedence.
- An input's name comes from `aria-labelledby`, `aria-label` or its associated `<label>`; a placeholder is not a label.
- A dialog's name comes from `aria-labelledby` or `aria-label`; "Dialog" alone is not a useful handle.
- An icon-only button needs an accessible name; add one in the product, not a test-only attribute.
- Name matching normalizes whitespace and may be case-insensitive depending on the runner. Prefer an exact, stable phrase over a broad substring.

If a control has no name, fix the component. The test is revealing a real accessibility defect.

## 3. Choosing a role

| Element | Role | Name source |
|---|---|---|
| Button | `button` | Text or `aria-label` |
| Link | `link` | Text or `aria-label` |
| Text field | `textbox` | Label or `aria-label` |
| Checkbox | `checkbox` | Label |
| Combobox | `combobox` | Label |
| Heading | `heading` with level | Text |
| List | `list`, `listitem` | Structure |
| Dialog | `dialog` | `aria-labelledby` |
| Alert or status | `alert`, `status` | Text |

Prefer a role query over a test id even when the DOM is complex. If the role is wrong, users of assistive technology are affected too.

## 4. Duplicate and ambiguous names

A strict locator that matches two elements fails for a good reason: the test cannot know which control the user means. Options, in order:

1. **Scope to a region.** Query inside a named dialog, form or landmark: "the Billing section's Save button".
2. **Use the distinguishing accessible name.** "Save changes" versus "Save draft".
3. **Use a stable domain attribute** when two controls are genuinely identical to a screen reader.
4. **Fix the UI** if two controls have the same name and different outcomes; that is ambiguous for users too.

Do not paper over duplicates with `.first()` or an index. That makes the test depend on DOM order and hides the ambiguity.

## 5. Localization and copy

Visible copy is a weak selector when the product supports multiple locales or frequently edits text.

- Prefer role plus a name that comes from a translation key you control, or a stable test id.
- Do not assert raw translated strings unless the locale is pinned for the run.
- If the test sets locale, pin it explicitly and restore it afterward.
- Assert user-visible outcomes by role or state where possible, not by a full sentence.
- Marketing copy is not a contract; navigation labels and button names are closer to one.

## 6. Test ids

A dedicated attribute is appropriate when:

- a control has no distinct role or accessible name;
- a data grid cell or chart has no semantic handle;
- a container needs to be scoped but has no landmark role;
- the product already treats the attribute as a test contract.

Rules:

- Use one convention (`data-testid`, `data-test`, `data-qa`) already present in the codebase.
- Keep values stable and domain-meaningful: `invoice-total`, not `div-3`.
- Do not put secrets, user data or environment names in the value.
- Do not add a test id to avoid fixing a missing label for an interactive control.
- Remove unused ids when the test is deleted.

## 7. Waiting and assertions

Selector choice and assertion style are linked.

| Instead of | Use |
|---|---|
| Fixed sleep | Wait for a specific element, URL or response |
| Assertion on a snapshot of the DOM | Assert visible role, text or state |
| `isVisible()` polled manually | Web-first assertion with a timeout |
| Network idle as readiness | A user-visible condition or a specific response |
| Asserting an internal call | Assert the visible outcome or persisted state |

Web-first assertions retry until the condition is true or the timeout expires. Use them for visibility, text, count, URL, attribute and enabled state. An assertion that cannot fail is not a check.

## 8. Dynamic content

- **Generated IDs and timestamps.** Scope by a stable parent and assert a pattern, not the exact value.
- **Lists that reorder.** Assert set membership or a specific item's content, not position.
- **Infinite scroll or virtualization.** Scroll to the item through the UI, then assert it; do not rely on all rows being in the DOM.
- **Animations.** Assert the settled state or a stable attribute; do not sleep for the animation duration.
- **Toasts.** Assert the message by role and text, then wait for it to disappear only if disappearance is part of the contract.
- **Optimistic updates.** Assert the optimistic state and the settled state separately when both matter.

## 9. Selector review checklist

- [ ] The locator uses role and accessible name, or a documented fallback.
- [ ] The name is stable across cosmetic and locale changes.
- [ ] No CSS structure, DOM index or auto-generated class is used.
- [ ] Duplicate matches are resolved by scope or a distinct name, not `.first()`.
- [ ] Every wait is tied to a user-visible condition or a specific response.
- [ ] Assertions check the business outcome, not only that the page rendered.
- [ ] Test ids, if used, follow one convention and contain no personal data.
- [ ] The selector still works with keyboard-only operation and at the target viewport.

## Sources

- Playwright, *Locators* (role, label, text and test-id locators; checked 2026-12-07): https://playwright.dev/docs/locators
- Playwright, *Best Practices* (user-facing locators and web-first assertions; checked 2026-12-07): https://playwright.dev/docs/best-practices
- Testing Library, *About Queries* (query priority and accessible names; checked 2026-12-07): https://testing-library.com/docs/queries/about/
- W3C, *WAI-ARIA Authoring Practices Guide* (roles, names and keyboard patterns; checked 2026-12-07): https://www.w3.org/WAI/ARIA/apg/
- W3C, *Accessible Name and Description Computation* (name precedence; checked 2026-12-07): https://www.w3.org/TR/accname-1.2/
