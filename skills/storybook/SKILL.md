---
name: storybook
description: "Discover, scope and plan work in a Storybook project. Use when a task involves the Storybook workshop itself: identifying the installed Storybook major, framework integration and builder, understanding the component-driven model, or choosing between the storybook-stories and storybook-operations capabilities. Covers version discovery, family selection and cross-domain routing, not story syntax or deployment detail."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: storybook
  category: web-frontend
  kind: framework
---

# Storybook

Storybook is a frontend workshop for building, documenting and testing UI components and pages in isolation. This family entry point establishes what the project actually runs, then routes the task to the smallest capable skill. It does not re-teach generic component design, framework testing or deployment.

## Purpose and activation

Activate when:

- a repository contains `.storybook/` configuration or a `storybook` dependency and the task concerns that workshop;
- someone asks "which Storybook skill do I need?", or a storybook task spans several concerns;
- you must establish the Storybook major, framework package, builder, renderer or addon set before advising;
- a component-driven development question needs the Storybook model: build states in isolation, document them, then test them;
- an existing Storybook needs a health check, an upgrade decision or a boundary decision.

Outcome: a stated Storybook version and integration, a classified task, the selected child or adjacent skill, and a concrete next step with verification evidence.

Do not activate merely because a project contains a component library. If the task is component API design, testing strategy or deployment with no Storybook angle, use the owning skill directly.

## When not to use

- **Story syntax, args, decorators, play functions.** Use `storybook-stories`.
- **Configuration, addons, static build, CI, visual or interaction test wiring, publishing.** Use `storybook-operations`.
- **Component structure, variants or prop design outside Storybook.** Use `frontend-components`.
- **Design system, visual language or UX decisions.** Use `ui-ux-design` (planned).
- **Choosing a visual-regression method or reviewing baselines.** Use `testing-visual`.
- **React, Vue or Svelte component behavior and their test runners.** Use `react`, `react-testing`, `vue`, `vue-testing`, `svelte` or `svelte-testing` as appropriate.
- **Accessibility implementation (semantics, keyboard, focus).** Use `frontend-accessibility`; Storybook only surfaces the check.
- **Test strategy or test pyramid decisions.** Use `testing`.
- **Deployment and infrastructure.** Use `devops-deployment`; Storybook publishes a static artifact.

## Project discovery

Establish before recommending anything. Read manifests and configuration; never assume from memory.

| Area | What to find |
|---|---|
| Version | `storybook` version in the manifest and lockfile. Major 11 is current at the check date; earlier majors have different CSF and addon APIs. |
| Framework package | `@storybook/react-vite`, `@storybook/vue3-vite`, `@storybook/svelte-vite`, `@storybook/angular`, `@storybook/web-components-vite`, `@storybook/nextjs*` or a community framework. The package name encodes renderer and builder. |
| Builder | Vite, Webpack 5, Rspack/Rsbuild. Read `framework` in `.storybook/main.*`; the CLI detects it at init, but an unset builder falls back to Webpack 5. |
| Story format | CSF 4 factories (`preview.meta` / `meta.story`) or CSF 3 default export plus named exports. Both are supported in Storybook 11; do not mix formats in one file. |
| Addons | `.storybook/main.*` addon list, `.storybook/preview.*` parameters, installed packages and versions. |
| Testing setup | Vitest addon, `@storybook/addon-a11y`, Chromatic or another visual service, Playwright availability. |
| Renderer versions | React, Vue, Svelte, Angular and Vite versions from the lockfile. Storybook support depends on them. |
| Scale and constraints | Monorepo layout, story globs, static directories, docs/MDX usage, supported browsers and CI image. |
| Acceptance | What "done" means: a rendering story, a passing interaction test, a reviewed visual diff, a published build or a documented component. |

If the version or framework cannot be established, say so and stop at a discovery step. Do not guess an API from the latest docs when the project may run an older major.

### Discovery record

