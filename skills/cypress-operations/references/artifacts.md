# Artifacts: screenshots, videos and retention

Artifacts are how you debug a CI-only failure. They are also a storage cost and a data-leak surface.

## Configuration

Read the resolved config before changing anything:

| Option | Default | Meaning |
|---|---|---|
| `screenshotOnRunFailure` | `true` | Capture a screenshot when a test fails in `cypress run` |
| `screenshotsFolder` | `cypress/screenshots` | Where failure and `cy.screenshot()` images go |
| `video` | `false` | Record a video of the run (enable deliberately) |
| `videosFolder` | `cypress/videos` | Where videos go |
| `videoCompression` | `false` | CRF quality; `false`/`0` disables compression |
| `trashAssetsBeforeRuns` | `true` | Wipe downloads/screenshots/videos folders at the start of a run |

Defaults change by major; confirm on the installed Cypress. `cypress open` does not record video.

## A sane policy

- Screenshots on failure: on.
- Video: on for failure investigation or a short-lived debug window, off for every routine run.
- Compression: on if video is on.
- Retention: days, not months. CI provider artifact retention is a cost and privacy setting.
- Upload on failure at minimum, and link the artifact from the run summary.
- Name artifacts by spec and attempt so a retried failure is not overwritten.

## Secret exposure

Videos, screenshots, the Command Log, the browser console and Jest-like logs can all capture secrets.

- Type secrets with `{ log: false }` or an overwritten `type` that masks the value.
- Never put production credentials or customer data in specs, fixtures or `cypress.env.json`.
- Set `video: false` for jobs handling sensitive data, and restrict artifact access.
- Scan artifacts and logs for tokens before sharing.

If a secret was already recorded: rotate it, delete the artifact, and fix the test. Deleting the file alone is not enough.

## Diagnosing from an artifact

1. Open the failing screenshot; check what the app actually showed at failure.
2. Watch the video around the failure for a race, a redirect or a missing request.
3. Compare the Command Log with the intercept aliases to see whether a request fired.
4. Check the retry count; a retried pass is a flake, not a success.

Artifacts are evidence, not a substitute for reproducing the failure.
