# Sources

## When to load this reference

Load when checking a security claim about email authentication, header syntax, tokens, unsubscribe, provider event data or OWASP guidance. It is the dated register for this skill.

## Dated register

| Source | Version / date | Claims supported | Retrieved |
|---|---|---|---|
| RFC 7208, *SPF* | April 2014, Standards Track | Envelope authorization; SPF does not authenticate the visible author | 2026-12-08 |
| RFC 6376, *DKIM Signatures* | September 2011, STD 76 | Signed headers, body hash, `l=` risk, selector model | 2026-12-08 |
| RFC 9989, *DMARC* | May 2026, Standards Track | Exact-domain spoofing resistance, alignment, and explicit limits | 2026-12-08 |
| RFC 9990, *DMARC Aggregate Reporting* | May 2026, Standards Track | Aggregate report identifiers and handling | 2026-12-08 |
| RFC 9991, *DMARC Failure Reporting* | May 2026, Standards Track | Failure reports may contain PII; rate limiting and redaction | 2026-12-08 |
| RFC 8058, *One-Click Unsubscribe* | January 2017, Standards Track | HTTPS URI, `List-Unsubscribe-Post`, DKIM coverage, no cookies | 2026-12-08 |
| RFC 5322, *Internet Message Format* | October 2008, STD 3 | Header field syntax; injection breaks the grammar | 2026-12-08 |
| RFC 2047, *MIME Header Extensions* | November 1996 | Encoded words for non-ASCII header text | 2026-12-08 |
| RFC 3986, *URI Generic Syntax* | January 2005 | Components, percent-encoding and authority parsing | 2026-12-08 |
| OWASP, *Email Validation and Verification* | Living page | Canonicalization, verification, reset, enumeration, logging | 2026-12-08 |
| OWASP, *XSS Prevention* | Living page | Contextual output encoding | 2026-12-08 |
| OWASP, *Injection Prevention* | Living page | Data/command separation | 2026-12-08 |
| OWASP, *Unvalidated Redirects and Forwards* | Living page | Redirect allowlists | 2026-12-08 |
| OWASP, *File Upload* | Living page | Attachment type, name and storage controls | 2026-12-08 |
| OWASP, *Secrets Management* | Living page | Secret lifecycle and leak response | 2026-12-08 |
| OWASP, *Logging* | Living page | Values that must not enter logs | 2026-12-08 |
| OWASP, *Multi Tenant Security* | Living page | Tenant isolation | 2026-12-08 |
| NIST, *SP 800-63B-4* | 2024 | Authentication and recovery guidance | 2026-12-08 |
| SendGrid, *Event Webhook Reference* | Modified 2026-11-05 | PII warning for categories and custom arguments | 2026-12-08 |
| Postmark, *Webhooks overview* | Living page | No HMAC signature; basic auth plus IP allowlist | 2026-12-08 |

## What each source does not prove

- SPF, DKIM and DMARC authenticate domains, not people or content. A DMARC pass is not a safety verdict.
- RFC 9989 explicitly leaves lookalike domains and display-name deception out of scope.
- RFC 8058 defines the unsubscribe signal, not the legal sufficiency of the consent basis.
- OWASP guidance describes controls, not a guarantee that a specific template engine or email client implements them.
- Provider pages describe that provider at retrieval time, not a universal webhook model.

## Version notes

- DMARC: RFC 9989/9990/9991 (May 2026) replace RFC 7489. `pct` is removed; `np`, `psd` and `t` are added; discovery uses a tree walk. A tool built for the older standard may not parse the newer tags.
- Provider webhook security is not standardized. Postmark documents no HMAC support and recommends basic authentication plus IP allowlisting; SendGrid and Resend document verification features. Always read the detected provider.
- Email clients and providers rewrite HTML and may strip scripts, forms and some CSS. Server-side sanitization is still required; client behavior is not a security boundary.

## Not verified here

- Any claim that a specific payload was blocked or a specific tenant test passed.
- Any legal conclusion about consent, retention or deletion.
- Any provider quota, retention period or inbox-placement result.
- Any claim that a secret was rotated or a message was sent.

Mark these `unverified` and name the evidence required.

## Sources

- RFC 7208, *SPF*, April 2014. https://www.rfc-editor.org/rfc/rfc7208.html — accessed 2026-12-08.
- RFC 6376, *DKIM*, September 2011. https://www.rfc-editor.org/rfc/rfc6376.html — accessed 2026-12-08.
- RFC 9989, *DMARC*, May 2026. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- RFC 9991, *DMARC Failure Reporting*, May 2026. https://www.rfc-editor.org/rfc/rfc9991.html — accessed 2026-12-08.
- RFC 8058, *One-Click Unsubscribe*, January 2017. https://www.rfc-editor.org/rfc/rfc8058.html — accessed 2026-12-08.
- RFC 5322, *Internet Message Format*, October 2008. https://www.rfc-editor.org/rfc/rfc5322.html — accessed 2026-12-08.
- OWASP, *Email Validation and Verification Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Secrets Management Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-08.
