# Choosing Jest, Vitest, Cypress or Playwright

## Jest versus Vitest

Both are JS/TS unit and integration runners.

| Concern | Jest | Vitest |
|---|---|---|
| Ecosystem | Long-established, broad framework presets | Vite-native, fast, growing |
| Transform | Babel/ts-jest/SWC explicitly configured | Reuses Vite plugins and esbuild |
| ESM | Experimental, needs `--experimental-vm-modules` | Native ESM |
| Config | `jest.config.*`, presets, projects | `vitest.config.*`, Vite config |
| API | `jest.*`, `expect`, snapshots | `vi.*`, largely Jest-compatible |
| DOM | `jsdom`/`node` environments | `jsdom`/`happy-dom`/`node`, browser mode |
| Migration | Mature corpus | Migration guide exists; not mechanical |

Choose Jest when: the project already has a Jest corpus, transform chain and snapshots; the framework integration is Jest-first; or the team wants the most documented path. Choose Vitest when: the project is Vite-based and can reuse its plugins; native ESM matters; or speed and browser-mode are priorities. The detailed migration belongs to `vitest`/`vitest-setup`; this skill only makes the decision.

Do not present a migration as a rename. `jest.mock` hoisting, timer APIs and manual mocks differ.

## Jest versus Cypress/Playwright

- **Jest**: no real browser (jsdom at most). Best for logic, units, integration against in-process boundaries.
- **Cypress/Playwright**: real browsers, full app, journeys. Best for E2E and real component rendering.
- If the risk needs real layout, focus, paint or a multi-page journey, Jest cannot answer it even with jsdom.
- If the code is a pure function or a module boundary, a browser runner buys nothing.

Use Jest for the bulk of fast feedback, a browser tool for the few critical journeys.

## Choosing a Jest child

- Harness questions (transform, ESM, resolution, environment, setup files, coverage, projects, speed): `jest-setup`.
- Test behaviour (matchers, `jest.mock`, spies, timers, async, snapshots, fixtures, isolation, component/test-library mechanics): `jest-tests`.
- Both at once (a failing suite whose cause is unknown): start here, reproduce narrowly, then route.

## Cross-domain

- `testing-unit`: how to choose the boundary and oracle. Jest is the instrument.
- `react-testing`: React queries, `user-event`, `act`, providers. Use with Jest, not instead of it.
- `typescript`: type semantics; `jest-setup` owns how TS is transformed.
- `testing-integration`: real database/broker provisioning; `jest-tests` owns the Jest side.
- `performance`: only when a suite runtime budget was measured, not assumed.

## Recording the choice

State the constraint that decided it (existing corpus, Vite, ESM, browser need), the alternative rejected, and what would change the decision.
