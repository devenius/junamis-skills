# Authentication and DNS

## When to load this reference

Load when mail fails authentication, when a sender domain or provider is added, when DKIM keys or DMARC policy must change, or when MTA-STS and TLS reporting are in scope. DNS edits are performed by the domain owner; this reference describes what to inspect and what a correct change must achieve.

## The three layers

| Layer | Authenticates | Lives in | Fails when |
|---|---|---|---|
| SPF | The envelope sender / sending host | TXT record on the envelope domain | Too many lookups, missing provider, wrong domain, forwarding |
| DKIM | A domain's cryptographic signature over headers and body | `selector._domainkey.domain` TXT plus a signature header | Key mismatch, body rewritten, selector missing, weak or revoked key |
| DMARC | Alignment of the visible `From` domain with SPF or DKIM | `_dmarc.domain` TXT | No aligned pass, policy too strict, unmanaged sender |

SPF and DKIM authenticate domains, not people. DMARC reports whether the domain in the `From` header was authorized; it does not prove the content is safe.

## SPF

A record begins `v=spf1` and is published as a single TXT record. Mechanisms are evaluated left to right; the qualifier sets the result.

| Qualifier | Result | Typical use |
|---|---|---|
| `+` (default) | pass | Authorized sender |
| `-` | fail | Explicit denial at the end |
| `~` | softfail | Transitional, weaker denial |
| `?` | neutral | No assertion |

Rules that matter in review:

- A domain must not publish more than one record that evaluates as SPF; multiple records produce `permerror`.
- `include`, `a`, `mx`, `ptr`, `exists` and `redirect` consume the RFC 7208 lookup budget (10 terms). Exceeding it produces `permerror`.
- `ptr` is not recommended by the RFC.
- Include the provider's documented sending infrastructure, and remove it when the provider is retired.
- SPF checks the envelope domain. A forwarded message commonly fails SPF even when the visible sender is legitimate; that is why DKIM alignment matters.
- The record should terminate explicitly with `-all` or a documented redirect. An implicit `?all` is a weak default.
- Record size and DNS response size matter; keep the record compact.

Inspect, do not edit:

```bash
dig +short TXT example.com
dig +short TXT _dmarc.example.com
dig +short TXT selector._domainkey.example.com
```

Replace `example.com` and the selector with the detected values. A read-only query is safe; a zone change is not.

## DKIM

A signature header carries `v=1`, `a=` algorithm, `b=` signature, `bh=` body hash, `d=` signing domain, `s=` selector, `h=` signed headers and `c=` canonicalization. The public key is published at `<selector>._domainkey.<domain>`.

Review points:

- The signing domain must align with the `From` domain, or DMARC must be able to pass through SPF alignment.
- Relaxed canonicalization tolerates common whitespace changes; simple canonicalization does not. Forwarders and mailing lists can break either if they modify signed content.
- The `h=` list must include the headers that matter for the message, including `From`, `Subject`, `Date` and any `List-*` headers used for unsubscribe.
- Do not use the `l=` body-length tag to sign only part of the body; it weakens integrity.
- Rotate by publishing a new selector, signing with it, keeping the old public key for the in-flight window, then removing the old selector. Do not reuse a selector for a new key.
- Key size and algorithm are provider- and policy-dependent. RFC 6376 requires at least 1024-bit RSA for long-lived keys; current practice often uses larger keys. Verify what the signer emits rather than assuming.
- A DKIM pass from an unaligned domain does not satisfy DMARC.

## DMARC

DMARC is published at `_dmarc.<domain>`. The record must begin with `v=DMARC1`. The 2026 standard is RFC 9989, with RFC 9990 for aggregate reports and RFC 9991 for failure reports; RFC 7489 is obsoleted.

