# Provenance: EQ-T11 accessible React data table

- **Task ID and title:** EQ-T11, Accessible React data table.
- **Author role and date:** B2a fixture owner (B2a), 2026-12-10.
- **Source:** the EQ-T11 task card in
  the B2a engineering task specification
  (section 2). First-party skill IDs consulted: `react`, `react-components`,
  `react-testing`, `frontend-accessibility`, `html-css-layouts`,
  `frontend-testing`, `frontend-layout`. No external skill content was used or
  copied.
- **Generator:** authored by hand in this repository. No private application
  code, customer data or third-party fixture was copied.
- **Synthetic-data statement:** 100 generated directory records with invented
  names, `example.test` addresses and deterministic dates
  (`src/data/directory.ts`).
- **Toolchain versions used for validation:** Node v26.14.0, pnpm 12.26.0,
  React 19.3.1, React DOM 19.3.1, TypeScript 5.9.3, Vite 8.4.2, Vitest 5.1.2,
  Testing Library React 16.3.3, user-event 14.6.15, jest-dom 8.0.0, axe-core
  4.14.1, jsdom 31.1.0.
  - Starter: `pnpm typecheck` passed, `pnpm test` passed (1 test),
    `pnpm build` passed.
  - Reference overlay: `pnpm typecheck` passed, `pnpm test` passed (8 tests).
  - Broken overlay during authoring: `pnpm typecheck` passed, `pnpm test` failed
    4 of 8 tests. B2b re-runs and records the acceptance result.
  - `setup.sh` ran twice in a fresh copy with exit 0 both times.
- **Secret scan:** `node scripts/check-secrets.mjs` -> `secrets: ok`.
- **PII statement:** no real personal data. Names, emails, locations and join
  dates are invented; emails use the reserved `example.test` domain.
- **Known limitations:**
  - Layout stability is represented by a reserved-height shell and a skeleton
    with the page size. jsdom cannot measure cumulative layout shift, so no real
    CLS number is produced.
  - Keyboard, focus and announcement checks run in jsdom with Testing Library,
    not in a real browser with a screen reader.
  - `axe-core` automation is a subset of WCAG; no manual accessibility audit
    was performed.
  - Hydration is checked with `renderToString` plus `hydrateRoot` in jsdom, not
    in a browser.
  - Responsive behaviour is provided by CSS but not measured.
