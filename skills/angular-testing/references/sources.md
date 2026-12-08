# Testing sources

## When to load this reference

Load when you need the exact page, version or date behind a testing claim, when recording evidence, or when separating documented fact from assumption. The project's installed runner and setup outrank every entry.

## Source register

| Source | Supports | Version/date | Checked |
|---|---|---|---|
| [Angular testing overview](https://angular.dev/guide/testing) | TestBed defaults, current runner setup | Living, per release | 2026-12-08 |
| [Testing components](https://angular.dev/guide/testing/components-basics) | `createComponent`, fixtures, change detection | Living | 2026-12-08 |
| [Testing services](https://angular.dev/guide/testing/services) | Service specs, `TestBed.inject` | Living | 2026-12-08 |
| [HTTP testing](https://angular.dev/guide/testing/http) | `provideHttpClientTesting`, `HttpTestingController` | Living | 2026-12-08 |
| [Router testing](https://angular.dev/guide/testing/routing) | `RouterTestingHarness`, navigation assertions | Living | 2026-12-08 |
| [Karma and Jasmine](https://angular.dev/guide/testing/karma) | Legacy runner setup, still supported | Living | 2026-12-08 |
| [Migrating to Vitest](https://angular.dev/guide/testing/migrating-to-vitest) | Existing-project migration, experimental status | Living | 2026-12-08 |
| [Component harnesses](https://angular.dev/guide/testing/component-harnesses) | CDK harness model and loaders | Living | 2026-12-08 |
| [CDK testing overview](https://material.angular.dev/cdk/testing/overview) | Harness environment APIs | Living | 2026-12-08 |
| [Angular releases](https://github.com/angular/angular/releases) | Current version line | 22.3.2 (2026-12-01) | 2026-12-08 |
| [Vitest on npm](https://www.npmjs.com/package/vitest) | Runner version | 5.1.2 (2026-11-25) | 2026-12-08 |
| [Jest on npm](https://www.npmjs.com/package/jest) | Runner version | 30.5.2 (2026-09-18) | 2026-12-08 |
| [Karma on npm](https://www.npmjs.com/package/karma) | Deprecated runner | 6.4.4 | 2026-12-08 |
| [jasmine-core on npm](https://www.npmjs.com/package/jasmine-core) | Assertion/spy framework | 7.0.2 | 2026-12-08 |

## Version statements used in this skill

- **Angular 22.3.2 is the current stable line (2026-12-01).** Angular 21.x is LTS; Angular 20 reached end of life on 2026-11-28. TestBed APIs differ across majors.
- **Vitest is the default CLI unit-test runner for new Angular projects in the current major.** Karma/Jasmine is still supported and deprecated; Jest is community tooling (`jest-preset-angular`, Nx) rather than a CLI builder. Web Test Runner is not part of the current story.
- **`TestBed.inject` replaced `TestBed.get`.** Older code uses `get`; confirm the version.
- **`provideHttpClientTesting` replaces `HttpClientTestingModule` in modern code.** Both are correct for their versions.
- **`RouterTestingHarness` and `fixture.componentRef.setInput` are version-gated.** Older code uses `RouterTestingModule`, `activatedRoute` stubs and `@Input` assignment through `componentInstance`.
- **Effect flushing is version-dependent.** Do not assume effects run synchronously.
- **Vitest 5.1.2, Jest 30.5.2, Karma 6.4.4 and jasmine-core 7.0.2 are the versions observed on npm on 2026-12-08.** Projects pin their own versions, so an Angular workspace may use an older jasmine-core.

## How to use sources

1. Prefer the project: `angular.json`, lockfile, test setup file and CI command.
2. Cite the page and version/date.
3. Separate documented fact, observation and assumption.
4. Do not cite an unopened page.
5. Record the access date (2026-12-08).

## What this skill does not source

- Test strategy, coverage policy and CI topology: `testing`, `devops-*`.
- E2E tooling: `testing-end-to-end`.
- Accessibility standard: `frontend-accessibility`.
- Reactivity design: `angular-reactivity`.
- HTTP/router/service architecture: `angular-services`, `angular-routing`.

## Maintenance note

Re-check when an Angular major ships, the default runner changes, or the project migrates runners. Do not update from memory or a search snippet.