| Tag | Meaning | Notes |
|---|---|---|
| `p` | Policy for the domain: `none`, `quarantine`, `reject` | Recommended; defaults to `none` when absent under RFC 9989 |
| `sp` | Policy for existing subdomains | Inherits `p` when absent |
| `np` | Policy for non-existent subdomains | Added in RFC 9989 |
| `adkim` | DKIM alignment: `r` relaxed or `s` strict | Default `r` |
| `aspf` | SPF alignment: `r` relaxed or `s` strict | Default `r` |
| `fo` | Failure-report options | Only meaningful with `ruf` |
| `ruf` | Failure-report URIs | Can expose message content; privacy-sensitive |
| `rua` | Aggregate-report URIs | Primary monitoring path |
| `pct` | Partial enforcement percentage | Removed in RFC 9989; ignored by new tooling |
| `t` | Test mode | Added in RFC 9989; receivers may report `policy_test_mode` |
| `psd` | Public suffix domain flag | Added in RFC 9989; affects discovery |

Alignment:

| Mode | SPF | DKIM |
|---|---|---|
| Relaxed | Same organizational domain as `From` | Same organizational domain as `From` |
| Strict | Exact domain match | Exact domain match |

A message passes DMARC when at least one SPF or DKIM result is both `pass` and aligned. A valid signature from a third party is not enough.

Policy progression:

1. Publish `p=none` with `rua` and collect aggregate reports long enough to enumerate every legitimate sender.
2. Fix SPF includes, DKIM alignment and third-party senders.
3. Move to `quarantine`, watch reports and support volume.
4. Move to `reject` only when the sender inventory is stable and rollback is written down.
5. Keep the previous record and its TTL; DNS propagation means a change is not instantaneous.

Do not promise that `p=reject` stops all phishing. DMARC does not address lookalike domains or display-name deception.

## MTA-STS and TLS reporting

MTA-STS lets a receiving domain publish a policy that senders should use authenticated TLS. It uses a `_mta-sts` TXT record and an HTTPS policy at `https://mta-sts.<domain>/.well-known/mta-sts.txt`. Modes are `enforce`, `testing` and `none`; `enforce` tells senders not to deliver to MX hosts that fail validation.

TLS reporting (TLSRPT) publishes `_smtp._tls.<domain>` with a `rua` destination and reports success and failure counts. It is how a domain sees downgrade or certificate problems.

These are receiver-side transport controls. A sender integrating a provider should discover whether the recipient domain publishes them; the provider usually handles the outbound TLS policy. Do not conflate MTA-STS with DMARC: one protects transport to the mailbox provider, the other protects the author domain.

## Review output

| Artifact | Content |
|---|---|
| Domain table | Domain, purpose, SPF, DKIM selector, DMARC policy, MTA-STS/TLSRPT |
| Sender inventory | Every system that sends as the domain, with owner |
| Alignment result | Which identifier aligns for each stream |
| Change plan | Exact record, reason, rollback, TTL and approver |
| Evidence | Read-only query output and, if a send was allowed, authentication results |
| Unknowns | Tools or receivers whose RFC generation is unconfirmed |

## Sources

- RFC 7208, *SPF*, April 2014 — record syntax, qualifiers, multiple-record and lookup rules. https://www.rfc-editor.org/rfc/rfc7208.html — accessed 2026-12-08.
- RFC 6376, *DKIM Signatures*, September 2011 — signature tags, canonicalization, selector and key rules. https://www.rfc-editor.org/rfc/rfc6376.html — accessed 2026-12-08.
- RFC 9989, *DMARC*, May 2026 — tags, alignment and policy discovery. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- RFC 9990, *DMARC Aggregate Reporting*, May 2026. https://www.rfc-editor.org/rfc/rfc9990.html — accessed 2026-12-08.
- RFC 9991, *DMARC Failure Reporting*, May 2026. https://www.rfc-editor.org/rfc/rfc9991.html — accessed 2026-12-08.
- RFC 8461, *MTA-STS*, September 2018 — policy record, HTTPS body and modes. https://www.rfc-editor.org/rfc/rfc8461.html — accessed 2026-12-08.
- RFC 8460, *SMTP TLS Reporting*, September 2018 — `_smtp._tls` and report schema. https://www.rfc-editor.org/rfc/rfc8460.html — accessed 2026-12-08.
