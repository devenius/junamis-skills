# Testing and reflow

## When to load this reference

Load when planning how to test a responsive design: which widths, orientations, zoom levels, locales and container sizes, and what evidence to record.

## Test matrix

Choose from the project's support matrix, not from a generic list. A minimum useful set:

| Dimension | Values to test |
|---|---|
| Width | Narrowest supported (often 320 CSS px), a mid width, the widest breakpoint, and one width just above and below each breakpoint |
| Height | Short landscape (e.g. a phone rotated), tall desktop |
| Orientation | Portrait and landscape |
| Zoom | 100%, 200%, 400% where supported |
| Text size | Default and a large user font setting |
| Container | Full page and the narrowest real container (sidebar, card, embedded widget) |
| Input | Touch, pointer, keyboard |
| Locale | Longest string, RTL, a language with tall glyphs |
| Theme | Light, dark, high-contrast if supported |

## Reflow

Reflow means content remains usable without two-dimensional scrolling at a narrow width. WCAG 2.2 expects content to work at a width equivalent to 320 CSS pixels (and 256 CSS pixels of height for horizontal-scrolling content), except for content that requires two dimensions (maps, data tables, video, games, complex diagrams).

Test:

1. Set the viewport to 320 CSS px wide (or 1280 wide at 400% zoom).
2. Scroll only vertically. Note any horizontal scrollbar.
3. For each horizontal overflow, identify the element and decide: reflow it, wrap it, or justify it as genuinely two-dimensional.
4. Check that nothing is clipped, overlapped or cut off.

Common offenders: fixed-width tables, long unbroken URLs, wide code blocks, absolutely positioned elements, `min-width` on flex children, images without `max-width: 100%`.

## Zoom and text resize

- Browser zoom scales everything; text resize scales fonts only. Test both.
- At 200%, check that no text is clipped and all controls remain operable.
- Avoid `vh`-based fixed heights that trap content when the address bar or zoom changes.

## Automated checks

Automated tools can flag horizontal overflow at a given width, contrast and some target-size issues, but they cannot judge whether content was meaningfully preserved or whether the layout is usable. Use them as a first pass and record the manual checks separately.

## Evidence to record

- Exact widths, orientations, zoom levels, browsers and versions.
- Screenshots or notes per finding.
- What passed, what failed, and what was not tested.
- For each failure: element, symptom, affected users, and the fix or decision.

## Completion test

The design is complete for a given surface when the primary task is operable at every width and orientation in the matrix, at 200% zoom and text resize, with no unintended horizontal scrolling, and the remaining two-dimensional exceptions are named and justified.

## Checklist

- [ ] Test matrix is derived from the support matrix.
- [ ] Widths around each breakpoint are tested.
- [ ] Reflow at 320 CSS px is checked.
- [ ] 200% zoom and text resize are checked.
- [ ] Real containers, not just full page, are tested.
- [ ] RTL and long strings are tested.
- [ ] Evidence and untested combinations are recorded.
