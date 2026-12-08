# Failure modes and recovery

Diagnose by layer. Capture the exact command and full error before changing anything.

## Start-up

| Symptom | Likely cause | Recovery |
|---|---|---|
| `Cannot find module` for a framework or addon | Dependency not installed or wrong package | Install from the lockfile; match the package to the project framework |
| Unknown option / parameter warnings | Addon and core majors differ | Align all Storybook packages to compatible versions |
| Port already in use | Another dev server | Use the configured or a free port; do not kill an unknown process |
| Blank page, console error | Bad preview config, missing provider, CSS/JS error | Read the browser console; bisect `preview.*` decorators |
| Config parse error | `main`/`preview` is not valid ESM or has a syntax error | Fix the module syntax; remove `require`/`__dirname` |

## Story indexing

- No stories found: glob does not match the extension or directory.
- Story missing: export excluded, lowercase export treated as non-story, or file outside the glob.
- Duplicate id: two files share a title/name combination.
- MDX failure: doc page references a missing story or bad import.

Use the dev server's index or `index.json` in the build to confirm what was indexed.

## Build

| Symptom | Cause | Recovery |
|---|---|---|
| Builder transform error | Framework/builder mismatch or a dependency that only works in dev | Align the framework package; read the full stack |
| Out of memory | Large story set or heavy addons | Increase the CI memory limit deliberately; reduce scope; measure |
| Asset 404 after deploy | Wrong base path | Configure the host base path and rebuild |
| Non-deterministic output | Environment or generated data | Pin Node, lockfile and env; remove time/random from build-time code |
| Build passes, site blank | Runtime error in preview | Serve the build and read the console |

## Tests

| Symptom | Cause | Recovery |
|---|---|---|
| Vitest addon says Vite required | Webpack builder | Migrate to Vite or use the project's compatible test path |
| Browser launch failure | Playwright browser not installed | Use a browser-capable image or install the pinned browser |
| Test passes locally, fails in CI | Environment, timing or shared state | Pin image/viewport; await state; reset mocks |
| a11y violations do not fail CI | `test` is not `error` | Set the level for the intended scope |
| Visual diffs auto-accepted | Auto-accept configured | Remove it; require reviewed baselines |
| Coverage slow or missing | Coverage off by default | Enable deliberately and budget for it |

## Publishing

| Symptom | Cause | Recovery |
|---|---|---|
| Published site 404s | Missing base path or wrong artifact directory | Check the deploy path and `index.html` |
| Composition features absent | Static host without CPP support | Use a CPP-compatible service or accept the limitation |
| Token rejected | Expired/wrong secret or missing CI variable | Rotate and set the CI secret; never commit it |
| Internal content public | No access control | Unpublish, restrict the host, review content, republish |
| Secret in the artifact | Fixture or env leaked into the bundle | Rotate, scrub, rebuild, re-review |

## Upgrade failures

1. Read the migration guide for the installed target major.
2. Run the official upgrade/automigrate command.
3. Fix peer dependency conflicts deliberately; do not `--force` blindly.
4. Run dev, build and tests.
5. Review generated config and remove stale addons.

## Blocked work

Report blocked when the version cannot be determined, a browser or build environment is unavailable, or a publishing credential is missing. State the exact missing dependency and what was verified locally. Do not claim a CI or published result that did not occur.
