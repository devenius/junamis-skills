# Accessibility note

## Verified

- Native `table`/`thead`/`tbody`/`th` structure with `scope="col"` headers.
- `aria-sort` is exposed on the header of the sorted column and updates when
  the sort button is activated with Enter from the keyboard.
- Focus stays on the sort button after sorting and in the filter input after
  typing.
- The filter result count is rendered in a polite live region with both the
  matching and the total record count.
- Automated axe-core checks pass in the test suite.
- Cell text is rendered as text, and record links only accept http(s) URLs.

## Not verified

- Real screen-reader announcements (tests read the live region in jsdom).
- Browser layout and cumulative layout shift; the loading state reserves a
  fixed height instead.
- Touch and pointer behaviour on physical devices.
