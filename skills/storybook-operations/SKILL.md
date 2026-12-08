---
name: storybook-operations
description: "Configure and operate a Storybook project: main and preview configuration, addons, Vite/Webpack builders, static build, interaction and visual testing in CI, accessibility addon, and publishing/deployment boundaries. Use when Storybook will not start or build, an addon is misconfigured, tests must run in CI, or a built Storybook must be published safely. Does not own story authoring or component design."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: storybook
  category: web-frontend
  kind: capability
---

# Storybook operations

The workshop is infrastructure: a framework package, a builder, a set of addons, a preview runtime and a static output. This capability owns that layer. Story content belongs to `storybook-stories`; the family model and version discovery belong to `storybook`.

## Purpose and activation

Activate when:

- `.storybook/main.*` or `.storybook/preview.*` must be created, read or changed;
- Storybook will not start, index stories or build;
- an addon is missing, duplicated, incompatible or ignored;
- the builder (Vite, Webpack 5, Rspack/Rsbuild) or framework package must be chosen or migrated;
- interaction, accessibility or visual tests must run locally and in CI;
- `storybook build` output must be served, published or embedded;
- a Storybook upgrade or framework migration changes configuration.

Outcome: a working configuration, a reproducible build, a test command with CI evidence, and a publishing decision with its security boundary stated.

## When not to use

- **Writing stories, args, decorators or play functions.** Use `storybook-stories`.
- **Establishing the installed version or choosing the family skill.** Use `storybook`.
- **Generic CI/CD, deployment or infrastructure design.** Use `devops-ci-cd` and `devops-deployment`; this skill covers only the Storybook artifact.
- **Visual-regression method, baseline review or accessibility evidence limits.** Use `testing-visual`.
- **Browser harness and Playwright projects.** Use the `playwright` family when the question is the browser runner rather than Storybook.
- **Component design or design-system decisions.** Use `frontend-components` and `ui-ux-design` (planned).
- **Vitest configuration unrelated to Storybook.** Use `vitest` and `vitest-setup`.

## Project discovery

| Area | What to find |
|---|---|
| Core version | `storybook` in the lockfile. Storybook 11 is current at the check date; 9 and 10 had different addon and testing models. |
| Framework package | `@storybook/<framework>` in the manifest. It bundles renderer and builder; read its exact name and version. |
| Builder | Vite, Webpack 5 or Rspack/Rsbuild from the framework package and `.storybook/main.*`. |
| Config files | `main.ts|js`, `preview.ts|js`, `manager.ts|js`, `vitest.config.*`, `chromatic.config.json` if present. |
| Addons | Installed addon packages and their versions, plus the `addons` array and preview parameters. |
| Test tooling | Vitest addon, `@storybook/addon-a11y`, Chromatic addon, Playwright browser install, CI image. |
| Stories | Globs, directory layout, MDX docs and static directories. |
| Output | Build directory (commonly `storybook-static`), hosting target, access control and indexability. |
| Node and package manager | Engine constraints, lockfile and workspace layout; read them, do not assume. |
| Acceptance | Starts, builds, tests pass, published URL works, or an upgrade completes without regression. |

## Workflow

1. **Read, then change.** Inspect `main.*` (framework, stories, addons, staticDirs, docs, features, refs), `preview.*` (decorators, parameters, globals, hooks) and the test config. Record the versions.
2. **Reproduce the failure.** Run the failing command with its real output: `storybook dev`, `storybook build`, or the test command. Do not change configuration before you have the error.
3. **Classify the layer.** Is it dependency resolution, config shape, addon compatibility, story indexing, builder transform, test runner, browser, or deployment?
4. **Apply the smallest compatible change.** Prefer the installed major's documented shape. Do not add an addon to fix a story bug, or upgrade the core to fix an addon mismatch without checking the whole set.
5. **Align versions.** Core, framework and addons should be from compatible majors. Mixed majors are a common cause of missing panels and build errors.
6. **Verify locally.** Start the dev server, open the affected story, run the focused test, and build the static output.
7. **Wire CI.** Run the test project in the pipeline with a browser-capable image, pinned Node and lockfile install. Publish the build if the workflow needs it.
8. **Decide publishing.** Distinguish a static artifact (any host) from a CPP-compatible service (versioned URLs, `index.json`, metadata) and state which features the host supports.
9. **Report.** Give the versions, changed files, commands, results, artifact URL or path, and anything unverified.

### Configuration map

| File | Owns |
|---|---|
| `.storybook/main.*` | Framework, story globs, addons, static dirs, docs, features, refs, builder overrides |
| `.storybook/preview.*` | Global decorators, parameters, globals, `beforeAll`/`beforeEach`, args, argTypes |
| `.storybook/manager.*` | Sidebar/UI theme and manager-side options |
| `vitest.config.*` | The Storybook Vitest project when the addon is installed |
| `chromatic.config.json` | Visual-test service options such as project id, build script and zip |
| `package.json` scripts | The commands CI and humans actually run |

### Builders

- The CLI detects the builder at init. If none is specified, Storybook falls back to the Webpack 5 builder.
- Vite is the common choice for React, Vue, Svelte and Web Components; Angular has Vite and Webpack variants; Next.js has its own framework package.
- The Vitest addon requires a Vite-based framework. A Webpack project must migrate before using it.
- Builder overrides (`viteFinal`, `webpackFinal`) are executable configuration. Keep them minimal and comment why they exist.

### Testing and CI

