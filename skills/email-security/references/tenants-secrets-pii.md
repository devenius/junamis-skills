# Tenants, secrets and PII

## When to load this reference

Load when designing multi-tenant sending, reset/verification tokens, provider and signing secrets, log redaction, retention, or the technical enforcement of consent and unsubscribe. Legal interpretation belongs to the compliance owner.

## Tenant model

| Model | Identity | Isolation | Trade-off |
|---|---|---|---|
| Shared domain, shared sender | `no-reply@product.example` | Logical only; template and data scoping must be perfect | Simplest DNS; one tenant can damage shared reputation |
| Shared domain, tenant display name | Fixed address, validated tenant name | Template and data scoping | Branding without DNS; display-name abuse risk |
| Per-tenant subdomain | `tenant.product.example` | Separate DKIM selector, suppression, reputation | More DNS and certificate operations |
| Tenant custom domain | Tenant-owned domain | Strong brand and reputation separation | Verification, DNS coordination and support burden |

Whatever the model, scope the lookup by tenant before selecting a template, identity, suppression list or credential. A global template id plus a tenant parameter is safe only if the query enforces the tenant.

## Token and link security

| Property | Requirement |
|---|---|
| Generation | CSPRNG from a vetted library; sufficient entropy for the lifetime |
| Storage | Hash at rest; compare in constant time |
| Purpose | Bound to the exact action (reset, verify, invite, unsubscribe) |
| Subject | Bound to the account and, where relevant, tenant |
| Lifetime | Short, explicit, appropriate to the flow |
| Use | Single use; atomic redemption |
| Invalidation | On use, expiry, password change, email change, account disable |
| Transport | HTTPS link; no token in referrer to third parties |
| Logging | Never log the raw token or the full URL |
| Rate limit | Redemption and resend are both limited |
| Enumeration | Request flow does not reveal whether the account exists |

A reset link that remains valid after a password change is a second takeover path. A token that is logged in an APM trace is a credential leak.

## Secrets in the email path

| Secret | Consumer | Required control |
|---|---|---|
| Provider API key | Application or worker | Managed store, send-only scope, per environment, rotation |
| SMTP credential | Legacy sender | TLS, restricted network, rotation, no shared account |
| DKIM private key | Signer or provider | HSM/KMS or managed store, selector rotation, no export to app logs |
| Webhook signing secret | Event consumer | Per endpoint, overlap rotation, constant-time verify |
| Unsubscribe signing key | Link builder and redemption service | Rotation with overlap; old links remain valid for the intended window |
| Tenant OAuth token | Tenant-connected mailbox | Per-tenant store, narrow scope, revocation path |

Rules:

- Never put a secret in a template, a subject, a URL, a client bundle, a source map or an analytics tag.
- Redact at the emitter: logs, traces, error payloads, metrics labels, support bundles and CI output.
- Do not print a secret while debugging. Record the name and location only.
- A secret pasted into a ticket, chat or prompt is disclosed; revoke first, then clean.
- Scope webhook secrets per endpoint so one leak does not forge every tenant's events.

## PII inventory

| Data | Where it appears | Minimization |
|---|---|---|
| Recipient address | To header, provider metadata, events, logs | Mask in broad logs; retain full only where needed |
| Display name | Header, template, CRM | Collect only if the product uses it |
| Message content | Body, provider storage, archives | Do not log; set retention; avoid unnecessary copies |
| Reset/verification token | Link, logs, referrer | Never log; hash at rest |
| IP address | Provider events, opens/clicks | Treat as personal data where law requires; retain minimally |
| User agent | Open/click events | Aggregate or drop unless needed |
| Tenant identifiers | Events, analytics | Restrict cross-tenant access |
| Complaint/failure report content | Mailbox, ticketing | Restrict; failure reports can contain full messages |

## Retention and deletion

1. Define a retention class per data type: message content, event metadata, suppression evidence, audit log, support ticket.
2. Set a deletion date, not "forever".
3. Propagate deletion to the provider, backup, analytics and support tool where required and technically possible.
4. Keep suppression evidence long enough to honor the opt-out, then minimize it to what is needed.
5. Do not retain full message bodies merely because storage is cheap.
6. Record what could not be deleted and why.

## Consent enforcement

| Control | Implementation |
|---|---|
| Basis record | Store source, timestamp, scope and evidence per recipient or list |
| Preference center | Per-category choices where the product supports them |
| Unsubscribe | Works without login for the basic action; one-click where expected |
| Suppression | Checked at enqueue and before submit; imports cannot bypass |
| Transactional boundary | Do not add promotion to security mail to avoid consent rules |
| Re-subscription | Explicit, recorded, scoped; never an import side effect |
| Complaint | Suppress the applicable stream and review the content |
| Audit | Who changed consent or suppression, when and why |

RFC 8058 one-click needs an HTTPS `List-Unsubscribe` URI, `List-Unsubscribe-Post: List-Unsubscribe=One-Click`, and a DKIM signature covering both headers. The POST carries no cookies or authorization context, so the URI must contain an opaque, hard-to-forge identifier.

## Tenant test matrix

| Test | Expected |
|---|---|
| Render tenant B template with tenant A context | Rejected or scoped to A; never B's content |
| Send as tenant B from tenant A session | Rejected |
| Read tenant B events | Denied |
| Import a list that clears tenant A suppression | Import cannot bypass |
| Use tenant A unsubscribe token on tenant B | Rejected |
| Cache a rendered message under a key without tenant | Test proves the key includes tenant |
| Rotate a shared webhook secret | All tenants verified; old secret denied after overlap |

## Sources

- RFC 8058, *One-Click Unsubscribe*, January 2017 — header, DKIM and opaque identifier rules. https://www.rfc-editor.org/rfc/rfc8058.html — accessed 2026-12-08.
- RFC 9991, *DMARC Failure Reporting*, May 2026 — failure reports may contain PII. https://www.rfc-editor.org/rfc/rfc9991.html — accessed 2026-12-08.
- OWASP, *Email Validation and Verification in Identity Systems Cheat Sheet*, living page — token, reset, enumeration and logging controls. https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Secrets Management Cheat Sheet*, living page — storage, rotation and revocation. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Logging Cheat Sheet*, living page — data that must not enter logs. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Multi Tenant Security Cheat Sheet*, living page — tenant isolation. https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html — accessed 2026-12-08.
- NIST, *SP 800-63B-4, Digital Identity Guidelines: Authentication and Lifecycle Management*, 2024 — authenticator and recovery considerations. https://pages.nist.gov/800-63-4/sp800-63b.html — accessed 2026-12-08.
