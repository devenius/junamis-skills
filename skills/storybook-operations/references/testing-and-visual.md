# Testing, visual comparison and CI

Storybook 11 runs component tests through the Vitest addon. Visual comparison is a separate, baseline-based check. Accessibility is an addon whose results can gate CI. Keep the three evidence streams separate.

## Test layers

| Layer | Runs through | Proves |
|---|---|---|
| Render test | Every story | The component mounts in that state |
| Interaction test | `play` via Vitest addon | A behavior produces an observed outcome |
| Accessibility test | `@storybook/addon-a11y` (+ Vitest addon) | No violations for the configured axe rules |
| Visual test | Chromatic addon or equivalent | Pixels match a reviewed baseline |
| Snapshot test | Test runner snapshot | Rendered markup matches a baseline |

They answer different questions. A green visual test does not prove behavior; a green interaction test does not prove appearance.

## Vitest addon

Install: `npx storybook add @storybook/addon-vitest`.

- Requires a Vite-based framework.
- Creates a Vitest project named `storybook` by default.
- Renders stories with Playwright browsers by default.
- Run: `vitest --project=storybook`; watch mode in the UI for development.
- Coverage is available but off by default and slows the run.

CI command:

```json
{ "scripts": { "test-storybook": "vitest --project=storybook" } }
```

Use a Playwright-equipped image or install the pinned browser explicitly. Pin Node and install from the lockfile.

## Accessibility gating

- `parameters.a11y.test = 'error'` makes violations fail the run; `todo` warns; `off` skips.
- Set the level deliberately per project, file or story.
- Default rules cover WCAG 2.0/2.1 A/AA plus best practices; change `runOnly` only with a reason.
- CI output is intentionally trimmed; configure `resultTypes` if full results are required.
- axe-core catches only a subset of WCAG issues. Manual keyboard, focus, zoom and screen-reader checks remain necessary.

## Visual testing

The first-party path is the Chromatic addon (`@chromatic-com/storybook`) with a Chromatic account.

- First run establishes baselines.
- Later runs flag pixel changes for review.
- Accept intentional changes locally with a reason; never auto-accept in CI.
- Configure via `chromatic.config.json` (`projectId`, `buildScriptName`, `zip`, `debug`).
- Authenticate CI with a project token stored as a CI secret.
- Make the PR check required if visual regressions must block merges.

If the project uses another visual service (Percy, BackstopJS, Playwright screenshots), the same rules apply: pinned environment, reviewed baselines, explicit diff policy. `testing-visual` owns the method.

## CI shape

```yaml
name: UI Tests
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    container:
      image: mcr.microsoft.com/playwright:v1.58.2-noble
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22.12.0 }
      - run: npm ci
      - run: npm run test-storybook
```

Notes:

- The image tag and Node version above are illustrative from the Storybook docs at the check date; verify current tags.
- Pass `SB_URL` (the published Storybook URL) so failed tests link to a browsable story.
- Split unit, story and E2E projects so failures are attributable.
- Cache dependencies, not browser binaries, unless the image is pinned.

## Flake control

- Await interactions and assertions.
- Reset mocks and modules between stories.
- Freeze time and randomness.
- Pin browser, OS, fonts and viewport for visual work.
- Quarantine a flaky story with an owner and a fix date; do not silently retry forever.

## Reporting

Record the command, the browser/image, the pass/fail counts, the accessibility level and rule set, and the visual baseline status. Distinguish local from CI results. Never claim a run that did not happen.
