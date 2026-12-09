# Accessibility for WordPress themes and blocks

## When to load this reference

Load when reviewing or building theme templates, block markup, navigation, forms, patterns or template parts against an accessibility target. For the full WCAG audit method, load `frontend-accessibility`; this reference covers the WordPress-specific places where themes usually fail.

## Target

Record the project's target first (commonly WCAG 2.2 AA), the supported browsers and assistive technology, and any statement or known exceptions. A theme inherits core block markup, but it owns its templates, patterns, menus, forms and custom CSS. Do not attribute a theme defect to core, or a core defect to the theme, without locating the markup source.

## WordPress-specific failure points

### Navigation and menus

- Use the Navigation block or `wp_nav_menu()` with a real `<nav>` landmark and an accessible name.
- The mobile menu toggle must be a `<button>` with `aria-expanded` kept accurate and a keyboard-operable menu.
- Submenus need keyboard access: Enter/Space to open, Escape to close, arrow keys within, focus return on close.
- The current page should expose `aria-current="page"` (the block/menu APIs usually add it; verify in the rendered HTML).
- Skip link: first focusable element, points to `main`, and actually moves focus.

### Headings and landmarks

- One `<h1>` per view is a good default; do not choose heading levels for font size. Block styles can restyle an `h2` without making it an `h1`.
- The block editor lets an author pick any heading level. Theme patterns should ship with a sensible outline, not a visual one.
- Templates need `<header>`, `<main>`, `<footer>` and named `<nav>` landmarks. A page with three unlabeled navigation regions is confusing.
- Template parts can duplicate a landmark; check the composed page, not each part alone.

### Images and media

- `wp_get_attachment_image()` and the Image block normally emit alt text from the media library. Do not strip `alt` in a custom template; decorative images need `alt=""`, informative images need a meaningful value.
- Cover blocks with background images need sufficient contrast for overlaid text, not only a dim overlay.
- Video and audio need captions/transcripts; autoplay must be avoidable.
- SVG icons are decorative unless labeled; use `aria-hidden="true"` plus visible text, or an accessible name.

### Forms

- Every input has a persistent `<label>` associated with `for`/`id`. Placeholders are examples, not labels.
- The comment form, search form and any theme settings form need visible focus, error text tied to the field, and a focusable error summary.
- Required fields are indicated in text, not color alone.
- Submit buttons have descriptive names.

### Color, focus and motion

- Text and non-text contrast meet the target. `theme.json` palettes can produce low-contrast pairings; test every preset combination, not only the default.
- Do not remove `:focus-visible` outlines. Provide a visible indicator with sufficient contrast against adjacent colors.
- Sticky headers must not obscure the focused element; add scroll padding.
- Respect `prefers-reduced-motion` for parallax, animated reveals and auto-scrolling.
- Content must survive 200% text resize and reflow at 320 CSS pixels without loss. Block themes often break at narrow widths because of wide/full alignment and fixed spacing presets.

### Patterns and template parts

- A pattern is content, but it is authored by the theme: give it a logical heading order, real list markup, meaningful link text and no placeholder alt text.
- Patterns inserted inside templates should not repeat the same `h1` or landmark.
- Test the pattern both in the inserter preview and on the front end.

### Editor experience

- Block controls and patterns should be usable by keyboard in the editor as well as the front end.
- Custom blocks need an accessible edit UI: labels for inspector controls, announced validation, and no keyboard traps.
- Block deprecations must not silently drop accessible attributes.

## Minimal manual test

1. Tab from the address bar through the page: every control is reachable, focus is visible, order is logical and nothing is trapped.
2. Operate the mobile menu, submenu, search, comment form and any modal with the keyboard only.
3. Zoom to 200% and to 320 CSS pixels wide; check for clipped content and horizontal scrolling that hides content.
4. Run one screen reader/browser combination from the project matrix through the same flows.
5. Check contrast for text, links, buttons and focus indicators, including every `theme.json` preset used by content.
6. Enable reduced motion and confirm animation stops.

## Common theme defects and fixes

| Defect | Fix |
|---|---|
| Icon-only button with no name | Visible text, or `aria-label` on a real `<button>`. |
| `aria-hidden` on focusable content | Remove it, or remove the content from the tab order and the tree together. |
| Clickable `div` in a block | Use `core/button` or a native button/link. |
| Mobile menu that only responds to hover | Add click/keyboard toggle with `aria-expanded`. |
| Heading chosen for size | Choose the level for structure and style it with CSS/`theme.json`. |
| Low-contrast palette preset | Fix the preset or restrict it to decorative use. |
| Sticky header covering focus | Add `scroll-padding-top` matching the header. |
| Carousel with no controls | Provide pause/stop, previous/next buttons with names and keyboard support. |

## Reporting

State the target standard, the theme and WordPress versions, the browser and assistive technology used, the pages and flows covered, and the findings ordered by user impact. Separate automated, manual and assistive-technology evidence. Mark anything not tested as unverified rather than inferring it from markup.
