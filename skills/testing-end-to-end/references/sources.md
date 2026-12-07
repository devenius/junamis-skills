# E2E sources

## When to load this reference

Load when an E2E recommendation depends on a runner version, when verifying a claim before citing it, or when recording the environment and dates behind a journey decision.

## Review register

| Source | Version / date | Used for | Status |
|---|---|---|---|
| Playwright, *Best Practices* | Site checked 2026-12-07; installed version unknown | Isolation, selectors, assertions | Opened 2026-12-07 |
| Playwright, *Locators* | Site checked 2026-12-07 | Role, label and text locators | Opened 2026-12-07 |
| Playwright, *Authentication* | Site checked 2026-12-07 | Storage state and setup projects | Referenced |
| Playwright, *Test configuration* | Site checked 2026-12-07 | Workers, sharding and retries | Referenced |
| Playwright, *Parallelism and sharding* | Site checked 2026-12-07 | Isolation model | Referenced |
| Playwright, *Trace viewer* | Site checked 2026-12-07 | Artifact interpretation | Referenced |
| W3C, *WAI-ARIA Authoring Practices* | Site checked 2026-12-07 | Roles, names and keyboard behavior | Opened 2026-12-07 |
| W3C, *Accessible Name and Description Computation 1.2* | Recommendation checked 2026-12-07 | Name precedence | Referenced |
| Martin Fowler, *The Practical Test Pyramid* | Article checked 2026-12-07 | Coverage placement | Opened 2026-12-07 |
| Cypress, *Best Practices* | Site checked 2026-12-07 | Tool-neutral isolation and selector advice | Referenced |
| OWASP, *Web Security Testing Guide* | Site checked 2026-12-07 | Test data and environment safety | Referenced |
| NIST, *SP 800-188* | Final publication checked 2026-12-07 | Synthetic and de-identified data concepts | Referenced |

## Version-dependent advice

- **Runner APIs.** Playwright 1.65.2 is a batch anchor, not an installed-version claim. Locator names, config keys, trace format and retry behavior change across majors.
- **Browsers.** Browser binaries, default viewports and rendering behavior change with the bundled version. Pin the browser and record it with the run.
- **Cypress, Selenium and WebdriverIO.** Each has a different locator, waiting and parallel model. Do not present Playwright APIs as universal.
- **Accessible-name computation.** The W3C algorithm defines precedence; framework components may still produce a different effective name. Inspect the accessibility tree rather than guessing.
- **CI images.** Fonts, time zones, locales and preinstalled browsers change results. Record the image digest.
- **Third-party sandboxes.** Quotas, redirect URLs and test cards change without notice. Pin what can be pinned and date the check.

## Claim-to-source map

| Claim | Source |
|---|---|
| Role and accessible-name locators are preferred over CSS | Playwright, *Locators* and *Best Practices* |
| Web-first assertions retry until a condition or timeout | Playwright, *Best Practices* |
| Storage state can authenticate a context without repeating UI login | Playwright, *Authentication* |
| Workers and shards run tests in parallel and require isolation | Playwright, *Parallelism and sharding* |
| A trace records actions, network and console for diagnosis | Playwright, *Trace viewer* |
| Accessible name precedence includes label, `aria-label` and `aria-labelledby` | W3C AccName 1.2 |
| Top-of-pyramid tests should be few and user-facing | Fowler, *The Practical Test Pyramid* |
| Synthetic data is preferred to copying personal data | NIST SP 800-188; privacy engineering practice |

## Environment record

For every journey result, record:

| Field | Example |
|---|---|
| Commit | Git SHA or image digest |
| Environment | Preview URL or ephemeral run id, never a production URL |
| Runner and browser | Installed versions, not the batch anchor |
| OS/CI image | Image tag or digest |
| Locale and time zone | Explicit values used by the run |
| Worker count and shard | The parallelism actually used |
| Feature flags | Values set for the run |
| Artifact retention | Where traces are stored and for how long |

## Citation rules

- Prefer the runner's official documentation, the W3C standard and the product's own contract.
- Record the page title, version or date shown, and the access date.
- Do not cite a search result, a generated summary or an undated blog as primary evidence.
- Do not invent a runner version, config key, selector API or benchmark number.
- When the installed version is unknown, gate the advice on discovery and name the fallback.

## Recording new evidence

Add the source and date to the register, then update the skill and reference if the rule changed. If a journey was validated against a specific environment, record that environment rather than generalizing from one run. A green run on one browser is not proof for the browser matrix.

## Sources

- Playwright, *Best Practices* (checked 2026-12-07): https://playwright.dev/docs/best-practices
- Playwright, *Locators* (checked 2026-12-07): https://playwright.dev/docs/locators
- Playwright, *Authentication* (checked 2026-12-07): https://playwright.dev/docs/auth
- Playwright, *Test configuration* (checked 2026-12-07): https://playwright.dev/docs/test-configuration
- Playwright, *Parallelism and sharding* (checked 2026-12-07): https://playwright.dev/docs/test-parallel
- Playwright, *Trace viewer* (checked 2026-12-07): https://playwright.dev/docs/trace-viewer
- W3C, *WAI-ARIA Authoring Practices Guide* (checked 2026-12-07): https://www.w3.org/WAI/ARIA/apg/
- W3C, *Accessible Name and Description Computation 1.2* (checked 2026-12-07): https://www.w3.org/TR/accname-1.2/
- Martin Fowler, *The Practical Test Pyramid* (checked 2026-12-07): https://martinfowler.com/articles/practical-test-pyramid.html
- Cypress, *Best Practices* (checked 2026-12-07): https://docs.cypress.io/app/core-concepts/best-practices
- OWASP, *Web Security Testing Guide* (checked 2026-12-07): https://owasp.org/www-project-web-security-testing-guide/
- NIST, *SP 800-188* (checked 2026-12-07): https://csrc.nist.gov/pubs/sp/800/188/final
