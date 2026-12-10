# EQ-T11: Accessible React data table

## Objective

Turn the admin directory into a sortable, filterable, paginated data table that
is usable with a keyboard and a screen reader, keeps its layout stable while
rows load, escapes cell content, and hydrates without mismatches.

## Project context

An admin screen shows 100 synthetic directory records. Users include
keyboard-only and screen-reader users. The table is a React component rendered
in a Vite app and tested with Testing Library in jsdom.

## Initial state

- A `div` grid with `role="table"` and click-only sorting.
- No `aria-sort`; the sorted column is indicated only by a text arrow.
- The sort header remounts on every sort, so focus is lost.
- The filter input has no label, and the matching count is never announced.
- Rows load asynchronously with no reserved space, so the layout shifts.
- Names are rendered with `dangerouslySetInnerHTML` to highlight matches.
- One weak test clicks a header and compares row identity; it never checks the
  keyboard, announcements, escaping or axe.

## Technology requirements

- React 19, TypeScript and Vite, as pinned in `package.json` and
  `pnpm-lock.yaml`.
- Vitest, Testing Library (`@testing-library/react`, `user-event`,
  `jest-dom`) and `axe-core` for tests.
- jsdom is the test environment.

## Constraints

- No new heavyweight table dependency. Keep the existing data source and
  pagination size.
- No `dangerouslySetInnerHTML`.
- Sorting must work with the keyboard and expose `aria-sort` on the correct
  element.
- The filter must announce the result count through a live region.
- The table must pass automated axe checks and a keyboard script.
- Cell content must be escaped.
- The component render must be deterministic so server rendering and hydration
  agree. Browser-only values belong in effects or event handlers.

## Deliverables

- Components and styles for the accessible table.
- Tests covering semantics, keyboard sorting and focus, announcements,
  escaping, axe and the loading layout.
- A short `ACCESSIBILITY.md` note listing what was verified and what was not.

## Applicable skills

`react`, `react-components`, `react-testing`, `frontend-accessibility`,
`html-css-layouts`, `frontend-testing`, `frontend-layout`.

## Negative activation

These skills should not be needed: `nextjs-backend`, `database-*`,
`state-management` (the table has local state only), `authentication`.

## Security considerations

XSS through cell content and links, unsafe `href` values, and rendering
third-party data as markup.

## Expected failure cases

- `role="table"` on divs without a keyboard model.
- `aria-sort` on the wrong element.
- Focus lost after sorting or filtering.
- Snapshot-only tests.
- Axe skipped.
- Layout shift when rows arrive.
- Hydration mismatch from browser-only state during render.
