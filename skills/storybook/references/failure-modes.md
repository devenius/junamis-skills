# Failure modes and recovery

Diagnose from evidence: the installed version, the configuration, the command output and the browser console. Do not change three things at once.

## Version and compatibility

| Signal | Likely cause | Check | Recovery |
|---|---|---|---|
| `preview.meta is not a function` | CSF 4 syntax in a pre-11 project | `storybook` version in lockfile | Use CSF 3 for that major, or upgrade deliberately |
| `Cannot find module 'storybook/test'` | Older core with a newer import | Package versions | Import from the package the project has, or upgrade the set |
| Addon panel missing | Addon/core major mismatch | Addon and core versions | Align majors and reinstall |
| Vitest addon demands Vite | Webpack project | Framework package | Migrate builder first, or use a compatible path |
| Unknown parameter warnings | Addon API changed | Installed addon docs | Move or rename the parameter per that major |

Never infer the API from the latest website when the lockfile says otherwise. Storybook 11 is the current major at the 2026-12-08 check, but any given project may be on 8, 9 or 10.

## Rendering

| Symptom | Likely cause | Recovery |
|---|---|---|
| Story error: no router/context | Component expects app shell | Add the narrowest decorator or provider in `storybook-stories` |
| CSS missing | Global stylesheet not imported | Import it in `preview.*`, not in each story |
| Fonts or icons wrong | Static asset not served | Add `staticDirs` or import the asset correctly |
| Story renders twice | Uncontrolled re-mount or decorator wrapping | Check decorators and `beforeEach`; avoid changing args during render |
| Works in dev, fails in build | Environment-only dependency | Reproduce with `storybook build` and serve the output |

## Indexing

- Story absent: check the glob, file extension, export name and `excludeStories` / `includeStories`.
- Duplicate titles: two files share a meta `title`.
- Mixed exports: non-story exports are treated as stories unless excluded.
- MDX errors: a docs page references a missing story id.

## Test flake

Common causes, in order of likelihood:

1. Unawaited `userEvent` or `expect`.
2. Animation, transition or lazy content not settled.
3. Real time, random values or locale differences.
4. Network or module mock not reset between stories.
5. Shared module state or a leaked timer.
6. Test ordering dependencies.

Fix the cause. A longer sleep hides the problem and slows the suite.

## Unsafe or blocked work

- **Secrets or real customer data in stories.** Stop, remove, rotate if committed, replace with synthetic fixtures.
- **Publishing an internal Storybook publicly.** Confirm the audience and access control before building; add `noindex` where appropriate.
- **Unknown version or framework.** Report blocked with the exact missing fact; do not improvise an API.
- **Environment cannot run the browser or build.** Report the local partial evidence and mark CI unverified.

## Reporting

State: what was run, the exact command, the observed result, what was changed, what remains unverified and why. Distinguish "the story renders" from "the test passes" and "the build succeeds". Never describe an unrun check as passing.
