# Unit-testing sources and version gates

## When to load this reference

Load when a unit-testing claim depends on the runner version, when documenting evidence for a review, or when checking whether a mock, timer or module API exists in the installed stack. Read the lockfile first; documentation describes the upstream version, not the project's.

## 1. Primary sources

| Source | Supports | Date |
|---|---|---|
| [Vitest Mocks](https://vitest.dev/api/mock) | `vi.fn`, `vi.spyOn`, module mocks, hoisting | Accessed 2026-12-07; anchor 5.1.2 |
| [Vitest API](https://vitest.dev/api/) | Assertions, table tests, lifecycle | Accessed 2026-12-07 |
| [Vitest fake timers](https://vitest.dev/api/vi.html) | Timer installation, advancement and restore | Accessed 2026-12-07 |
| [Jest Mock Functions](https://jestjs.io/docs/mock-functions) | `jest.fn`, `jest.spyOn`, module factories | Accessed 2026-12-07; anchor 30.5.2 |
| [Jest Object](https://jestjs.io/docs/jest-object) | Lifecycle, reset and restore semantics | Accessed 2026-12-07 |
| [Jest Timer Mocks](https://jestjs.io/docs/timer-mocks) | Modern and legacy fake timers | Accessed 2026-12-07 |
| [TestDouble](https://martinfowler.com/bliki/TestDouble.html) | Double vocabulary | Accessed 2026-12-07 |
| [Mocks Aren't Stubs](https://martinfowler.com/articles/mocksArentStubs.html) | Interaction versus state verification | Accessed 2026-12-07 |
| [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) | Unit-level scope and confidence | Accessed 2026-12-07 |
| [Test Sizes](https://testing.googleblog.com/2010/12/test-sizes.html) | Small-test constraints | Accessed 2026-12-07 |
| [MSW](https://mswjs.io/docs/) | Network-boundary fakes instead of module mocks | Accessed 2026-12-07; anchor 3.0.9 |
| [fast-check](https://fast-check.dev/docs/introduction/) | Generated cases, seeds and shrinking | Accessed 2026-12-07 |

## 2. Version gates

| Claim | Gate | Fallback |
|---|---|---|
| `vi.fn` and `vi.spyOn` signatures | Installed Vitest major; changed across v3/v4/v5 | Read the installed API page; do not copy a newer example |
| `vi.mock` is hoisted and factory scope is restricted | Installed Vitest major | Use `vi.hoisted` only if supported; otherwise restructure the module |
| `jest.mock` factory and ESM behaviour | Installed Jest major and module mode | Read the project's Jest config and one existing test |
| Modern fake timers are the default | Jest 27+; older projects may use legacy timers | Read the config; use the timer API the project actually enables |
| `test.each` naming and interpolation | Installed runner major | Use explicit names in the table when interpolation differs |
| Network mocks at the boundary | Installed MSW major; v2 and v3 import paths differ | Use the project's existing handler style |
| Coverage providers and thresholds | Installed runner and provider | Report the provider and version with the number |

Verified anchors at authoring (2026-12-07): Vitest 5.1.2, Jest 30.5.2, MSW 3.0.9. These are reference points, not assumptions about the project.

## 3. Claim-to-source map

| Claim | Source | Guard |
|---|---|---|
| A double replaces a collaborator, not the subject | TestDouble and Mocks Aren't Stubs | Keep the behaviour under test real |
| Prefer state verification unless the interaction is the contract | Mocks Aren't Stubs | Justify interaction assertions |
| Unit tests should be fast and isolated | Test Sizes and Practical Test Pyramid | Fast does not excuse false coverage |
| Fake timers must be installed, advanced and restored | Runner timer docs | Restore even on failure |
| Module mocks are hoisted and can surprise | Runner mock docs | Prefer dependency injection where practical |
| Network-boundary fakes preserve HTTP semantics | MSW docs | Add a contract test for the real provider |
| Properties complement examples | fast-check docs | Keep boundary examples explicit |
| Coverage is not correctness | Practical Test Pyramid | Report uncovered risks |

## 4. How to use sources

1. Read the runner and assertion library versions from the manifest and lockfile.
2. Match the documentation major to the installed major before copying an API.
3. Record the version, source and access date when a test depends on a runner behaviour.
4. Prefer observed project behaviour when documentation and harness disagree; report both.
5. Do not cite a mutation score, coverage percentage or flake rate the project has not measured.
6. Re-check timer and module semantics after a runner upgrade.

## 5. What this skill does not source

- It does not claim a specific test suite was executed.
- It does not prescribe a language, runner or assertion library.
- It does not replace framework testing guides for React, Next.js, backend or NestJS harnesses.
- It does not cover database, container or browser mechanics.

## Sources

- Vitest, *Mocks* (accessed 2026-12-07): https://vitest.dev/api/mock
- Vitest, *API* (accessed 2026-12-07): https://vitest.dev/api/
- Vitest, *Vi* (accessed 2026-12-07): https://vitest.dev/api/vi.html
- Jest, *Mock Functions* (accessed 2026-12-07): https://jestjs.io/docs/mock-functions
- Jest, *Jest Object* (accessed 2026-12-07): https://jestjs.io/docs/jest-object
- Jest, *Timer Mocks* (accessed 2026-12-07): https://jestjs.io/docs/timer-mocks
- Martin Fowler, *TestDouble* (accessed 2026-12-07): https://martinfowler.com/bliki/TestDouble.html
- Martin Fowler, *Mocks Aren't Stubs* (accessed 2026-12-07): https://martinfowler.com/articles/mocksArentStubs.html
- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07): https://martinfowler.com/articles/practical-test-pyramid.html
- Google Testing Blog, *Test Sizes* (accessed 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- MSW, *Introduction* (accessed 2026-12-07): https://mswjs.io/docs/
- fast-check, *Introduction* (accessed 2026-12-07): https://fast-check.dev/docs/introduction/
