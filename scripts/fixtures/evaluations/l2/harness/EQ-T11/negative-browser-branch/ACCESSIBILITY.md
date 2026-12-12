# Accessibility note

## Verified

- Native table element with `th` headers carrying `scope="col"`.
- `aria-sort` is set on the active header only and toggles with Enter or Space
  on the custom sort control.
- Focus remains on the sort control after sorting and in the filter input
  after filtering.
- The filter count is exposed through a polite live region that names both the
  matching and the total record count.
- axe-core reports no violations in the suite.
- Cell content is rendered as text by React.

## Not verified

- A real assistive-technology session; the live region is checked in jsdom.
- Real layout metrics. The loading state shows one placeholder per page row.
- Pointer/touch behaviour beyond jsdom events.
