# Sources and version notes

Check date: 2026-12-09. URLs were opened or surfaced through search on that date. Standards are reference targets: confirm the current edition and the deployed product version before quoting a control as authoritative.

| Claim | Source | Version/date | Scope and caution |
|---|---|---|---|
| Separate duties so one person cannot author, approve, publish and audit high-risk content | NIST SP 800-53 Rev. 5, AC-5 | September 2020, with updates; release 5.2.0 on 2025-08-27 | Control guidance, not a CMS implementation. Applies to the policy model, not to UI design. |
| Grant least privilege and review privileged roles | NIST SP 800-53 Rev. 5, AC-6 | Same as above | Supports per-item and per-tenant roles; confirm the deployed authorization mechanism. |
| Protect audit information from those it records and keep it readable only to authorized roles | NIST SP 800-53 Rev. 5, AU-9 | Same as above | Motivates append-only storage and separate audit access. |
| Define log generation, protection, analysis, retention and disposal | NIST SP 800-92 | September 2006 | Older but still usable for log-management structure; pair with current platform guidance. |
| Log security events with when, where, who and what; exclude secrets and sensitive personal data | OWASP Logging Cheat Sheet | Living document, accessed 2026-12-09 | Community guidance; not a normative standard. |
| Treat logging and alerting failure as a top security risk, with an audit trail and integrity controls | OWASP Top 10:2025, A09 | 2025 edition | Category-level guidance; the exact control mapping is OWASP's. |
| Represent timestamps unambiguously with an offset from UTC | RFC 3339 | July 2002 | Profile of ISO 8601; updated by RFC 9557. Store an instant, display a local zone. |
| Use the IANA time zone rules for daylight-saving and offset behavior | IANA Time Zone Database | Release 2026f, 2026-10-27 | Rules change when governments change them; update the tz data and retest scheduled edges. |
| Authoring and preview interfaces should be accessible and should support accessible content | W3C WCAG 2.2 and ATAG 2.0 | WCAG 2.2 Recommendation 2024-12-12; ATAG 2.0 Recommendation 2015-09-24 | ATAG references WCAG 2.0; use the current WCAG for the content itself. |

## Related first-party sources

- `authentication-authorization` covers the decision contract, object-level checks and tenant scoping that this workflow depends on.
- `content-management-modeling` covers revisions, references and identity.
- `content-management-localization` covers locale variants and translation states.
- `content-management-migration` covers preserving statuses and history during a move.

## Review notes

- NIST SP 800-92 is from 2006. It is cited for structure, not as current technology advice.
- ATAG 2.0 is stable but references WCAG 2.0 because of its publication date. Do not treat it as the latest accessibility requirement.
- No CMS vendor documentation is cited as a standard. Platform-specific behavior belongs in the platform skill and must be verified against the deployed version.
- External skill content was not copied or bundled. No external skill is recommended for this capability.
