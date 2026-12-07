# Testing sources and version gates

## When to load this reference

Load when a testing claim depends on a version, when recording the evidence behind a review, or when deciding whether an API or default applies to the installed stack. Read the project's lockfile first; a source proves what the upstream project documents, not what the local harness supports.

## 1. Primary sources

| Source | Supports | Date |
|---|---|---|
| [The Practical Test Pyramid](https://martinfowler.com/articles/practical-test-pyramid.html) | Level tradeoffs, portfolio critique, test doubles | Accessed 2026-12-07 |
| [TestDouble](https://martinfowler.com/bliki/TestDouble.html) | Dummy, stub, spy, mock and fake vocabulary | Accessed 2026-12-07 |
| [Mocks Aren't Stubs](https://martinfowler.com/articles/mocksArentStubs.html) | Interaction versus state verification | Accessed 2026-12-07 |
| [Test Sizes](https://testing.googleblog.com/2010/12/test-sizes.html) | Small, medium and large test constraints | Accessed 2026-12-07 |
| [Vitest guide](https://vitest.dev/guide/) and [Mocks](https://vitest.dev/api/mock) | Runner capabilities, doubles and timers | Accessed 2026-12-07; anchor 5.1.2 |
| [Jest configuration](https://jestjs.io/docs/configuration) and [Mock Functions](https://jestjs.io/docs/mock-functions) | Runner configuration, doubles and lifecycle | Accessed 2026-12-07; anchor 30.5.2 |
| [MSW introduction](https://mswjs.io/docs/) | Network-boundary mocking | Accessed 2026-12-07; anchor 3.0.9 |
| [Playwright best practices](https://playwright.dev/docs/best-practices) | User-facing locators, isolation, no arbitrary waits | Accessed 2026-12-07 |
| [Pact introduction](https://docs.pact.io/) | Consumer-driven contract concepts | Accessed 2026-12-07 |
| [Grafana k6 documentation](https://grafana.com/docs/k6/latest/) | Load-test method, thresholds and result limits | Accessed 2026-12-07 |
| [fast-check introduction](https://fast-check.dev/docs/introduction/) | Properties, generators and shrinking | Accessed 2026-12-07 |
| [WCAG 2.2 Quick Reference](https://www.w3.org/WAI/WCAG22/quickref/) | Accessibility evidence scope | Accessed 2026-12-07 |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) | Security verification categories | Accessed 2026-12-07 |
| [ISO/IEC/IEEE 29119-1:2022](https://www.iso.org/standard/81291.html) | Testing vocabulary only | Published 2022; accessed 2026-12-07 |

## 2. Version gates

| Claim | Gate | Fallback |
|---|---|---|
| `vi.fn`, `vi.spyOn`, `vi.useFakeTimers` behave as described | Installed Vitest major; APIs changed across v3/v4/v5 | Read the installed API page; do not copy a v5 example into a v3 project |
| `jest.fn`, modern fake timers and config defaults | Installed Jest major; ESM and timer defaults differ | Read the installed configuration page; legacy timers may still be enabled |
| `msw/http` and handler signatures | Installed MSW major; v2 and v3 differ | Read the installed migration guide; do not mix import paths |
| Locators, tracing and retries | Installed Playwright version | Use documented APIs for that version; fall back to role/text assertions |
| Fake timers interact with promises | Runner and framework version | Prefer a controlled clock injected into the unit |
| Coverage semantics | Installed runner and coverage provider | Report the provider and version with the number |
| Contract publication and verification | Installed Pact or schema tooling version | Use the project's existing contract tool; do not assume a broker |

Verified anchors at authoring (2026-12-07): Vitest 5.1.2, Jest 30.5.2, MSW 3.0.9. They are reference points, not assumptions about any project.

## 3. Claim-to-source map

| Claim in this skill | Source | Guard |
|---|---|---|
| Choose the lowest level that can fail for the right reason | Practical Test Pyramid | The cheapest level must actually observe the risk |
| Pyramid, trophy and honeycomb are context-dependent | Practical Test Pyramid and Test Sizes | Never prescribe a percentage split |
| A double is not a universal replacement for a real dependency | TestDouble and Mocks Aren't Stubs | Mock at a boundary, not the subject |
| Coverage is a diagnostic, not a target | Test Sizes and runner coverage docs | Report uncovered risks alongside the number |
| Retries do not make a test deterministic | Playwright retries documentation | Capture the first failure before retrying |
| Contract testing proves compatibility, not end-to-end behaviour | Pact introduction | Pair with integration or E2E where the journey matters |
| Load testing is capacity evidence, not correctness evidence | k6 documentation | Keep functional oracles separate |
| Property tests need an invariant and a retained seed | fast-check introduction | Replay the seed on failure |
| Accessibility evidence is broader than automated rules | WCAG 2.2 Quick Reference | Pair automation with keyboard and manual review |

## 4. How to use sources

1. Read versions from the manifest and lockfile.
2. Match the documentation major to the installed major before copying an API.
3. Record the source, access date and the version gate in the review.
4. Prefer observed project behaviour when docs and harness disagree; report both.
5. Do not cite a flake rate, coverage number or runtime improvement the project has not measured.
6. Date every check; runner defaults and browser APIs change between releases.

## 5. What this skill does not source

- It does not claim a specific suite was run or a coverage percentage was achieved.
- It does not assert production performance, capacity or reliability from test results.
- It does not prescribe a language, cloud, database or vendor.
- It does not replace the installed framework's own testing guide, which owns harness-specific mechanics.

## Sources

- Martin Fowler, *The Practical Test Pyramid* (accessed 2026-12-07): https://martinfowler.com/articles/practical-test-pyramid.html
- Martin Fowler, *TestDouble* (accessed 2026-12-07): https://martinfowler.com/bliki/TestDouble.html
- Martin Fowler, *Mocks Aren't Stubs* (accessed 2026-12-07): https://martinfowler.com/articles/mocksArentStubs.html
- Google Testing Blog, *Test Sizes* (accessed 2026-12-07): https://testing.googleblog.com/2010/12/test-sizes.html
- Vitest, *Guide* and *Mocks* (accessed 2026-12-07): https://vitest.dev/guide/ and https://vitest.dev/api/mock
- Jest, *Configuration* and *Mock Functions* (accessed 2026-12-07): https://jestjs.io/docs/configuration and https://jestjs.io/docs/mock-functions
- MSW, *Introduction* (accessed 2026-12-07): https://mswjs.io/docs/
- Playwright, *Best Practices* (accessed 2026-12-07): https://playwright.dev/docs/best-practices
- Pact, *Introduction* (accessed 2026-12-07): https://docs.pact.io/
- Grafana k6, *Documentation* (accessed 2026-12-07): https://grafana.com/docs/k6/latest/
- fast-check, *Introduction* (accessed 2026-12-07): https://fast-check.dev/docs/introduction/
- W3C, *How to Meet WCAG 2.2* (accessed 2026-12-07): https://www.w3.org/WAI/WCAG22/quickref/
- OWASP, *Application Security Verification Standard* (accessed 2026-12-07): https://owasp.org/www-project-application-security-verification-standard/
