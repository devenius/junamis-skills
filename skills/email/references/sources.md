# Sources

## When to load this reference

Load when a statement about SPF, DKIM, DMARC, MTA-STS, TLS reporting, one-click unsubscribe or provider behavior needs a dated primary source, or when deciding whether a tool implements RFC 7489 or the 2026 DMARC standard.

## Dated register

| Source | Version / date | Used for | Retrieved |
|---|---|---|---|
| RFC 7208, *SPF* | April 2014, Standards Track | Envelope identity, qualifiers, lookup limit, `permerror`/`temperror` | 2026-12-08 |
| RFC 6376, *DKIM Signatures* | September 2011, STD 76 | `d=`, `s=`, canonicalization, key records, multiple signatures | 2026-12-08 |
| RFC 9989, *DMARC* | May 2026, Standards Track; obsoletes 7489 and 9091 | Alignment, policy discovery, `np`, `psd`, `t`, `pct` removal | 2026-12-08 |
| RFC 9990, *DMARC Aggregate Reporting* | May 2026, Standards Track | Aggregate report XML, `Report-ID`, duplicate delivery | 2026-12-08 |
| RFC 9991, *DMARC Failure Reporting* | May 2026, Standards Track | Failure reports, external destination verification, privacy | 2026-12-08 |
| RFC 8461, *MTA-STS* | September 2018, Standards Track | Policy discovery, modes, MX and certificate validation | 2026-12-08 |
| RFC 8460, *SMTP TLS Reporting* | September 2018, Standards Track | TLSRPT record, report schema, delivery retry | 2026-12-08 |
| RFC 8058, *One-Click Unsubscribe* | January 2017, Standards Track | `List-Unsubscribe` and `List-Unsubscribe-Post` | 2026-12-08 |
| RFC 5321, *SMTP* | October 2008, STD 10 | Envelope, relay, delivery and status semantics | 2026-12-08 |
| RFC 5322, *Internet Message Format* | October 2008, STD 3 | Header fields, folding and `Message-ID` | 2026-12-08 |
| OWASP, *Email Validation and Verification* | Living page | Canonicalization, enumeration, token and logging cautions | 2026-12-08 |
| OWASP, *XSS Prevention* | Living page | Contextual output encoding for HTML templates | 2026-12-08 |
| SendGrid, *Event Webhook Reference* | Page modified 2026-11-05 | Event taxonomy, `sg_event_id` dedupe, PII warning on custom fields | 2026-12-08 |
| Postmark, *Webhooks overview* | Living page | No HMAC signature; basic auth and IP allowlist; retry classes; 48-hour disable | 2026-12-08 |
| Resend, *Webhooks* | Living page | Event feeds, verification, replay | 2026-12-08 |
| Mailgun, *Tracking Unsubscribes* | Living page | Provider-managed unsubscribe and suppression | 2026-12-08 |

Provider documentation changes continuously. The provider rows describe the page at retrieval time; re-check before repeating a specific behavior.

## The 2026 DMARC transition

RFC 9989, 9990 and 9991 were published in May 2026 and replace RFC 7489. Practical consequences:

- Records still begin `v=DMARC1`.
- `pct` was removed. A record that relies on partial enforcement under RFC 7489 has no equivalent partial-rollout tag in RFC 9989.
- `np` expresses policy for non-existent subdomains; `sp` covers existing subdomains.
- `psd` identifies a public suffix domain and changes policy discovery.
- `t` expresses test mode; a receiver may report `policy_test_mode`.
- `p` is recommended but defaults to `none` when absent in an otherwise valid record.
- Policy discovery uses a tree walk, not only public-suffix-list organizational-domain lookup.
- Aggregate reports use the `urn:ietf:params:xml:ns:dmarc-2.0` namespace and a `discovery_method` element.

A receiver, provider or internal parser built for RFC 7489 may ignore the new tags. A parser built for RFC 9989 may reject or ignore `pct`. Discover which standard the tooling implements before changing a production policy, and never assume a provider's UI exposes every tag.

## Claim-to-source map

| Claim | Source |
|---|---|
| SPF evaluates the MAIL FROM or HELO identity and can return `none`, `neutral`, `pass`, `fail`, `softfail`, `temperror`, `permerror` | RFC 7208 §2.6 |
| SPF limits DNS-querying terms to 10 per evaluation | RFC 7208 §4.6.4 |
| DKIM signs selected headers and a body hash under a signing domain and selector | RFC 6376 §3.5 |
| Multiple DKIM signatures may exist; DMARC passes if any aligned signature verifies | RFC 6376 §4; RFC 9989 §4.4.1 |
| DMARC keys on the RFC5322.From domain and requires alignment with SPF or DKIM | RFC 9989 §1, §4.4 |
| Relaxed alignment compares organizational domains; strict alignment compares exact names | RFC 9989 §3.2.10 |
| DMARC aggregate reports have a unique `Report-ID`; resends reuse the filename | RFC 9990 §3.5 |
| Failure reports can contain message content and need privacy controls and rate limits | RFC 9991 §1, §7, §8.1 |
| MTA-STS uses a `_mta-sts` TXT record plus an HTTPS policy; `enforce` blocks non-compliant delivery | RFC 8461 §3, §5 |
| TLSRPT uses `_smtp._tls` and reports success and failure counts | RFC 8460 §3, §4 |
| One-click unsubscribe needs an HTTPS URI, the `List-Unsubscribe-Post` header and a DKIM signature covering both | RFC 8058 §3.1, §4 |
| Postmark does not sign webhooks with HMAC and recommends basic auth plus IP allowlisting | Postmark webhooks overview, accessed 2026-12-08 |
| SendGrid exposes `sg_event_id` for deduplication and warns against PII in categories/custom args | SendGrid Event Webhook Reference, accessed 2026-12-08 |

## Not verified here

- Any provider quota, price, throughput or inbox-placement rate.
- Any specific receiver's DMARC enforcement behavior.
- Any jurisdiction's consent, retention or unsubscribe requirements.
- Any claim that a message was sent, delivered or tested.

Use the provider's current contract and the compliance owner's decision for those questions.

## Sources

- RFC 7208, *SPF*, April 2014. https://www.rfc-editor.org/rfc/rfc7208.html — accessed 2026-12-08.
- RFC 6376, *DKIM*, September 2011. https://www.rfc-editor.org/rfc/rfc6376.html — accessed 2026-12-08.
- RFC 9989, *DMARC*, May 2026. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- RFC 9990, *DMARC Aggregate Reporting*, May 2026. https://www.rfc-editor.org/rfc/rfc9990.html — accessed 2026-12-08.
- RFC 9991, *DMARC Failure Reporting*, May 2026. https://www.rfc-editor.org/rfc/rfc9991.html — accessed 2026-12-08.
- RFC 8461, *MTA-STS*, September 2018. https://www.rfc-editor.org/rfc/rfc8461.html — accessed 2026-12-08.
- RFC 8460, *SMTP TLS Reporting*, September 2018. https://www.rfc-editor.org/rfc/rfc8460.html — accessed 2026-12-08.
- RFC 8058, *One-Click Unsubscribe*, January 2017. https://www.rfc-editor.org/rfc/rfc8058.html — accessed 2026-12-08.
- OWASP, *Email Validation and Verification Cheat Sheet*, living page. https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html — accessed 2026-12-08.
