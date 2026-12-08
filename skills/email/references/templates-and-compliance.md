# Templates and compliance boundaries

## When to load this reference

Load when deciding where a template lives, who may edit it, how it is versioned and localized, or which unsubscribe, consent, retention and data-minimization controls the email program must implement. Legal interpretation belongs to the compliance owner.

## Template ownership

| Model | Fits | Strengths | Risks |
|---|---|---|---|
| Application-owned templates in version control | Security, transactional, anything with links or tokens | Review, tests, diff, rollback, one source of truth | Deploy required for copy changes; localization tooling must exist |
| Provider-hosted templates managed by API | Transactional at moderate scale | Fast render, provider preview, API versioning | Dashboard edits bypass review; export may be incomplete |
| Provider-hosted templates edited in a UI | Marketing, campaign creative | Marketer autonomy, scheduling and segmentation | Production drift, weak review, inconsistent branding |
| Marketing platform | Campaigns, newsletters, lifecycle journeys | List management, segmentation, frequency, unsubscribe | Not a transactional delivery path; contact data leaves the app |
| Embedded in code as strings | Tiny prototypes only | No extra system | No review of rendered output, escaping bugs, painful localization |

The rule: one authoritative source per template. Mirrors are generated, not hand-edited.

## Template contract

For each template record:

- id, purpose and owning stream;
- source location and version control reference;
- variables with type, required/optional, default and escape context;
- subject, preheader, plain-text alternative and HTML body;
- locale variants and fallback locale;
- links, tokens and tracking policy;
- attachment policy;
- test fixtures and rendered snapshots;
- approval owner and change process;
- rollback version.

A template without a plain-text alternative and a rendered test is not production-ready.

## Rendering rules

1. Escape by context: HTML body, attribute, URL component, plain text, header value and JSON each need different handling.
2. Never interpolate user HTML into a template unless a reviewed sanitizer and an explicit product decision allow it.
3. Build URLs with a URL builder, not string concatenation; encode query values; forbid `javascript:` and `data:` schemes.
4. Fail closed when a required variable is missing: block the send and alert, rather than shipping a broken reset link.
5. Keep logic out of templates. Precompute derived values in code so they can be tested.
6. Render each locale and each supported client shape in a snapshot test.
7. Do not include secrets, full account numbers, internal hostnames or stack traces in template output.

## Localization

| Concern | Rule |
|---|---|
| Locale resolution | Use the recipient preference, then account locale, then a declared fallback; record which was used |
| Directionality | Support right-to-left layout in the template, not by reversing strings |
| Pluralization | Use the platform's plural rules; do not concatenate a number and a noun |
| Dates, currency, names | Format in the application with the recipient locale and time zone |
| Translation workflow | Version source strings; freeze translations per release; mark machine translation if used |
| Fallback | A missing translation must not produce an empty body or a mixed-language security message |

## Compliance controls the system must provide

These are technical controls, not legal conclusions. The compliance owner decides which laws apply and what basis is valid.

| Control | Minimum implementation |
|---|---|
| Consent record | Store basis, source, timestamp, scope and evidence per recipient or list |
| Unsubscribe | A working path in every marketing message; one-click where the mailbox ecosystem expects it; no login wall for the basic action |
| Preference center | Per-category choices, not only all-or-nothing, where the product supports categories |
| Suppression | One authoritative list per tenant/stream; checked before enqueue; never silently overridden by a campaign import |
| Transactional boundary | Do not add promotional content to security or transactional mail merely to avoid consent rules |
| Retention | Define what message content, events and recipient data are kept, where, and for how long |
| Deletion | Propagate erasure requests to the provider, suppression list and analytics where legally required and technically possible |
| Residency | Keep content and metadata in the approved region; verify subprocessors |
| Records | Keep consent and unsubscribe evidence long enough to defend a complaint, then delete it |

RFC 8058 one-click requires an HTTPS `List-Unsubscribe` URI, a `List-Unsubscribe-Post: List-Unsubscribe=One-Click` header, and a valid DKIM signature covering both headers. The POST carries no cookies or authorization context; the URI must contain an opaque, hard-to-forge identifier.

## Suppression and consent are different

- Consent is the permission to send a class of mail.
- Suppression is the operational "do not send" state.
- A recipient may withdraw consent but remain eligible for security mail.
- A hard bounce suppresses the address for deliverability reasons regardless of consent.
- A complaint usually suppresses marketing and may suppress all non-essential streams; security mail policy is a product and legal decision.
- A re-subscription must be an explicit, recorded action, not an import side effect.

## Review checklist

- [ ] Every template has one authoritative source and an owner.
- [ ] Variables are typed, escaped by context and fail closed.
- [ ] Plain-text alternative and locale fallback exist.
- [ ] Links are absolute, HTTPS where appropriate and built with an encoder.
- [ ] Token-bearing links are not logged or cached in shared analytics.
- [ ] Unsubscribe works without authentication for the basic action and is honored everywhere.
- [ ] Suppression is checked at send time and cannot be bypassed by a list import.
- [ ] Retention and deletion are defined for content, events and recipient data.
- [ ] Legal questions are assigned to the compliance owner, not answered by engineering guesswork.

## Sources

- RFC 8058, *Signaling One-Click Functionality for List Email Headers*, January 2017 — header and DKIM requirements, POST semantics. https://www.rfc-editor.org/rfc/rfc8058.html — accessed 2026-12-08.
- RFC 2369, *The Use of URLs as Meta-Syntax for Core Mail List Commands*, July 1998 — `List-*` header family. https://www.rfc-editor.org/rfc/rfc2369.html — accessed 2026-12-08.
- RFC 5322, *Internet Message Format*, October 2008 — header fields and folding. https://www.rfc-editor.org/rfc/rfc5322.html — accessed 2026-12-08.
- OWASP, *Email Validation and Verification in Identity Systems Cheat Sheet*, living page — token, enumeration and logging guidance. https://cheatsheetseries.owasp.org/cheatsheets/Email_Validation_and_Verification_Cheat_Sheet.html — accessed 2026-12-08.
- OWASP, *Cross Site Scripting Prevention Cheat Sheet*, living page — output encoding by context for HTML templates. https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html — accessed 2026-12-08.
- Mailgun, *Tracking Unsubscribes*, living page — provider-side unsubscribe and suppression example. https://documentation.mailgun.com/docs/mailgun/user-manual/tracking-messages/ — accessed 2026-12-08.
