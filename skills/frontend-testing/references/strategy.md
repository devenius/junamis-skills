# Frontend test strategy

## When to load this reference

Load when choosing test levels, mapping product risk to checks, pruning an expensive suite, or deciding which risks can be accepted without automation.

## Risk map

Score each surface before choosing a test.

| Factor | High | Low |
|---|---|---|
| Money | Checkout, refund, payout, pricing | Cosmetic copy |
| Access | Sign-in, role change, tenant switch, denial | Public read-only page |
| Data integrity | Delete, import, migration, irreversible action | Reversible preference |
| Safety or regulated data | Health, financial, child-facing | Internal dashboard |
| Blast radius | All users or tenants | One optional integration |
| Change frequency | Active feature area | Stable for quarters |
| Failure detectability | Silent wrong data | Visible crash |

A surface earns browser coverage only when the risk is high and the failure cannot be caught more cheaply.

## Level selection

| Behavior | Cheapest level | Why |
|---|---|---|
| Price calculation, date formatting, validation schema | Unit | Pure input and output |
| Component variants, loading and error states | Component | Rendering and events in isolation |
| Form validation and submission states | Component plus integration | Needs real form and data client |
| Route params, loaders, cache invalidation | Integration | Router and data boundary |
| Auth handshake, redirect, session persistence | End-to-end | Crosses server and browser |
| Payment or third-party redirect | End-to-end, sandboxed | Real integration behavior |
| Design-system drift, responsive layout | Visual | Pixel and layout comparison |
| Landmark, name, focus order | Accessibility checks plus manual | Rules plus human judgment |
| SEO tags for crawlers | Server response assertion | Raw HTML, not hydrated DOM |
| Performance budget | Measurement tool | Not a functional test |

Use the lowest level that can fail for the same reason. Duplicating a behavior at three levels increases maintenance and slows feedback without adding a distinct signal.

## Component test boundaries

- Render the component with the providers it needs, not the whole application.
- Prefer the real router and form library when their behavior is part of the contract.
- Mock the network at the request boundary, not the data client, so cache and error handling are exercised.
- Assert what the user sees and what was called, not internal hooks or state variable names.
- Cover loading, empty, partial, error, success and disabled where the component supports them.
- Test keyboard interaction for controls that are not native buttons or links.
- Avoid asserting exact class names or DOM structure.

## Integration boundaries

- Use the real router to prove URL and history behavior.
- Use a request-level mock or a test server; fail on unhandled requests.
- Exercise error boundaries and retry paths, not only the happy path.
- Cover role or tenant scoping at the data boundary.
- Keep each test independent; reset caches and stores between tests.

## Browser suite scope

Keep the browser suite small and release-focused.

| Include | Exclude |
|---|---|
| Sign-in and session restore | Every validation branch |
| One critical purchase or submission | Pure formatting |
| Route guard and denial path | Component styling |
| Deployment configuration and redirects | Internal state transitions |
| Third-party redirect in a sandbox | Third-party visual appearance |

If a browser test duplicates a component test, delete one. If it asserts "the page loaded", replace it with the business outcome.

## Suite budgets

| Lever | Use | Limit |
|---|---|---|
| Smoke subset | Every pull request | Must stay small and stable |
| Full suite | Schedule or release gate | Needs an owner and triage process |
| Sharding | Large suite across CI jobs | Each shard needs the same environment |
| Workers | Raise until contention appears | Shared data causes flake |
| Retries | Capture first failure for triage | Never the default path to green |
| Quarantine | Isolate a known flake | Owner, reason and expiry required |

Measure wall-clock runtime and flake rate rather than guessing. A suite that is green only with retries is not reliable.

## What not to automate

- Exploratory usability judgment.
- Visual taste and brand quality.
- Full WCAG conformance without human review.
- Third-party sites you do not control.
- Production-only data or live payment flows.
- One-off migrations where a manual check plus a script is cheaper.
- Behavior already proven by a cheaper test.

Record accepted risks explicitly. "Not automated" is a decision, not an oversight.

## Coverage signals

| Signal | Good use | Misuse |
|---|---|---|
| Line or branch coverage | Find untested logic | Treat 100% as quality |
| Changed-file coverage | Focus review on a pull request | Ignore integration gaps |
| Mutation testing | Check assertion strength in critical logic | Run on the whole repo by default |
| Flake rate | Reliability of the suite | Hide with retries |
| Runtime | Feedback speed | Optimize by deleting valuable tests |
| Escaped defects | Portfolio quality | Blame individuals |

Coverage is a map, not a target. A high-coverage suite can still assert nothing meaningful.

## Strategy review checklist

- Which risks are release-blocking, and which level proves each?
- Is any behavior tested at more than one level without a reason?
- Does the smoke suite fit the pull-request budget?
- Are data, auth and network state deterministic?
- Is the flake policy explicit, with owners and expiry?
- Are visual and accessibility checks scoped to real risk?
- Are skipped or unrun checks visible to reviewers?
- Is the local command the same one CI uses?

## Sources

- Martin Fowler, *The Practical Test Pyramid* (checked 2026-12-08): https://martinfowler.com/articles/practical-test-pyramid.html
- Playwright, *Best practices* (checked 2026-12-08): https://playwright.dev/docs/best-practices
- Google Testing Blog, *Test Sizes* (checked 2026-12-08): https://testing.googleblog.com/2010/12/test-sizes.html
- Vitest, *Features* (living document, checked 2026-12-08): https://vitest.dev/guide/features
