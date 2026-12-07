# Threat modeling sources and version notes

## When to load this reference

Load this reference when you are choosing a standard to anchor the model, checking whether an edition is current, or recording where a claim came from. Do not cite a source in a deliverable until you have confirmed the edition or date that the deliverable will name.

## Source map

| Source | Supports | Edition, date and status | Notes |
|---|---|---|---|
| OWASP Threat Modeling Cheat Sheet | Scope, data flow, STRIDE prompts, review questions | Living document; page accessed 2026-12-07 | Practical entry point; does not replace system-specific evidence. |
| Threat Modeling Manifesto | Values, the four questions, anti-patterns, facilitation stance | Living document; accessed 2026-12-07 | Use for framing and review culture, not as a control catalogue. |
| OWASP ASVS 5.0.0 | Verification requirements for design, architecture and threat modeling | Published 2025-05-30; stable release | Cite the requirement identifier and level, not just "ASVS says". |
| OWASP Top 10:2025 | Awareness categories for web application risk | 2025 release; accessed 2026-12-07 | Categories are prompts, not a threat model. Do not map every row to a category. |
| OWASP Web Security Testing Guide | Test technique when a model needs evidence | v4.2 current stable; v5.0 in development | Testing belongs to an authorized engagement, not the modeling workshop. |
| NIST SP 800-30 Rev. 1 | Risk framing, likelihood, impact and assessment vocabulary | September 2012; final | Vocabulary source; its process is heavier than most product models need. |
| NIST SP 800-154 | Data-centric threat modeling, data flow and attacker goals | Initial Public Draft; status not confirmed 2026-12-07 | Draft. Cite as method input only, never as a final standard. |
| NIST SP 800-160 Vol. 1 Rev. 1 | Security design principles and lifecycle context | November 2022; final | Use for trust, isolation and lifecycle framing; pair with `security-secure-design`. |
| OWASP Threat Dragon | Open-source diagram notation and model storage | Current release must be checked at use time | Tool behaviour and export formats change; record the version if you name it. |
| MITRE CWE / CWE Top 25 | Weakness naming and grouping after elicitation | Current list changes annually; verify the year | Use CWE to label a concrete threat, not to generate the threat list. |
| IETF RFC 9110 | HTTP semantics for web, API and intermediary flows | June 2022; Internet Standard | Useful when a boundary depends on method, status or intermediary behaviour. |

## How to cite in a model

Use a short citation that a reviewer can check:

- Standards: name, edition and clause or requirement identifier. Example: "OWASP ASVS 5.0.0, a web frontend security requirement; verified 2026-12-07."
- Internal evidence: artifact path, revision or commit, and the date observed. Example: "Terraform `network.tf` at `abc1234`; security group allows `0.0.0.0/0` on 5432; observed 2026-12-07."
- Tool output: tool name, version, command, scope and date. Do not paste a severity label without the input scope.
- Vendor documentation: product, version, page title and access date. Framework behavior is version-specific.

Never write "best practice" as the only justification. Either name the source or mark the control as an assumption.

## Edition-dependent claims

These claims must be re-checked before a deliverable quotes them:

- ASVS requirement identifiers and levels change between major editions. ASVS 5.0 reorganized chapters relative to 4.0.
- The OWASP Top 10 categories changed in the 2025 release; do not cite 2021 category names as current.
- NIST SP 800-154 has remained a draft for years; check whether it is still a draft, revised or withdrawn.
- Threat Dragon's supported diagram formats and export behavior change by release.
- CWE identifiers are stable, but the Top 25 ranking is annual and should be dated.

## Source hygiene

1. Prefer primary sources: the standards body, the project's own documentation, or the deployed configuration.
2. Separate the source's claim from your inference. "The RFC requires X" and "therefore this flow is safe" are different statements.
3. Do not cite a page you did not open. A search result snippet is not a review.
4. Do not cite a CVE, benchmark or test result you did not verify. A fabricated identifier destroys the model's credibility.
5. Record the access date for living documents. The date is part of the evidence.
6. When sources disagree, state the disagreement and the assumption you chose.

## Retrieval log for this revision

| Date | Check | Result |
|---|---|---|
| 2026-12-07 | OWASP ASVS project site | ASVS 5.0.0 shown as published 30 May 2025. |
| 2026-12-07 | OWASP Top 10 site | Redirects to the 2025 release; A01–A10 categories listed. |
| 2026-12-07 | Threat Modeling Manifesto | Site reachable; treated as a living document. |
| 2026-12-07 | NIST SP 800-30 Rev. 1 | Final publication page reachable. |
| 2026-12-07 | NIST SP 800-160 Vol. 1 Rev. 1 | Final publication page reachable. |
| 2026-12-07 | NIST SP 800-154 | Initial public draft status retained; current status not confirmed. |

This log records what was checked, not a claim that every source was read in full. Re-verify before quoting in a deliverable.

## Sources

- OWASP, *Threat Modeling Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html — accessed 2026-12-07.
- Threat Modeling Manifesto, https://www.threatmodelingmanifesto.org/ — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, https://asvs.owasp.org/ — published 2025-05-30; accessed 2026-12-07.
- OWASP, *Top 10:2025*, https://owasp.org/Top10/2025/ — accessed 2026-12-07.
- OWASP, *Web Security Testing Guide*, https://owasp.org/www-project-web-security-testing-guide/ — v4.2 stable; accessed 2026-12-07.
- NIST, *SP 800-30 Rev. 1*, https://csrc.nist.gov/pubs/sp/800/30/r1/final — September 2012; accessed 2026-12-07.
- NIST, *SP 800-154 (Initial Public Draft)*, https://csrc.nist.gov/pubs/sp/800/154/ipd — draft; status to confirm.
- NIST, *SP 800-160 Vol. 1 Rev. 1*, https://csrc.nist.gov/pubs/sp/800/160/v1/r1/final — November 2022; accessed 2026-12-07.
- OWASP Threat Dragon, https://owasp.org/www-project-threat-dragon/ — project page listed 2026-12-07; confirm the current release at use time.
- MITRE, *CWE Top 25*, https://cwe.mitre.org/top25/ — stable reference checked 2026-12-07; confirm the current year at use time.
- IETF, *RFC 9110, HTTP Semantics*, https://www.rfc-editor.org/rfc/rfc9110 — June 2022; accessed 2026-12-07.
