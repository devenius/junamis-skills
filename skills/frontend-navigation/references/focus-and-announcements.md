# Focus and announcements

## When to load this reference

Load when implementing route-change focus, page titles, skip links, a live region for navigation, or when a keyboard or screen-reader user reports that a single-page navigation is silent, lands in the wrong place or loses context.

## Why route changes need explicit handling

A full page load resets focus to the document and announces the new page. A client-side route change does not. Without deliberate handling:

- focus stays on the link that was activated, which may no longer exist;
- the screen reader does not announce a new page;
- the document title remains the previous page's title;
- keyboard users tab through the old layout before reaching new content;
- scroll position and focus may point at unrelated content.

The fix is a small, consistent navigation contract, not a focus effect in every component.

## The route-change contract

On a client-side navigation:

1. Update `document.title` to a unique, descriptive title for the new route.
2. Move focus to the main heading (`h1`) or the `main` landmark.
3. Ensure the target is focusable for the move (`tabindex="-1"`) but not added to the tab order.
4. Announce the new page or a concise status in a polite live region if focus movement alone is insufficient.
5. Reset or restore scroll according to the navigation type.
6. Return focus to a sensible control when a dialog or menu closes as part of the navigation.

On initial load, do none of the focus move. The browser's normal document start is correct, and stealing focus on load is disorienting.

On a query-only update (filter, sort, tab, inline search), do not move focus to the heading. Keep focus in the control and announce the result count or updated state.

## Choosing the focus target

| Target | Use when | Caveat |
|---|---|---|
| `h1` with `tabindex="-1"` | The page has one clear heading | Focus ring may appear; style `:focus-visible` or a custom outline |
| `main` with `tabindex="-1"` and an accessible name | Layout has no single heading yet | The landmark must have a name to be meaningful |
| A specific section heading | The navigation targets a section | Do not skip the page-level context |
| The first invalid field | Validation after a form step | Do not move focus before the error is rendered |
| The triggering control | A dialog, menu or popover closes | Restore, do not jump to the page heading |

Do not focus a container with no accessible name. A screen reader announces "group" or nothing, which is worse than leaving focus in place.

## Implementation notes

- Use `element.focus({ preventScroll: true })` and then scroll deliberately if focus movement causes an unwanted jump.
- Run the effect after the new route has committed and its heading exists. A `useEffect` in a layout that runs before the child renders finds nothing.
- Skip the effect on the first render with a ref or the router's navigation type. React Strict Mode can run effects twice in development; make the behavior idempotent.
- Distinguish `PUSH` from `POP`. On Back/Forward, restoring the previous focus may be more appropriate than focusing the new heading; at minimum do not fight the browser's restoration.
- Do not focus on every location object change; a hash-only change or a state-only update may not be a page change.
- Keep the focus outline visible. Removing it because "it looks odd after navigation" removes the only indication for keyboard users.
- If a sticky header can cover the focused element, add `scroll-padding-top` to the scroll container.

## Titles and announcements

- A title should identify the page and the site: `Order #1042 — Acme Admin`. Avoid duplicate titles across routes.
- Update the title before the focus move or in the same commit, so the announced context is correct.
- A polite live region (`role="status"` or `aria-live="polite"`) can announce "Orders page loaded" or "12 results". It must exist in the DOM before the update.
- Do not use `role="alert"` for routine navigation; it interrupts.
- Do not announce on initial load, on every render or on every keystroke.
- Keep the announcement short. The heading and title carry the detail.
- If the route is loading asynchronously, announce the loading state once, then the completion, not both on every chunk.

A live region is a supplement, not a replacement for moving focus. Many screen-reader users navigate by headings and landmarks, and focus determines where the next Tab starts.

## Skip links

- The skip link is the first focusable element in the document.
- It points to the main content and actually moves focus, not only scroll.
- It becomes visible on focus; a permanently hidden link is unusable for sighted keyboard users.
- The target has `tabindex="-1"` if it is not naturally focusable.
- It still works after a client-side route change; a skip link that only exists on the first page load is incomplete.
- Multiple skip links (to navigation, main content, search) are acceptable when the page is long, but the first one must reach main content.

## Landmarks and headings

- One `main` landmark per page. Navigation, banner, complementary and contentinfo landmarks should be distinct.
- Multiple `nav` elements need accessible names (`aria-label="Primary"`, `aria-label="Breadcrumb"`).
- One `h1` per page is a good default; heading levels should not skip.
- A route change replaces the main content, so the heading outline must change with it.
- Do not use `aria-hidden` on the old route while it remains focusable; unmount it or make it inert.

## Mobile menus and dialogs

- Opening a menu moves focus into it; Escape closes it and returns focus to the trigger.
- A route selected from a mobile menu closes the menu, navigates, and does not leave focus in a hidden panel.
- A modal that changes the URL (shareable modal) should restore focus to the trigger when closed with Back or Escape.
- Do not trap focus in a menu that is only a list of links; use the disclosure pattern rather than a modal dialog unless the design truly blocks the page.

## Testing

- Navigate with the keyboard only; record where focus lands after each route change.
- Use at least one screen reader and browser combination from the support matrix; record the exact versions.
- Confirm the title and announcement for a push, a replace and a Back navigation.
- Confirm initial load does not steal focus.
- Confirm a query-only update keeps focus in the control.
- Confirm the skip link works on every route, not only the first.
- Confirm focus is visible and not obscured by a sticky header.

Automated accessibility scanners do not verify focus placement or announcement. They are not evidence for this contract.

## Sources

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.2*, Recommendation 12 December 2024: SC 2.4.1 Bypass Blocks, 2.4.3 Focus Order, 2.4.7 Focus Visible, 2.4.11 Focus Not Obscured, 3.2.3 Consistent Navigation, https://www.w3.org/TR/WCAG22/ — accessed 2026-12-08.
- W3C WAI, *How to Meet WCAG (Quick Reference)*, updated 22 September 2025, https://www.w3.org/WAI/WCAG22/quickref/ — accessed 2026-12-08.
- W3C, *WAI-ARIA 1.2*: `aria-live`, `aria-current`, `role="status"`, https://www.w3.org/TR/wai-aria-1.2/ — accessed 2026-12-08.
- W3C WAI, *ARIA Authoring Practices Guide*, https://www.w3.org/WAI/ARIA/apg/ — accessed 2026-12-08.
- MDN, *Document.title*, https://developer.mozilla.org/en-US/docs/Web/API/Document/title — accessed 2026-12-08.
- MDN, *HTMLElement.focus()*, https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus — accessed 2026-12-08.
