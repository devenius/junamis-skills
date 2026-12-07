# Privacy sources

## When to load this reference

Load when checking which standard or regulator page supports a privacy engineering claim, recording dated review evidence, or deciding whether a statement is an engineering fact, a legal input or an assumption. Prefer the project's actual schema, configuration and vendor contract over any register entry.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [NIST Privacy Framework](https://www.nist.gov/privacy-framework) | Privacy risk management, data inventory, processing ecosystem, governance outcomes | 1.0, January 2020; 1.1 is an initial public draft (CSWP 40, 2025-04-14) | 2026-12-07 |
| [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final) | PT, AU, SI and IR controls for privacy and audit records | Rev. 5 with Update 1, 2020-12-10 | 2026-12-07 |
| [NIST SP 800-122](https://csrc.nist.gov/pubs/sp/800/122/final) | PII confidentiality, identification and protection concepts | April 2010 | 2026-12-07 |
| [NIST SP 800-188](https://csrc.nist.gov/pubs/sp/800/188/final) | De-identification techniques and release governance | 2023-09-14 | 2026-12-07 |
| [NISTIR 8053](https://csrc.nist.gov/pubs/ir/8053/final) | De-identification limits and re-identification risk | October 2015 | 2026-12-07 |
| [OWASP Top 10 Privacy Risks](https://owasp.org/www-project-top-10-privacy-risks/) | Engineering privacy risks, deletion and leakage categories | v2.0, 2021 | 2026-12-07 |
| [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) | What must not be logged; logging architecture | Living page | 2026-12-07 |
| [OWASP ASVS 5.0](https://owasp.org/www-project-application-security-verification-standard/) | Verification requirements for data protection and logging | 5.0, 2025-05-30 | 2026-12-07 |
| [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj) | Primary EU legal text: purpose limitation, storage limitation, erasure, breach | Regulation (EU) 2016/679, applicable 2018-05-25 | 2026-12-07 |
| [ICO guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/) | UK regulator guidance on records, retention, erasure and breach | Living pages | 2026-12-07 |
| [CNIL](https://www.cnil.fr/en) | French regulator guidance and practical sheets | Living pages | 2026-12-07 |
| [CCPA](https://oag.ca.gov/privacy/ccpa) | California consumer privacy rights; Civil Code §1798.100 et seq. | As amended | 2026-12-07 |

## Version and edition notes

- **NIST Privacy Framework 1.0 is the published framework.** The 1.1 material is an initial public draft and may change; do not present draft outcomes as settled guidance.
- **SP 800-53 Rev. 5 Update 1 (2020-12-10)** is the control baseline used here. Control identifiers are stable, but tailoring and overlays differ by organization.
- **SP 800-122 is from 2010.** Its confidentiality concepts remain useful, but it predates current cloud, analytics and model-training practice; read it with the Privacy Framework and current regulator guidance.
- **OWASP Top 10 Privacy Risks is v2.0 (2021).** It is engineering risk framing, not a legal standard.
- **SP 800-188 and NISTIR 8053 address de-identification.** Neither guarantees anonymity. Keyed pseudonymization, aggregation and small-cell suppression reduce but do not eliminate re-identification.
- **Legal texts change through amendment and interpretation.** The GDPR URL is the stable ELI; check consolidated versions and national implementations. The CCPA is amended and supplemented by the CPRA; confirm the current text.
- **Regulator guidance is jurisdiction-specific.** ICO guidance is UK-specific, CNIL is French, and neither is a substitute for the law applicable to the processing.

## How to use sources

1. **Separate three kinds of statement.** Observed system behavior, documented standard requirement, and legal conclusion. Only the first two belong in an engineering deliverable; the third goes to counsel.
2. **Cite the specific provision or section** that supports the claim, not just the document title.
3. **Record the access date and edition.** Regulator pages and living cheat sheets change without a new edition number.
4. **Do not infer a legal basis from a control.** Implementing deletion does not establish lawful processing, and a retention schedule does not prove compliance.
5. **Prefer primary text.** For law, use the official journal or code; for standards, use the publisher; OWASP consolidates practice but is not law.
6. **Do not cite a page you did not open.** If a source is unreachable, keep the claim unverified and say so.
7. **Do not launder vendor claims.** A vendor's "GDPR-ready" or "anonymous analytics" label is a marketing statement until the configuration and data flow are tested.

## What this skill does not source

- Authorization policy, roles and tenant isolation: `authentication-authorization`.
- Credential storage, key management and secret redaction: `security-secrets`.
- Threat modeling method: `security-threat-modeling`.
- Audit evidence standards and severity: `security-auditing`.
- Logging pipeline operation and backend retention mechanics: `observability` (planned), `observability-logging` (planned).
- Incident command and notification decisions: `reliability-incident-response` and counsel.

## Sources

- NIST, *Privacy Framework 1.0*, January 2020. https://www.nist.gov/privacy-framework — accessed 2026-12-07.
- NIST, *CSWP 40, NIST Privacy Framework 1.1 initial public draft*, 2025-04-14. https://csrc.nist.gov/pubs/cswp/40/nist-privacy-framework-11/ipd — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-122*, April 2010. https://csrc.nist.gov/pubs/sp/800/122/final — accessed 2026-12-07.
- NIST, *SP 800-188*, 2023-09-14. https://csrc.nist.gov/pubs/sp/800/188/final — accessed 2026-12-07.
- NIST, *NISTIR 8053*, October 2015. https://csrc.nist.gov/pubs/ir/8053/final — accessed 2026-12-07.
- OWASP, *Top 10 Privacy Risks v2.0*, 2021. https://owasp.org/www-project-top-10-privacy-risks/ — accessed 2026-12-07.
- OWASP, *Logging Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0*, 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- EU, *Regulation (EU) 2016/679*, applicable from 2018-05-25. https://eur-lex.europa.eu/eli/reg/2016/679/oj
- UK ICO, *UK GDPR guidance and resources*, living pages. https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/ — accessed 2026-12-07.
- CNIL, *GDPR guidance*, living pages. https://www.cnil.fr/en — accessed 2026-12-07.
- California Attorney General, *CCPA*, as amended. https://oag.ca.gov/privacy/ccpa — accessed 2026-12-07.
