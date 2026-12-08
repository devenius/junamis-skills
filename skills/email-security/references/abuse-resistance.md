# Abuse resistance

## When to load this reference

Load when threat-modelling the send path, responding to phishing or spoofing, designing signup and send-form controls, or testing tenant isolation. It does not cover template escaping mechanics or secret storage; those are separate references.

## Threat model

| Asset | Attacker goal | Entry point |
|---|---|---|
| Author domain | Send phishing as the brand | Weak SPF/DKIM/DMARC, lookalike domain, compromised account |
| Sender reputation | Burn the domain or block security mail | Complaint flood, purchased list, abusive tenant |
| Recipient trust | Make a fraudulent request look legitimate | Branded template, reply path, link domain |
| Tenant data | Read or send as another tenant | Shared template, cache, credential or event stream |
| Reset/verification flow | Take over an account | Token theft, replay, enumeration, open redirect |
| Send endpoint | Use the product as a spam relay | Unauthenticated or weakly limited send API |
| Event stream | Suppress or forge delivery state | Unauthenticated webhook, replay |

## Spoofing resistance

1. Publish SPF for every envelope domain and keep the include list accurate.
2. Sign with DKIM aligned to the visible `From` domain.
3. Publish DMARC and progress from monitoring to quarantine to reject only after the legitimate sender inventory is stable.
4. Read aggregate reports; they reveal shadow senders and misalignment.
5. Hold defensive registrations for likely lookalikes where the brand justifies the cost.
6. Monitor for display-name deception and cousin domains. DMARC does not stop either.

DMARC authenticates the domain, not the person and not the content. A message can pass DMARC and still be phishing if a legitimate account or a lookalike domain sent it.

## Phishing through your own sender

A compromised tenant, a user-controlled template or an open send API turns the product into a trusted phishing origin.

Controls:

- Fix the `From` identity per stream and per tenant; do not let arbitrary users set it.
- Review tenant-branded templates before first use and on material change.
- Rate-limit and monitor per-tenant send volume and recipient diversity.
- Detect sudden changes in link domains, attachment types or recipient domains.
- Provide a report-abuse path and a rapid tenant-disable switch.
- Keep an audit trail of admin changes to templates, domains and credentials.

## Enumeration

Email flows leak account existence through response text, status codes, timing and mail volume.

| Surface | Control |
|---|---|
| Login and reset request | Same response and comparable timing for existent and non-existent accounts |
| Signup | Do not reveal whether an address is already registered beyond the product's explicit policy |
| Verification resend | Rate-limit per address and per IP; do not confirm existence |
| Invite | Generic acceptance page; do not disclose the inviter's address book |
| Unsubscribe | Do not require login; do not reveal whether the address was subscribed beyond the necessary confirmation |

## Send-form and API abuse

- Require authentication for any endpoint that sends to an arbitrary recipient.
- Rate-limit per account, per IP and per recipient; use a token bucket or equivalent.
- Add CAPTCHA or proof-of-work only where the abuse pattern justifies the friction.
- Validate recipient domains and reject obvious internal or metadata targets if the product fetches URLs.
- Monitor for high fan-out, repetitive content, newly created accounts and disposable domains.
- Separate "send to self" test endpoints from production send endpoints.
- Never let a user-supplied URL be fetched by the server without SSRF controls.

## Tenant isolation

| Layer | Isolation question |
|---|---|
| Domain | Shared domain, per-tenant subdomain or custom domain? |
| Identity | Can tenant A set tenant B's `From` or display name? |
| Template | Is template lookup scoped by tenant, or by a global id? |
| Suppression | Does a suppression in tenant A affect tenant B? |
| Credential | Is one provider key shared across tenants? |
| Event | Can tenant A read tenant B's delivery or complaint events? |
| Cache | Is a rendered message or preference cached under a key that omits tenant? |
| Analytics | Does a shared tracking domain or property mix tenant data? |

Test with two real tenants in a non-production environment: attempt to render, send as, read events for and suppress the other tenant. A 404 is acceptable; a successful cross-tenant read is not.

## Incident inputs

Preserve before cleaning:

- the message headers and the provider message id;
- the template version and tenant;
- the authentication results;
- the sending credential or account used;
- the recipient cohort and volume;
- the time window and the admin changes around it.

Do not forward the suspected phishing message to a shared mailbox without warning; do not execute its links or attachments.

## Review checklist

- [ ] SPF, DKIM and DMARC cover every stream and tenant domain.
- [ ] DMARC enforcement is based on observed legitimate senders, with a rollback record.
- [ ] `From` and display name are server-controlled.
- [ ] Send endpoints require authentication and are rate-limited.
- [ ] Enumeration behavior is consistent across existent and non-existent accounts.
- [ ] Tenant isolation is tested at template, identity, suppression, credential and event layers.
- [ ] A tenant can be disabled quickly and an audit trail exists.
- [ ] A report-abuse path is published and monitored.
- [ ] Lookalike and display-name risk is documented as residual, not claimed solved.

## Sources

- RFC 9989, *DMARC*, May 2026 — exact-domain spoofing resistance and explicit limits. https://www.rfc-editor.org/rfc/rfc9989.html — accessed 2026-12-08.
- RFC 7208, *SPF*, April 2014 — envelope authorization. https://www.rfc-editor.org/rfc/rfc7208.html — accessed 2026-12-08.
- RFC 6376, *DKIM*, September 2011 — domain-level signature. https://www.rfc-editor.org/rfc/rfc6376.html — accessed 2026-12-08.
- OWASP, *Email Validation and Verification in Identity Systems Cheat Sheet*, living page — enumeration, verification, reset and logging. https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Server-Side Request Forgery Prevention Cheat Sheet*, living page — URL fetch and redirect controls. https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Multi Tenant Security Cheat Sheet*, living page — tenant isolation patterns. https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html — accessed 2026-12-08.
