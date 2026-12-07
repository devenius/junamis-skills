# Secret sources

## When to load this reference

Load when checking which standard, edition or provider page supports a lifecycle, rotation, redaction or detection claim; when recording review evidence; or when deciding whether a statement is a documented requirement, observed provider behavior or an assumption. Prefer the detected provider's current documentation and the installed version over any register entry.

## Source register

| Source | Supports | Edition or date | Checked |
|---|---|---|---|
| [OWASP Secrets Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) | Classification, storage, injection, rotation, detection, leak response | Living page | 2026-12-07 |
| [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html) | Values that must never be logged; logging architecture | Living page | 2026-12-07 |
| [OWASP ASVS 5.0](https://owasp.org/www-project-application-security-verification-standard/) | Secret, configuration and key-lifecycle requirements | 5.0, 2025-05-30 | 2026-12-07 |
| [NIST SP 800-57 Part 1 Rev. 5](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final) | Key lifecycle, cryptoperiods, compromise and revocation | Rev. 5, 2020-05-04 | 2026-12-07 |
| [NIST SP 800-53 Rev. 5](https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final) | IA and SC control families; audit content | Rev. 5 with Update 1, 2020-12-10 | 2026-12-07 |
| [NIST SP 800-218](https://csrc.nist.gov/pubs/sp/800/218/final) | Protecting credentials in the software development lifecycle | 2022-02-03 | 2026-12-07 |
| [HashiCorp Vault](https://developer.hashicorp.com/vault/docs) | Dynamic secrets, leases, rotation, seal and auth methods | Living docs | 2026-12-07 |
| [AWS Secrets Manager](https://docs.aws.amazon.com/secretsmanager/) | Rotation, versions, resource policies and audit | Living docs | 2026-12-07 |
| [Google Cloud Secret Manager](https://cloud.google.com/secret-manager/docs) | Versions, IAM, rotation and access audit | Living docs | 2026-12-07 |
| [Azure Key Vault](https://learn.microsoft.com/en-us/azure/key-vault/) | Keys, secrets, rotation policy, access model | Living docs | 2026-12-07 |
| [GitHub secret scanning](https://docs.github.com/en/code-security/secret-scanning) | Push protection, alert handling, bypass and feature availability | Living docs | 2026-12-07 |

## Version and edition notes

- **NIST SP 800-57 Part 1 Rev. 5 (2020-05-04)** defines key-management lifecycle and cryptoperiod concepts. It does not prescribe one interval for every key; the organization sets policy from risk, usage and algorithm.
- **NIST SP 800-53 Rev. 5 Update 1 (2020-12-10)** is the control baseline. Control applicability and tailoring differ by system and organization.
- **NIST SP 800-218 (2022-02-03)** is the Secure Software Development Framework. It addresses credential protection as part of the development lifecycle, not provider-specific rotation.
- **OWASP guidance is practice, not a specification.** The Secrets Management Cheat Sheet is a living page; its provider examples must be checked against the installed version and plan.
- **OWASP ASVS 5.0 (2025-05-30)** supplies verifiable requirements and levels; use the level agreed for the system rather than claiming the highest level by default.
- **Provider rotation features are plan-, region- and version-dependent.** Managed rotation, dual passwords, key versions, soft-delete windows and audit retention differ. Confirm in the detected console or API before recommending a sequence.
- **GitHub secret scanning availability differs by repository visibility and plan.** Push protection, custom patterns, validity checks and delegated bypass are not universal. Do not assume a feature is enabled because the documentation describes it.
- **Vault, AWS, Google Cloud and Azure are examples, not recommendations.** Use the provider already selected; do not introduce a second secret manager for a single fix.

## How to use sources

1. **Prefer the system.** Read the effective secret store, identity, rotation policy and logging configuration before citing documentation.
2. **Cite the mechanism, not the brand.** "Use a managed store with workload identity and short-lived credentials" is portable; a copied provider command is not.
3. **Separate documented behavior, observed behavior and assumption.** Label the third; do not present a plan as a verified rotation.
4. **Check the plan and region.** A feature described in provider docs may be unavailable or behave differently in the project's tier.
5. **Do not cite a page you did not open.** If a source is unreachable, keep the claim unverified.
6. **Record the access date.** Living pages and provider docs change without a version announcement.
7. **Prefer primary guidance.** NIST and OWASP for requirements and method; the provider for API behavior; the project for what is actually deployed.

## What this skill does not source

- Password hashing, reset tokens, MFA and passkeys: `authentication-credentials`.
- Session cookie and token semantics: `authentication-sessions`.
- OAuth/OIDC flows, scopes and provider client registration: `authentication-oauth-oidc`, `authentication-service-auth`.
- Authorization policy and tenant access: `authentication-authorization`.
- Dependency provenance, SBOM and registry trust: `security-supply-chain`.
- Audit severity and retest method: `security-auditing`.
- Legal, residency, FIPS-validation or certification conclusions: compliance and counsel.

## Sources

- OWASP, *Secrets Management Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Logging Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0*, 2025-05-30. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- NIST, *SP 800-57 Part 1 Rev. 5*, 2020-05-04. https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — accessed 2026-12-07.
- NIST, *SP 800-53 Rev. 5 including Update 1*, 2020-12-10. https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final — accessed 2026-12-07.
- NIST, *SP 800-218*, 2022-02-03. https://csrc.nist.gov/pubs/sp/800/218/final — accessed 2026-12-07.
- HashiCorp, *Vault documentation*, living. https://developer.hashicorp.com/vault/docs — accessed 2026-12-07.
- AWS, *Secrets Manager documentation*, living. https://docs.aws.amazon.com/secretsmanager/ — accessed 2026-12-07.
- Google Cloud, *Secret Manager documentation*, living. https://cloud.google.com/secret-manager/docs — accessed 2026-12-07.
- Microsoft, *Azure Key Vault documentation*, living. https://learn.microsoft.com/en-us/azure/key-vault/ — accessed 2026-12-07.
- GitHub, *Secret scanning documentation*, living. https://docs.github.com/en/code-security/secret-scanning — accessed 2026-12-07.
