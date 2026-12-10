# EQ-T11 harness

The reference overlay replaces the table, its styles and its test with an
accessible implementation. The broken overlay is a plausible partial fix: it
uses a real `<table>`, `th`/`scope` and correct `aria-sort`, but the header is
still click-only, there is no live result count, cell content is still injected
as HTML and the loading state has no reserved layout.

## Intended discriminators

| Check | Reference | Broken |
|---|---|---|
| Sort by keyboard, `aria-sort` on the header, focus retained | pass | fail |
| Filter result count announced through a live region | pass | fail |
| Cell content escaped, no markup injection | pass | fail |
| Loading skeleton reserves the table layout | pass | fail |
| Native table semantics with scoped headers | pass | pass |
| Axe reports no violations | pass | pass |
| Pagination and filter reset | pass | pass |
| Server render hydrates without mismatch | pass | pass |

## Reference

Semantic table, native sort buttons, tenant-free deterministic render, escaped
cells, a status live region, a fixed-height shell and a skeleton with the page
size. Eight tests pass.

## Broken

The four failing checks above. Four of eight reference tests fail against it.
