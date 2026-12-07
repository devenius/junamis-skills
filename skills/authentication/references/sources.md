# Sources

## When to load this reference

Load when a recommendation depends on a standard edition, a provider capability, a protocol revision or a date, or when recording dated evidence for a review or audit.

## 1. Verified register

Checked on 2026-12-07 against the publisher's page.

| Standard or source | Edition and date | Used for |
|---|---|---|
| OWASP ASVS | 5.0.0, published 30 May 2025 | Authentication, session and authorization verification baseline |
| NIST SP 800-63B-4 | Published July 2025 | Authenticator assurance, lifecycle, recovery and re-authentication |
| NIST SP 800-63A-4 | Published July 2025 | Identity proofing and enrollment |
| OWASP Authentication Cheat Sheet | Living document, accessed 2026-12-07 | Registration, login, reset, enumeration and lockout |
| OWASP Session Management Cheat Sheet | Living document, accessed 2026-12-07 | Session identifiers, rotation, expiry and logout |
| OWASP Authorization Cheat Sheet | Living document, accessed 2026-12-07 | Deny-by-default and object-level checks |
| OWASP Password Storage Cheat Sheet | Living document, accessed 2026-12-07 | Handoff to `authentication-credentials` |
| OWASP API Security Top 10 | 2023 edition | Broken object and function-level authorization |
| RFC 9700 | January 2025 | OAuth 2.0 security best current practice |
| RFC 8252 | October 2017 | OAuth 2.0 for native apps |
| OpenID Connect Core 1.0 | Final, incorporating errata set 2 | Subject and ID-token semantics |
| W3C WebAuthn Level 3 | Recommendation, 25 August 2026 | Passkey and phishing-resistant authentication |

The NIST landing page carries an August 2025 site timestamp; the CSRC publication record gives July 2025. Cite the CSRC publication month and the edition, and do not invent a day.

## 2. Claim register

| Claim used in this skill | Source and scope | Date |
|---|---|---|
| Identity proofing is separate from authentication | SP 800-63A-4, identity proofing and enrollment | July 2025 |
| Assurance levels and authenticator lifecycle must be chosen by risk | SP 800-63B-4, assurance and lifecycle | July 2025 |
| Reauthentication and recovery are part of the lifecycle | SP 800-63B-4, lifecycle management | July 2025 |
| Authentication controls are verifiable requirements, not a checklist | ASVS 5.0.0, authentication chapter | 30 May 2025 |
| Sessions need rotation, expiry and revocation | OWASP Session Management Cheat Sheet | accessed 2026-12-07 |
| Login, reset and registration must resist enumeration | OWASP Authentication Cheat Sheet | accessed 2026-12-07 |
| Authorization denies by default and checks the object | OWASP Authorization Cheat Sheet | accessed 2026-12-07 |
| OAuth clients must use current security BCP, including PKCE and exact redirect matching | RFC 9700 | January 2025 |
| Native apps use the system browser and claimed HTTPS or loopback redirects | RFC 8252 | October 2017 |
| ID tokens carry issuer, subject, audience and expiry claims that the RP validates | OpenID Connect Core 1.0 | errata set 2 |
| Passkeys are a W3C Recommendation with current browser and platform variation | WebAuthn Level 3 | 25 August 2026 |
| Broken object-level authorization is a leading API risk | OWASP API Security Top 10 2023 | 2023 |

The cheat sheets are living documents. Cite the access date and the section, not a fixed revision number that the page does not display.

## 3. Version and edition gates

- **ASVS:** 5.0.0 is a major revision. Control identifiers and chapter structure differ from 4.0.x; cite the edition with the requirement.
- **NIST 800-63-4:** the final 800-63-4 family supersedes 800-63-3. Do not mix assurance vocabulary across editions.
- **OAuth:** RFC 9700 is a Best Current Practice, not a replacement for RFC 6749. It updates security guidance; cite both when the flow itself is in scope.
- **OIDC:** errata matter. State "incorporating errata set 2" rather than citing an undated copy.
- **WebAuthn:** Level 3 reached Recommendation in August 2026. Browser and authenticator support still varies; mark passkey details as implementation-dependent and test the target platforms.
- **Provider documentation:** Supabase, Auth0, Clerk, Keycloak and cloud identity services change features and defaults. Verify the provider version and current guide before claiming a capability.