- Interaction and accessibility tests run through the Vitest addon (`vitest --project=storybook`) in Storybook 11.
- The default runner uses Playwright to render stories; a Playwright-equipped image avoids browser-install failures.
- Accessibility violations only fail CI when `parameters.a11y.test` is `error`; `todo` reports warnings and `off` disables the check.
- Visual testing via the Chromatic addon compares rendered pixels against baselines. Local baseline acceptance and CI must agree; never auto-accept in CI.
- Keep unit, story and E2E projects separate so a failure is attributable.

### Publishing boundaries

- `storybook build` produces a static site. Serving it is plain static hosting; no server is required.
- Composition, embedding, versioned URLs, history and asset APIs need a service implementing the Component Publishing Protocol. Chromatic is the first-party example; Netlify and S3 are level-0 static hosts.
- A published Storybook can expose internal component names, unreleased UI and fixture data. Review content, add `noindex` if appropriate, and place the artifact behind the organization's access control when it is not public.

## Correctness, security and operations

- **Correctness.** A build success is not a test success. Record separately whether the dev server rendered, the static build completed and the tests passed.
- **Security.** Treat the published build as public. Scrub story fixtures and decorators of secrets and customer data before publishing; rotate anything that was committed. Keep service tokens in CI secrets, never in `chromatic.config.json` committed with a real token.
- **Performance.** Large globs, heavy addons and full-page docs increase build and test time. Use the test-mode build option (`--test`) only when the reduced feature set is acceptable, and measure rather than assume.
- **Operations.** Pin Node, package manager and browser image. Keep the Storybook artifact reproducible and cache dependencies. Delete old published builds according to retention policy.
- **Rollback.** Publishing is reversible only if the previous artifact or service build is retained. Know how to restore it before deploying.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Addon/core major mismatch | Panels missing, unknown option errors | Align all Storybook packages to compatible majors; reinstall from the lockfile |
| Wrong framework package | Builder errors or unsupported renderer | Match the package to the project's framework and builder |
| Story glob misses files | Stories absent from the sidebar | Check the glob against the actual layout; use the CLI index output |
| Webpack project with Vitest addon | Addon says Vite is required | Migrate the builder or use the project's compatible test path |
| Missing browser in CI | Playwright launch failure | Use a browser-capable image or install the pinned browser |
| a11y test not failing | Green CI despite violations | Set `parameters.a11y.test: 'error'` for the intended scope |
| Visual baseline auto-accepted | Regression merged silently | Remove auto-accept; require reviewed diffs |
| Build path or base URL wrong | Published assets 404 | Set the host's base path and verify the served `index.html` |
| Published secrets or customer data | Leak in the static artifact | Unpublish, rotate, scrub, rebuild and review before republishing |
| Unpinned environment | Works locally, differs in CI | Pin Node, lockfile and browser image |

## Verification and completion criteria

- `storybook build` completes and the output can be served; record the output path.
- `storybook dev` renders the affected stories without console errors.
- The story test command passes locally and in CI when the addon exists; paste the command and result.
- Accessibility behavior matches the configured `test` level; the rule set is stated.
- Visual tests, if used, show a reviewed diff policy and no CI auto-accept.
- The published artifact was checked for secrets, customer data and indexability.
- Versions of core, framework and addons are recorded and compatible.

Complete when the configuration is reproducible from the lockfile, the build and tests have recorded outcomes, and the publishing boundary is explicit. If CI or a browser is unavailable, report the local result and the unverified part separately.

## Related first-party skills

- `storybook` for version discovery and family selection; `storybook-stories` for story content.
- `testing-visual` for visual-regression and accessibility evidence method.
- `vitest` and `vitest-setup` for the underlying runner; `playwright-operations` for browser CI when Storybook uses Playwright.
- `devops-ci-cd` and `devops-deployment` for pipeline and hosting beyond the Storybook artifact.
- `frontend-components`, `ui-ux-design` (planned) and `frontend-accessibility` for the UI being documented.
- `security-secrets` for artifact and token hygiene.

## External recommendations

None. No addon, hosted visual service or publishing platform is required or bundled. The workflow works with the official Storybook CLI and any static host. If the project already uses Chromatic or another CPP service, treat it as optional configuration; the build, test and security rules here remain the fallback.

## Sources

- Storybook, *Configure Storybook* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/configure
- Storybook, *Main configuration* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/api/main-config
- Storybook, *Builders* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/builders
- Storybook, *Introduction to addons* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/addons
- Storybook, *Publish Storybook* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/sharing/publish-storybook
- Storybook, *Testing in CI* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-tests/in-ci
- Storybook, *Accessibility tests* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-tests/accessibility-testing
- Storybook, *Visual tests* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-tests/visual-testing

Version-dependent note: Storybook 11.0.3 and `@storybook/addon-vitest` / `@storybook/addon-a11y` 11.0.3 were current at the check date; `@chromatic-com/storybook` was 5.6.1. Addon options, builder defaults and test-runner integration change between majors. Confirm installed versions first.

## Reference map

| File | Load when |
|---|---|
| [Config and addons](references/config-and-addons.md) | You are editing `main`/`preview`, choosing a builder, or resolving addon compatibility. |
| [Testing and visual](references/testing-and-visual.md) | You are wiring interaction, accessibility or visual tests locally or in CI. |
| [Build and publish](references/build-and-publish.md) | You are producing, serving, embedding or deploying the static artifact. |
| [Failure modes](references/failure-modes.md) | A start, build, test or publish step fails and you need a diagnostic path. |
| [Sources](references/sources.md) | You need verified versions, URLs or version caveats. |
