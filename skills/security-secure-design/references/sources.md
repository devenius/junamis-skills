# Secure design sources and version register

## When to load this reference

Load when you need the exact edition, publication date or claim anchor behind a secure-design statement, when a design deliverable will cite a standard, or when you must re-verify that guidance has not been superseded. This register records what was opened for this revision and what remains a target to confirm.

## Primary standards

| Source | Edition and date | Use in this skill | Caveat |
|---|---|---|---|
| NIST SP 800-160 Vol. 1 Rev. 1, *Engineering Trustworthy Secure Systems* | November 2022 | Security design principles, lifecycle activities and assurance framing | Broad systems-engineering guidance; not a product checklist. |
| NIST SP 800-207, *Zero Trust Architecture* | August 2020 | Policy decision and enforcement points; no implicit trust from network location | Architectural guidance; deployment models vary by platform. |
| NIST SP 800-53 Rev. 5, *Security and Privacy Controls* | September 2020, with updates | AC and SC control families for access and system protection | Control identifiers and enhancements change with updates; check the current release. |
| OWASP ASVS 5.0.0 | Published 2025-05-30 | Verification requirements for architecture, configuration and access control | Chapter and requirement identifiers changed from 4.x; cite `v5.0.0-` identifiers. |
| OWASP Top 10:2025 | 2025 edition | Risk framing, including A10 Mishandling of Exceptional Conditions | Category names are not controls; map each risk to a specific requirement. |
| OWASP SAMM | Current version not re-fetched | Security practice maturity and design activities | Confirm the version before using maturity levels in a deliverable. |
| Saltzer and Schroeder, *The Protection of Information in Computer Systems* | 1975 | Least privilege, complete mediation, fail-safe defaults, economy of mechanism, least common mechanism, separation of duties, psychological acceptability | Foundational principles; translate them to this architecture rather than quoting them. |
| CWE-636, *Not Failing Securely* | CWE 5.0, updated 2026-10-28 | Fail-open design weakness and its consequences | Class-level weakness; use a more specific child where one fits. |
| CWE-1188, *Initialization of a Resource with an Insecure Default* | CWE 5.0, updated 2026-10-28 | Insecure defaults and missing-value behavior | Base-level weakness; name the actual default in the design. |

## What each source supports

- **Enforcement and trust:** SP 800-207 for PDP/PEP language and the rejection of implicit network trust; SP 800-160 for the design and assurance lifecycle.
- **Access control and isolation:** SP 800-53 AC and SC families for control intent; OWASP ASVS for verifiable application requirements; this skill's [isolation](isolation.md) for the trade-off.
- **Failure behavior:** CWE-636 for the fail-open pattern; CWE-1188 for insecure defaults; ASVS and the OWASP Top 10 for verification and risk framing.
- **Principles:** Saltzer and Schroeder for the canonical list; SP 800-160 for applying principles across a lifecycle.

Do not cite a standard for a platform-specific behavior. "The platform isolates tenants" is a claim about the detected runtime, configuration and version, not about a NIST publication.

## Version-dependent claims

| Claim | What to verify before asserting it |
|---|---|
| Managed runtime provides a VM or process boundary | Provider documentation for the detected service and plan; the isolation model may differ between tiers. |
| Network policy blocks east-west traffic | The installed orchestrator or platform version, the policy engine actually enabled, and a denied-connection test. |
| Database row-level security is enforced | The database engine and major version, the role used by the application, and whether the policy applies to that role. |
| Identity provider returns a tenant or role claim | The configured application registration, token configuration and a decoded test token; do not assume claim names. |
| Framework fails closed on an exception | The installed framework version and the actual error handler; test the failure path. |
| Break-glass access is audited | The audit sink, retention and access path; verify a test elevation produced a record. |

## Evidence standard

A design statement is reviewable when it contains:

1. the boundary and the asset;
2. the enforcement point and the data owner;
3. the failure behavior and the secure default;
4. the isolation and credential scope;
5. the abuse case and the acceptance test;
6. the residual risk, owner and review trigger;
7. the source or platform evidence used, with a date.

An unverified assumption is allowed in the record, but it must be labelled and owned. It is not allowed as the basis for a claim that a boundary is protected.

## Re-verification checklist

- [ ] The cited edition matches the page, not a later or earlier revision.
- [ ] ASVS identifiers include the version prefix.
- [ ] CWE names and identifiers match the current CWE release.
- [ ] Platform behavior was read from the detected version's documentation.
- [ ] The failure and isolation tests ran in a non-production environment or approved fault injection.
- [ ] No standard is cited as proof that this system is secure.
- [ ] No production change was made to validate the design.

## Sources

- NIST SP 800-160 Vol. 1 Rev. 1, *Engineering Trustworthy Secure Systems*, November 2022 — <https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final>. Accessed 2026-12-07.
- NIST SP 800-207, *Zero Trust Architecture*, August 2020 — <https://csrc.nist.gov/pubs/sp/800/207/final>. Accessed 2026-12-07.
- NIST SP 800-53 Rev. 5, *Security and Privacy Controls*, September 2020 with updates — <https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final>. Edition referenced; confirm the current update.
- OWASP ASVS 5.0.0, published 2025-05-30 — <https://owasp.org/www-project-application-security-verification-standard/>. Accessed 2026-12-07.
- OWASP Top 10:2025 — <https://owasp.org/Top10/>. Accessed 2026-12-07.
- OWASP SAMM — <https://owaspsamm.org/>. Edition not re-fetched; confirm before citing.
- Saltzer and Schroeder, *The Protection of Information in Computer Systems*, 1975 — <https://web.mit.edu/Saltzer/www/publications/protection/>. Accessed 2026-12-07.
- CWE-636, *Not Failing Securely*, CWE 5.0, updated 2026-10-28 — <https://cwe.mitre.org/data/definitions/636.html>. Accessed 2026-12-07.
- CWE-1188, *Initialization of a Resource with an Insecure Default*, CWE 5.0, updated 2026-10-28 — <https://cwe.mitre.org/data/definitions/1188.html>. Accessed 2026-12-07.