Write a short record before acting so the next skill does not repeat the work:

```text
Storybook:        11.0.3 (storybook, lockfile)
Framework package: @storybook/react-vite 11.0.3
Renderer / builder: React 19.x / Vite 8.x
Story format:      CSF 4 factories
Addons:            docs, a11y, vitest
Test tooling:      vitest --project=storybook, Playwright chromium
Task artifact:     e.g. "add loading/empty/error stories"
Owner:             storybook-stories
Evidence needed:   stories render; interaction test passes
Unverified:        CI job not run in this session
```

The record is deliberately short. It is evidence of what you inspected, not a substitute for reading the configuration.

## Workflow

1. **Locate the workshop.** Find `.storybook/main.*`, `.storybook/preview.*`, story files and the `storybook` package. Record versions from the lockfile, not from a global install.
2. **Classify the task.** Ask what artifact the user wants: a story, a test, a configuration change, a build, a published site, a component decision or a migration.
3. **Bound the scope.** Use the selection table below. Name the owning skill for anything outside Storybook.
4. **Check compatibility.** Compare the installed major with the API the task needs. CSF 4 is Storybook 11+; `storybook/test` replaced the standalone `@storybook/test` package in newer majors; addon configuration differs by major.
5. **Choose the smallest capability.** A single story-authoring question does not need the operations skill; a CI failure does not need the stories skill.
6. **Plan the evidence.** Decide what proves success: `storybook dev` renders, `storybook build` succeeds, `vitest --project=storybook` passes, an accessibility scan is clean for its rules, or a visual diff is reviewed.
7. **Hand off or proceed.** If a child is selected, load it and follow its workflow. If the task is purely the family model, produce the discovery record and the recommendation.
8. **Report.** State the version, framework, builder, selected skill, evidence and remaining risk. Mark unverified items explicitly.

### Selection

| The task is about | Load |
|---|---|
| Writing or refactoring stories, args, argTypes, decorators, play functions, portable stories | `storybook-stories` |
| `main.ts` / `preview.ts`, addons, builders, static build, CI, visual or interaction test setup, publishing | `storybook-operations` |
| Component API, variants, state or composition outside Storybook | `frontend-components` |
| Visual baseline strategy, diff thresholds, accessibility evidence limits | `testing-visual` |
| React/Vue/Svelte component behavior or their unit/component runners | matching framework or testing skill |
| Test portfolio, coverage or regression strategy | `testing` |
| Accessibility remediation | `frontend-accessibility` |
| Deployment of the static output | `devops-deployment` |

Load one child when the task is narrow and two only when the work genuinely spans authoring and operations (for example, adding a new addon and then writing stories that use it).

### Decision points

- **Family or child?** If you already know the artifact is a story file, skip the family and load `storybook-stories`. If you know it is configuration or CI, load `storybook-operations`. Use this skill when the artifact is unclear or the question is about the workshop as a whole.
- **One child or two?** Two only when both artifacts are real and ordered. "Install the a11y addon and write stories that fail on violations" is two; "write an accessible story" is one.
- **Storybook or framework testing?** A story tests a component state in a browser-like renderer. A framework unit test tests logic. An E2E test tests a journey. If the user wants a journey, route to `testing-end-to-end`.
- **Visual service or built-in?** The first-party visual path is a hosted service; a static build alone does not compare pixels. If the user only wants a published catalog, that is `storybook-operations`; if they want regression evidence, add `testing-visual`.
- **Upgrade or adapt?** Prefer adapting the advice to the installed major unless the user asked for an upgrade. An upgrade is its own operations task.

## Correctness, security and operations

