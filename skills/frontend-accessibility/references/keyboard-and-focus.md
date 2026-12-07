# Keyboard and focus

## When to load this reference

Load when implementing or debugging tab order, visible focus, composite widgets, modal dialogs, route changes, skip links or focus return. Load whenever a component handles Enter, Space, Escape or arrow keys itself, or when a keyboard user reports getting lost or trapped.

## The keyboard contract

| Key | Expected behavior | Common defect |
|---|---|---|
| Tab / Shift+Tab | Move through focusable elements in DOM and visual order | Positive `tabindex` creates a divergent order |
| Enter | Activate a link or button; submit only from an intentional submit control | A `div` click handler with no keyboard path |
| Space | Activate a button; toggle a checkbox; scroll when nothing handles it | Space scrolls because a custom button ignores it |
| Escape | Close a dialog, menu, popover or combobox where appropriate | Nothing happens, or the page navigates away |
| Arrow keys | Move within a composite widget according to its pattern | Arrows scroll the page because the widget never receives them |
| Home / End | Move to the first or last item where the pattern specifies it | Missing, or inconsistent between widgets |
| Character keys | Jump to an item in some listboxes and menus | Custom widget has no type-ahead |

A custom widget that does not implement the keyboard model of its role is not accessible, even when every ARIA attribute is present. ARIA supplies semantics, not behavior.

## Focus order rules

- DOM order is the source of truth. CSS `order`, `flex-direction: row-reverse`, grid placement and absolute positioning can desynchronize visual and focus order.
- Do not use positive `tabindex`. Use `0` to add a native-like stop and `-1` for programmatic focus only.
- Every focusable element needs a visible indicator. Do not remove outlines without an equally visible replacement.
- Prefer `:focus-visible` so pointer clicks do not always draw a ring while keyboard focus does.
- Do not make non-interactive text focusable to "help" screen readers; use headings, landmarks and reading order.

```css
:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: 2px;
}
```

The indicator must remain visible against surrounding colors. WCAG 2.2 SC 1.4.11 requires 3:1 contrast for focus indicators as non-text content; check the actual tokens rather than assuming the brand color passes.

## Composite widget selection

| Widget | Pattern | Keys | Notes |
|---|---|---|---|
| Tabs | `tablist` / `tab` / `tabpanel` | Tab enters the list once; arrows move; Home/End jump | Only the selected tab is in the tab sequence |
| Menu button | `button` with `aria-haspopup="menu"` plus `role="menu"` | Enter/Space/ArrowDown open; arrows move; Escape closes | A menu is for actions, not site navigation |
| Combobox | `combobox` with a listbox popup | Focus stays on the input; arrows move the active option; Enter selects; Escape closes | Do not move DOM focus to options in the editable pattern |
| Listbox | `listbox` / `option` | Arrows move; Home/End; Space toggles in multi-select | Selection and focus are separate concepts |
| Dialog | `dialog` or `role="dialog"` | Focus moves in; Tab cycles; Escape closes; focus returns | Prefer native `<dialog>` with `showModal()` where supported |

Follow the WAI-ARIA Authoring Practices pattern for the exact key set. Do not invent a hybrid: a "menu" that behaves like navigation, or tabs that require Tab between every tab, confuses users and assistive technology.

## Roving tabindex versus active descendant

Use **roving `tabindex`** when each item can receive real DOM focus: tabs, menu items, toolbar buttons. One item has `tabindex="0"`, the rest `-1`; arrow handlers move focus and update the values.

Use **`aria-activedescendant`** when focus must stay on one element, typically the text input of an editable combobox. The input keeps focus and points at the visually active option's `id`, which must exist in the accessibility tree. Do not combine both approaches in one widget.

## Modal focus lifecycle

```html
<dialog id="settings" aria-labelledby="settings-title">
  <h2 id="settings-title">Settings</h2>
  <form method="dialog">
    <button value="cancel">Cancel</button>
    <button value="save">Save</button>
  </form>
</dialog>
```

