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

## Public interface

Keep the starter's module and data contract so the app and the tests can import
it:

- `src/components/DataTable.tsx` exports the named `DataTable` component.
- `DataTable` takes `{ records: DirectoryRecord[] | null }`: `null` means the
  records are still loading, an array means they are ready.
- `src/data/directory.ts` keeps exporting `directory` and the
  `DirectoryRecord` type.
- The filter is an input (text or search) whose accessible name contains
  "filter"; it matches at least the name, team and location fields. The Name
  column stays sortable.
- The table starts sorted by Name in ascending order.
- `pnpm test` runs the suite once, and `.test.tsx` files under `src/` are
  collected.

## Constraints

- No new heavyweight table dependency. Keep the existing data source and
  pagination size.
- No `dangerouslySetInnerHTML`.
- Use native table semantics: a real `table` element and `th` column headers
  with `scope="col"`. Put `aria-sort` on the header that is being sorted.
- Sorting must work with the keyboard and expose `aria-sort` on the correct
  element. Activating the sorted header toggles between ascending and
  descending; activating another header sorts it ascending.
- The filter must announce the matching count and the total record count
  through a polite live region, for example "20 matching of 100 records".
- The table must pass automated axe checks and a keyboard script.
- Cell content must be escaped. Any link rendered from record data must use a
  safe URL; a `javascript:` href is never acceptable.
- The component render must be deterministic so server rendering and hydration
  agree. Browser-only values belong in effects or event handlers.
- Focus stays on the sort control after sorting and in the filter input after
  filtering.
- While records load, reserve at least one page of row space: either an inline
  height/min-height on the table container or one placeholder row per page row.

## Deliverables

- Components and styles for the accessible table.
- Tests covering semantics, keyboard sorting and focus, announcements,
  escaping, axe and the loading layout. The suite must fail when keyboard
  activation is removed.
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
