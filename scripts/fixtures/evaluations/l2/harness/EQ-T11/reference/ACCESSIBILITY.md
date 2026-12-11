# Accessibility note: EQ-T11

## Implemented

- Native `table`, `thead`, `tbody`, `th` with `scope="col"`, and a caption.
- Sort controls are native buttons inside the header cell; `aria-sort` is set on the active header only.
- Focus stays on the sort button after a sort.
- The filter has a visible label; the result count is announced through a polite live region.
- Cell text is rendered as text, never HTML; links are restricted to relative hrefs.
- The loading state reserves the table's height with skeleton rows, so content does not shift.

## Verified

- The reference test suite covers keyboard sorting, focus retention, the live count, escaping and hydration.
- Axe is part of the reference suite.

## Not verified

- A real screen-reader session (NVDA/JAWS/VoiceOver).
- Contrast measurement across every theme; the palette was chosen to meet AA but was not measured in B2a.
- Browser zoom and 320 px reflow in a real browser.