- **Version correctness.** Storybook majors change CSF, addon APIs, test-runner integration and build output. State the major you verified and mark advice that depends on it.
- **Configuration is executable.** `.storybook/main.*` and `preview.*` run with your build; review changes as code.
- **Secrets.** Stories and published builds are static and public by default. Never put tokens, customer data or private URLs in stories, args, fixtures or screenshots. Use synthetic data and environment variables outside the bundle.
- **Isolation.** Stories must not depend on execution order or shared mutable state. Reset mocks and modules in `beforeEach`.
- **Build reproducibility.** Pin the package manager lockfile, Node version and CI image; a Storybook build that differs by environment undermines visual comparisons.
- **Operational cost.** Large story globs and heavy decorators slow every test. Keep the matrix bounded.
- **Publishing is deployment.** A published Storybook is a public web artifact; treat access control, `noindex` and content review as deployment concerns.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong major assumed | A documented API does not exist in the project | Read the installed version from the lockfile; switch to that major's docs |
| Framework package misread | Builder or renderer advice is wrong | Parse the package name and `.storybook/main.*`; confirm with the dev server |
| Mixed CSF formats | Stories fail to index or render inconsistently | Keep one format per file; migrate with the official codemod rather than hand-editing blindly |
| Addon version mismatch | Panels missing or config ignored | Compare addon and core versions; align them to the same major |
| Task routed to the wrong skill | Long answer that misses the artifact | Re-classify with the selection table and hand off |
| Story depends on app shell | Story fails in isolation | Add the required decorator or provider in `storybook-stories` |
| Build passes, tests fail | Rendering is fine but interaction or a11y fails | Treat as a story/test defect, not a build defect |
| Unknown version or framework | Cannot verify any API | Report blocked with the missing fact; do not invent |

## Verification and completion criteria

Use project-native commands and record their output:

- `storybook --version` or the manifest version, plus the framework package and builder.
- `storybook dev` renders the selected story without console errors.
- `storybook build` completes when the task touches configuration or publishing.
- The relevant test command passes: `vitest --project=storybook`, a visual service run, or the accessibility panel with a stated rule set.
- Changed files are limited to the task's scope; no generated artifact or unrelated story was rewritten.

Complete when the version and integration are stated, the task is classified, the owning skill is named, and the next verification step is concrete. If the environment cannot run the check, report what is unverified rather than claiming success.

## Related first-party skills

- `storybook-stories` and `storybook-operations` are this family's capabilities; select them with the table above.
- `frontend` and `frontend-components` own component structure and browser-facing implementation.
- `react`, `vue`, `svelte` own framework component patterns; `react-testing`, `vue-testing`, `svelte-testing` own their test runners.
- `testing` owns test strategy; `testing-visual` owns visual and accessibility evidence.
- `ui-ux-design` (planned) owns design intent; `frontend-accessibility` owns accessibility implementation.
- `devops-deployment` owns deploying the static build.

## External recommendations

None. No Storybook addon, hosted visual service or design-system package is required or bundled. Use the official Storybook documentation for the installed version and first-party guidance for framework and testing decisions. If a project already uses a hosted service, treat it as optional configuration covered by `storybook-operations`.

## Sources

- Storybook, *Get started with Storybook* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs
- Storybook, *Configure Storybook* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/configure
- Storybook, *Builders* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/builders
- Storybook, *How to write stories* (Storybook 11; checked 2026-12-08): https://storybook.js.org/docs/writing-stories
- npm registry, `storybook` latest 11.0.3 (checked 2026-12-08): https://registry.npmjs.org/storybook/latest

Version-dependent note: Storybook 11.0.3 was the latest stable release at the check date. Framework and addon packages in a project may be older; discover them from the lockfile before applying any API from current docs.

## Reference map

| File | Load when |
|---|---|
| [Component-driven model](references/component-driven.md) | You need the Storybook development loop, story-to-test progression or isolation model. |
| [Selection](references/selection.md) | You are classifying a task and choosing between the family's children and cross-domain skills. |
| [Failure modes](references/failure-modes.md) | Something renders wrongly, the version is unclear or a task seems to span skills. |
| [Sources](references/sources.md) | You need the verified version table, URLs or date caveats. |
