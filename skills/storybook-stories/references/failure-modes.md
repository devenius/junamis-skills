# Failure modes and recovery

## Story does not render

| Cause | Check | Fix |
|---|---|---|
| Missing provider/router/store | Error stack names the context | Add the narrowest decorator |
| Wrong framework package | `.storybook/main.*` framework | Align the package with the project framework |
| Import path wrong | Module not found in console | Fix the import; check aliases |
| CSS or font missing | Unstyled or fallback render | Import globally in `preview.*` or configure `staticDirs` |
| Async data never resolves | Loading state forever | Mock the data deterministically in the story |
| Component bug | Same failure outside Storybook | Fix the component, not the story |

## args and controls

| Symptom | Cause | Fix |
|---|---|---|
| Control shows impossible value | argType inferred wrongly or meta arg stale | Correct argTypes and args from the component type |
| Changing a control does nothing | Story ignores the arg | Pass the arg to the component or render function |
| Complex value disappears from URL | Non-serializable arg | Use `mapping` or accept that it is not URL-addressable |
| Two stories disagree | Duplicated args | Compose from a single source |

## Play function failures

| Symptom | Likely cause | Recovery |
|---|---|---|
| Passes locally, fails in CI | Timing, browser, viewport or shared state | Pin environment, await state, reset mocks |
| Element not found | Query too specific or wrong scope | Use role/label; use `screen` for portals |
| Assertion runs before update | Missing await | Await the interaction and the assertion |
| Flaky after animation | Transition still running | Disable animation or wait for the settled state |
| Passes with no assertion value | Test asserts nothing meaningful | Add an outcome assertion; verify it fails when broken |
| Leaks into next story | Module state or timer | Reset in `beforeEach`, return cleanup |

## Accessibility findings

- **Violation is real:** fix the component (`frontend-accessibility`), not the rule.
- **Rule not applicable:** disable narrowly with a comment and an owner.
- **Incomplete:** check manually; record the result.
- **Different results in UI and CLI:** browser, rule set or result-type limits differ. Record the environment and configure `resultTypes` if full output is needed.
- **Async component reports false negatives:** the check ran before the final render; use the documented development-mode feature flag for built Storybooks and re-check.

## Unsafe data

If a story contains a token, real customer record, internal URL or secret:

1. Stop and remove it.
2. If it was committed or published, rotate the secret and treat the artifact as leaked.
3. Replace it with synthetic data.
4. Check docs, snapshots and screenshots, not only the story file.

## Wrong-version API

If a documented API is missing, read the installed version from the lockfile and consult that major's docs. Do not mix CSF 4 examples into a CSF 3 file or addon parameters from another major.

## Reporting

Give the story path, the command, the error, the change made and the re-run result. Mark anything not run as unverified.
