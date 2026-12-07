# Authorization sources and version notes

## When to load this reference

Load when you need the exact standard or page behind an authorization claim, when recording review evidence for a policy decision, or when deciding whether a statement is specified by a standard, implemented by the deployed database, or merely a project convention.

## Source register

| Source | Supports | Version/date | Checked |
|---|---|---|---|
| [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) | Least privilege, deny-by-default, object-level checks, role design | Living document | 2026-12-07 |
| [OWASP Top 10:2021 — A01](https://owasp.org/Top10/A01_2021-Broken_Access_Control/) | Broken access control, IDOR, missing function-level checks | 2021 edition | 2026-12-07 |
| [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) | Verification requirements for access control | 5.0.0, 2025-05-30 | 2026-12-07 |
| [NIST SP 800-162](https://csrc.nist.gov/pubs/sp/800/162/final) | ABAC definitions, attributes, policy decision and enforcement | Final, January 2014 | 2026-12-07 |
| [NIST SP 800-207](https://csrc.nist.gov/pubs/sp/800/207/final) | Zero trust, policy decision point and policy enforcement point | August 2020 | 2026-12-07 |
| [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final) | AC-3, AC-6, AU-2, AU-6 controls | Rev. 5, September 2020, with updates | 2026-12-07 |
| [CWE-639](https://cwe.mitre.org/data/definitions/639.html) | Authorization bypass through a user-controlled key (IDOR) | Current entry | 2026-12-07 |
| [CWE-284](https://cwe.mitre.org/data/definitions/284.html) | Improper access control | Current entry | 2026-12-07 |
| [OpenFGA documentation](https://openfga.dev/docs) | Relationship-based authorization concepts | Living, version-dependent | 2026-12-07 |
| [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) | RLS policies, bypass roles, `FORCE` behaviour | Current docs; confirm deployed major | 2026-12-07 |

## Claims and their sources

| Claim | Source | Caveat |
|---|---|---|
| Deny by default; check every request server-side | OWASP Authorization Cheat Sheet; ASVS access-control chapter | The exact requirement wording changes by ASVS edition; quote the installed edition. |
| Object-level access control is mandatory for user-owned data | OWASP Top 10 A01:2021; CWE-639 | The standard names the risk; the product defines which relationship grants access. |
| Access decisions use subject, resource, action and environment attributes | NIST SP 800-162 | ABAC is a model, not a mandate; a role model can be compliant for a simpler product. |
| Separate policy decision from policy enforcement | NIST SP 800-207 | The PDP/PEP split is architectural guidance; small systems may implement both in one service. |
| Least privilege and separation of duties are control requirements | NIST SP 800-53 Rev. 5, AC-3/AC-6 | Control applicability depends on the system's categorization; do not claim compliance from code alone. |
| RLS policies do not apply to table owners or `BYPASSRLS` roles by default | PostgreSQL documentation | Behaviour is version- and role-dependent; verify `FORCE` and the runtime role. |
| A user-controlled key must not select the authorization subject or tenant | CWE-639; OWASP A01 | The fix is server-side resolution and membership verification, not input validation alone. |

## Status notes

- **OWASP cheat sheets and Top 10 are living or editioned guidance.** Link to the current page and record the edition; do not treat a cheat sheet as a formal standard.
- **ASVS 5.0.0 is newer than much tooling.** Requirement numbering changed from earlier editions; cite the chapter and requirement text you actually checked.
- **NIST SP 800-162 and 800-207 are stable finals.** They describe concepts and architecture; they do not prescribe a vendor, policy language or schema.
- **PostgreSQL RLS is version-dependent.** Policy syntax, `FORCE` behaviour and role attributes must be checked against the deployed major version and the application's connection role.
- **OpenFGA and other relationship engines are products.** Their tuple syntax, consistency model and limits change; this skill describes the decision shape, not a specific schema.
- **An external policy engine is a dependency.** It needs version pinning, availability and failure-mode review, and a tested deny path when it is unreachable.

## Discovery order

1. The project's policy matrix, route inventory and existing tests.
2. The deployed framework, database and identity-provider versions and configuration.
3. The database's RLS documentation for the installed major.
4. The OWASP and NIST sources for the control intent.
5. A product or engine document only after the version is confirmed and recorded.

## Verification log

For each claim, record the source, section or page date, access date, and whether it was **documented**, **observed in this project**, or **assumed**. A link without a date is weak evidence for a living page. If a page cannot be opened, keep the claim unverified and say so.

## What this skill does not source

- Who may do what: the product owner's business policy.
- Identity proofing, credentials and session lifetime: `authentication` and its siblings.
- Schema, indexes and migrations for tenant keys: `database`, `database-modeling` (planned), `database-migrations`.
- Finding severity and independent retest: `security-auditing`.
- A specific policy-engine language or vendor: a selected dependency with its own review.

## Sources

- OWASP, *Authorization Cheat Sheet*, living document, https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Top 10:2021 — A01 Broken Access Control*, https://owasp.org/Top10/A01_2021-Broken_Access_Control/ — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30, access-control chapter — accessed 2026-12-07.
- NIST, *SP 800-162, Guide to Attribute Based Access Control (ABAC) Definition and Considerations*, January 2014 — accessed 2026-12-07.
- NIST, *SP 800-207, Zero Trust Architecture*, August 2020 — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5, Security and Privacy Controls for Information Systems and Organizations*, September 2020, with updates — accessed 2026-12-07.
- MITRE, *CWE-639: Authorization Bypass Through User-Controlled Key* and *CWE-284: Improper Access Control*, current entries — accessed 2026-12-07.
- OpenFGA, *Documentation*, https://openfga.dev/docs — version-dependent, accessed 2026-12-07.
- PostgreSQL, *Row Security Policies* and *CREATE POLICY*, https://www.postgresql.org/docs/current/ddl-rowsecurity.html — confirm the deployed major version; accessed 2026-12-07.