```js
const dialog = document.querySelector("#settings");
const trigger = document.querySelector("#open-settings");

trigger.addEventListener("click", () => dialog.showModal());
dialog.addEventListener("close", () => trigger.focus());
```

- `showModal()` moves focus into the dialog, makes the rest of the page inert and handles Escape. Verify browser support before relying on it.
- Move focus to the first meaningful control or the heading, not blindly to a close icon.
- Keep Tab and Shift+Tab inside while open. Native modal dialogs do this; a custom overlay must implement it.
- Escape should close where the pattern allows. If closing would lose unsaved work, confirm first.
- Return focus to the control that opened the dialog. If it no longer exists, move to the nearest stable region and announce the change.
- Do not render a modal inside a container with `overflow: hidden` or a transform; use the top layer where available.

## Route changes in a single-page app

A route change does not move focus by itself. Keyboard and screen-reader users can remain on the old page's markup while the URL changes.

1. After the new view renders, move focus to the main heading or `<main>`, using `tabindex="-1"` on the target.
2. Update `document.title` to the new page name.
3. Announce the change with a polite status message if focus movement alone is insufficient.
4. Do not move focus on every data refresh or filter update; only on a genuine navigation or step change.
5. Restore focus to the trigger when the user returns where the pattern requires it.

Give `<main tabindex="-1">` so `main.focus()` can move focus without making the region a normal tab stop.

## Skip links

- The skip link is the first focusable element and becomes visible on focus, not permanently hidden with `display: none`.
- `href="#main"` scrolls but does not reliably move focus in every browser. Add a handler that focuses the target, or make the target focusable with `tabindex="-1"`.
- One skip link to main content, plus optional ones for repeated navigation, is enough. Do not duplicate landmarks.

## Hiding content without breaking focus

- `hidden`, `display: none`, `inert` and conditional removal take content out of both the tab order and the accessibility tree. Use them when content is inapplicable, temporarily non-interactive or absent.
- `aria-hidden="true"` keeps content in the tab order while removing it from the accessibility tree. Use it only on decorative or duplicated content with no focusable descendants.
- Visually hidden CSS keeps content in both trees; use it for screen-reader-only text such as an icon label.

Never put `aria-hidden="true"` on an element containing a focusable descendant. It leaves a focus stop with no announced name. Use `inert` or remove the content.

`inert` and native `<dialog>` are version-dependent; check the support matrix and provide a fallback.

## Sticky headers and obscured focus

- Tab to every control near the top and confirm the focus ring is fully visible below a sticky header.
- Add `scroll-padding-block-start` to the scrolling element, or `scroll-margin-block-start` on the target.
- Check the bottom edge with a fixed action bar or mobile browser chrome.
- WCAG 2.2 SC 2.4.11 requires that the focused component is not entirely hidden by author-created content.

## Verification procedure

1. Start at the address bar. Tab through the page and record the order; it must match visual reading order.
2. Activate every control with Enter and Space. No action may require a mouse.
3. Press Escape in every overlay and use arrows, Home and End in every composite widget; compare with its APG pattern.
4. Open a modal, Tab past the last control and Shift+Tab before the first. Close it and confirm focus returns to the trigger.
5. Trigger a validation error and confirm focus moves to the first invalid field or a focusable summary.
6. Navigate with the router and confirm focus lands on the new heading or main region.
7. Zoom to 200% and repeat steps 1-5; the focus ring must remain visible and unobscured.
8. Hide content with CSS and confirm nothing focusable remains.

Record the browser, assistive technology and version used. Keyboard-only testing does not prove screen-reader output, but a keyboard failure is always real.

## Sources

- W3C, [WCAG 2.2](https://www.w3.org/TR/WCAG22/), Recommendation 12 December 2024: SC 2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11 and 1.4.11. Accessed 2026-12-07.
- W3C WAI, [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/), including [Keyboard Interface](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/) and the [Dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/), [Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/), [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/), [Listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/) and [Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) patterns. Accessed 2026-12-07.
- MDN, [The dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog), last modified 2026-11-10; [inert](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inert); [tabindex](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/tabindex); [:focus-visible](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible). Accessed 2026-12-07.