## 4. Citation format

Use publisher, title, edition or date, the claim it supports, the access date and the URL:

```text
NIST, *SP 800-63B-4, Authentication and Lifecycle Management* (July 2025; lifecycle and
reauthentication; accessed 2026-12-07): https://pages.nist.gov/800-63-4/sp800-63b.html
```

For a living page:

```text
OWASP, *Authentication Cheat Sheet* (living document; reset and enumeration;
accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
```

Do not cite a source as reviewed until it was opened and its edition or date recorded. Do not present a provider marketing page as a security standard.

## 5. Minimum review set by task

| Task | Load at least |
|---|---|
| New password login | ASVS authentication chapter, OWASP Authentication Cheat Sheet, NIST 800-63B-4 |
| Session design | ASVS session controls, OWASP Session Management Cheat Sheet, NIST 800-63B-4 |
| OIDC or social login | RFC 9700, OIDC Core, provider documentation |
| Native app login | RFC 8252, RFC 9700, platform secure-storage guidance |
| Passkeys or MFA | WebAuthn Level 3, NIST 800-63B-4, OWASP Authentication Cheat Sheet |
| Service-to-service | RFC 9700 where OAuth applies, platform workload-identity documentation |
| Authorization model | OWASP Authorization Cheat Sheet, OWASP API Security Top 10, ASVS |
| Recovery design | NIST 800-63B-4, OWASP Authentication Cheat Sheet, incident process |

## 6. Gaps and honesty rules

- No provider feature is claimed without a version and a current source.
- No benchmark, adoption or success metric is invented.
- No control is called "compliant" unless a named requirement and evidence were checked.
- Legal and regulatory conclusions belong to qualified counsel; this skill records engineering controls.
- If a standard edition or provider version cannot be confirmed, mark the advice version-dependent and state what must be checked.

## Sources

- OWASP, *Application Security Verification Standard 5.0* (published 30 May 2025; accessed 2026-12-07): https://owasp.org/www-project-application-security-verification-standard/
- OWASP, *Authentication Cheat Sheet* (living document; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP, *Session Management Cheat Sheet* (living document; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
- OWASP, *Authorization Cheat Sheet* (living document; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP, *Password Storage Cheat Sheet* (living document; accessed 2026-12-07): https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- OWASP, *API Security Top 10 2023* (accessed 2026-12-07): https://owasp.org/API-Security/editions/2023/en/0x11-t10/
- NIST, *SP 800-63B-4, Authentication and Lifecycle Management* (published July 2025; accessed 2026-12-07): https://csrc.nist.gov/pubs/sp/800/63/b/4/final
- NIST, *SP 800-63A-4, Identity Proofing and Enrollment* (published July 2025; accessed 2026-12-07): https://csrc.nist.gov/pubs/sp/800/63/a/4/final
- IETF, *RFC 9700, Best Current Practice for OAuth 2.0 Security* (January 2025; accessed 2026-12-07): https://www.rfc-editor.org/rfc/rfc9700
- IETF, *RFC 8252, OAuth 2.0 for Native Apps* (October 2017; accessed 2026-12-07): https://www.rfc-editor.org/rfc/rfc8252
- OpenID Foundation, *OpenID Connect Core 1.0 incorporating errata set 2* (accessed 2026-12-07): https://openid.net/specs/openid-connect-core-1_0.html
- W3C, *Web Authentication: An API for accessing Public Key Credentials, Level 3* (Recommendation, 25 August 2026; accessed 2026-12-07): https://www.w3.org/TR/webauthn-3/
