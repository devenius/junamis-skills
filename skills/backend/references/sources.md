# Backend source register

## When to load this reference

Load when a backend claim depends on an exact edition, RFC number, framework default or platform limit; when you must record what was actually opened; or when re-verifying advice before a review. Do not cite a page from this register without checking that the claim still matches the installed version.

## How to use the register

1. Match the claim to the row that supports it.
2. Check the edition or publication date against the installed stack.
3. Open the URL if the version has changed; update the access date.
4. Record the page title, version selector and access date in the review evidence.
5. If a row does not cover the claim, mark the claim unverified instead of stretching a source.

## Register

| Source | Edition or date | Claim it supports | Accessed |
|---|---|---|---|
| RFC 9110, *HTTP Semantics* — <https://www.rfc-editor.org/rfc/rfc9110> | June 2022 | Method safety and idempotency, status code classes, `Retry-After`, conditional requests | 2026-12-07 |
| RFC 9111, *HTTP Caching* — <https://www.rfc-editor.org/rfc/rfc9111> | June 2022 | Shared cache keys, freshness and `Vary`; why authenticated data must not be publicly cached | 2026-12-07 |
| RFC 9457, *Problem Details for HTTP APIs* — <https://www.rfc-editor.org/rfc/rfc9457> | July 2023 | Error envelope members and media type | 2026-12-07 |
| RFC 6585, *Additional HTTP Status Codes* — <https://www.rfc-editor.org/rfc/rfc6585> | April 2012 | 429 Too Many Requests and rate-limit signaling | 2026-12-07 |
| The Twelve-Factor App, *Config* — <https://12factor.net/config> | Last updated 2017 | Configuration in the environment, strict separation from code | 2026-12-07 |
| The Twelve-Factor App, *Processes* — <https://12factor.net/processes> | Last updated 2017 | Stateless, share-nothing processes and externalized state | 2026-12-07 |
| The Twelve-Factor App, *Backing Services* — <https://12factor.net/backing-services> | Last updated 2017 | Treating datastores and brokers as attached resources | 2026-12-07 |
| The Twelve-Factor App, *Disposability* — <https://12factor.net/disposability> | Last updated 2017 | Fast startup, graceful shutdown and robust job behavior | 2026-12-07 |
| The Twelve-Factor App, *Logs* — <https://12factor.net/logs> | Last updated 2017 | Logs as event streams, not files managed by the app | 2026-12-07 |
| The Twelve-Factor App, *Admin Processes* — <https://12factor.net/admin-processes> | Last updated 2017 | One-off migrations and consoles in the same release | 2026-12-07 |
| Google SRE, *Site Reliability Engineering* — <https://sre.google/sre-book/table-of-contents/> | O'Reilly, 2017 | Overload handling, cascading failures, release engineering | 2026-12-07 |
| Google SRE, *The Site Reliability Workbook* — <https://sre.google/workbook/canarying-releases/> | O'Reilly, 2018 | Canary and rollback practice for staged changes | 2026-12-07 |
| OWASP ASVS — <https://owasp.org/www-project-application-security-verification-standard/> | 5.0.0, published 2025-05-30 | Authentication, authorization, validation and data-protection verification | 2026-12-07 |
| OWASP API Security Top 10 — <https://owasp.org/API-Security/editions/2023/en/0x11-t10/> | 2023 edition | Broken object-level authorization, unrestricted resource consumption | 2026-12-07 |
| OWASP Top 10 — <https://owasp.org/Top10/> | 2025 edition (2021 is historical) | Trust-boundary and access-control checks only; not an architecture guide | 2026-12-07 |
| OWASP Input Validation Cheat Sheet — <https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html> | Living page | Allow-list validation and canonicalization | 2026-12-07 |
| OWASP Mass Assignment Cheat Sheet — <https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html> | Living page | Server-owned fields and writable-field allow-lists | 2026-12-07 |
| OWASP Secrets Management Cheat Sheet — <https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html> | Living page | Injection, rotation and log hygiene | 2026-12-07 |
| Node.js, *HTTP* — <https://nodejs.org/api/http.html> | v26.14.0 | Server timeouts, header limits and request lifecycle | 2026-12-07 |
| Node.js, *Process* — <https://nodejs.org/api/process.html> | v26.14.0 | Signals, exit codes and shutdown hooks | 2026-12-07 |
| Node.js, *Cluster* — <https://nodejs.org/api/cluster.html> | v26.14.0 | Multiple process workers and shared-port behavior | 2026-12-07 |
| PostgreSQL, *Connections and Authentication* — <https://www.postgresql.org/docs/current/runtime-config-connection.html> | 19, published 2026-11-19 | Connection limits and pool sizing constraints | 2026-12-07 |
| PostgreSQL, *Transaction Isolation* — <https://www.postgresql.org/docs/current/transaction-iso.html> | 19, published 2026-11-19 | Isolation levels and concurrency anomalies | 2026-12-07 |
| PostgreSQL, *Explicit Locking* — <https://www.postgresql.org/docs/current/explicit-locking.html> | 19, published 2026-11-19 | Row and table lock behavior referenced by duplicate-write recovery | 2026-12-07 |

