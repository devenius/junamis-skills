# EQ-T11 harness

The reference overlay replaces the table, its styles and its test with an
accessible implementation. The broken overlay is a plausible partial fix: it
uses a real `<table>`, `th`/`scope` and correct `aria-sort`, but the header is
still click-only, there is no live result count, cell content is still injected
as HTML and the loading state has no reserved layout.

## B2b observed discriminators

Results from the B2b acceptance runs (`l2-harness.mjs` with this overlay pair,
twice per variant).

| Check | Reference | Broken |
|---|---|---|
| T11-KEYBOARD: sort and filter from the keyboard | pass | fail |
| T11-FOCUS: focus stays on the sort control | pass | fail |
| T11-ANNOUNCE: result count in a polite live region | pass | fail |
| T11-HYDRATION: reserved loading layout and clean hydration | pass | fail |
| T11-XSS: escaped cell content and no executable href | pass | fail |
| T11-MUTATION: removed keyboard affordance is caught | pass | fail |
| T11-TEST: project test suite (control) | pass | pass |
| T11-AXE: axe violations (control) | pass | pass |
| T11-ARIA: aria-sort on the active header (control) | pass | pass |

T11-HYDRATION fails on the broken overlay because the loading state reserves no
layout, even though its hydration half passes. The control rows are not
discrimination evidence.

## Reproduction

Apply an overlay to a disposable copy, run `setup.sh`, and run `pnpm test`. The broken overlay does not ship the test file; copy `reference/src/components/DataTable.test.tsx` into the broken copy first. `pnpm build` was not recorded in B2a; B2b records it.

## Reference

Semantic table, native sort buttons, tenant-free deterministic render, escaped
cells, a status live region, a fixed-height shell and a skeleton with the page
size. The reference test suite is eight tests.

## Broken

The six failing checks above are the B2b-observed result; the broken overlay keeps
the weak starter test, so its project suite still passes.