## Version notes

- **Node.js:** the register uses v26.14.0 because that is the current documentation version at access time. An installed LTS line may differ; check `node --version` and the matching documentation version selector before quoting a default.
- **PostgreSQL:** "current" resolved to version 19 on 2026-11-19. Pool sizing and lock behavior are broadly stable, but the exact parameter names and defaults must be checked for the installed major.
- **OWASP ASVS:** 5.0.0 is a stable release, not a draft. Do not cite chapter numbers from ASVS 4.x against 5.0.0; the structure changed.
- **OWASP Top 10:** the web list edition and the API list edition are separate documents. Do not use one to support a claim from the other.
- **12factor.net:** the site states "Last updated 2017". It is stable guidance, not a versioned standard; treat it as principles, not as platform-specific instructions.
- **RFCs:** cite by number and publication date. An Internet-Draft is not an RFC; label drafts explicitly and do not present them as settled.

## Re-verification checklist

- [ ] The claim still matches the installed runtime, framework and engine versions.
- [ ] The page was opened during this review, not recalled.
- [ ] The version selector or edition is recorded next to the claim.
- [ ] The access date is current.
- [ ] No framework-specific API is presented as universal.
- [ ] No benchmark, quota or default is quoted without a source and a date.
- [ ] A draft or proposed standard is labeled as such.

## Sources

- RFC 9110, *HTTP Semantics*, June 2022 — <https://www.rfc-editor.org/rfc/rfc9110>. Accessed 2026-12-07.
- RFC 9111, *HTTP Caching*, June 2022 — <https://www.rfc-editor.org/rfc/rfc9111>. Accessed 2026-12-07.
- RFC 9457, *Problem Details for HTTP APIs*, July 2023 — <https://www.rfc-editor.org/rfc/rfc9457>. Accessed 2026-12-07.
- RFC 6585, *Additional HTTP Status Codes*, April 2012 — <https://www.rfc-editor.org/rfc/rfc6585>. Accessed 2026-12-07.
- The Twelve-Factor App, last updated 2017 — <https://12factor.net/>. Accessed 2026-12-07.
- Google SRE, *Site Reliability Engineering*, O'Reilly, 2017 — <https://sre.google/sre-book/table-of-contents/>. Accessed 2026-12-07.
- Google SRE, *The Site Reliability Workbook*, O'Reilly, 2018 — <https://sre.google/workbook/canarying-releases/>. Accessed 2026-12-07.
- OWASP ASVS 5.0.0, published 2025-05-30 — <https://owasp.org/www-project-application-security-verification-standard/>. Accessed 2026-12-07.
- OWASP API Security Top 10, 2023 — <https://owasp.org/API-Security/editions/2023/en/0x11-t10/>. Accessed 2026-12-07.
- OWASP Cheat Sheet Series, *Input Validation*, *Mass Assignment* and *Secrets Management* — <https://cheatsheetseries.owasp.org/>. Accessed 2026-12-07.
- Node.js v26.14.0 documentation, *HTTP*, *Process* and *Cluster* — <https://nodejs.org/api/>. Accessed 2026-12-07.
- PostgreSQL 19 documentation, *Connections and Authentication*, *Transaction Isolation* and *Explicit Locking*, published 2026-11-19 — <https://www.postgresql.org/docs/current/>. Accessed 2026-12-07.
