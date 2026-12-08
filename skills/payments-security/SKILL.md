---
name: payments-security
description: "Keep card data out of your systems and the remaining payment surface trustworthy. Use when deciding PCI scope, choosing hosted fields or tokenization, separating test and live keys, storing gateway secrets, handling client versus server trust, adding fraud signals or 3D Secure/SCA, or redacting payment data from logs, traces and support tooling. Covers scope minimization, key handling and the evidence a payment security review should produce."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: payments
  category: product-integrations
  kind: capability
---

# Payment security

## Purpose and activation

Minimize where card data and payment secrets live, prove the trust boundary between browser, server and gateway, and keep payment evidence out of logs. The deliverable is a scope statement, a key and token inventory, a verified client/server boundary, and redaction with test evidence, not a checklist recited from a standard.

Activate when:

- card details might touch your frontend, backend, database, queue or logs;
- a payment form is custom-built rather than hosted fields or a hosted page;
- test and live keys, webhook secrets or customer tokens are stored or shared;
- a client can change an amount, status or customer reference;
- fraud rules, risk signals or 3D Secure/SCA behavior are being added or reviewed;
- logs, traces, error trackers or support tools may capture card data, tokens or keys;
- someone asks what PCI scope the project has or whether it can "just store the card".

The task belongs here when the question is **what payment data exists, where it is allowed to exist, and who is trusted**. It does not belong here when the question is which gateway to use, the checkout state machine, subscription logic or webhook delivery mechanics.

## When not to use

- **Provider choice, adapter design, fees or settlement.** Use `payments-providers`.
- **Intent and checkout state machine, pricing integrity as a flow.** Use `payments-checkout`; this skill covers the trust boundary and the data around it.
- **Subscriptions, invoices, dunning and refund policy.** Use `payments-billing`.
- **Webhook signature verification, replay and reconciliation.** Use `payments-webhooks`.
- **General credential lifecycle outside payments.** Use `security-secrets`.
- **Authentication, sessions and authorization policy.** Use `authentication`, `authentication-sessions` and `authentication-authorization`.
- **A confirmed breach or active fraud.** Use `reliability-incident-response` and `security-auditing`; this skill helps contain and design controls.
- **A formal PCI assessment, SAQ selection decision or legal conclusion.** The acquirer, QSA and compliance owner decide; this skill produces engineering evidence.

## Project discovery

Never print a key, token or card value while discovering. Record names, locations, types and consumers.

| Area | Evidence to collect |
|---|---|
| Card flow | Hosted page, embedded iframe, hosted fields, mobile SDK, or a raw card form; which origin serves each input. |
| Scope | Systems that store, process or transmit account data; redirect or iframe mechanism; scripts loaded on the payment page. |
| Tokens | Provider token or payment-method IDs stored, where, and whether they are reusable or single-use. |
| Keys | Publishable, secret, restricted, webhook signing and encryption keys; test versus live; who can read each. |
| Secrets | Store, injection path, rotation policy, last rotation, and whether any key is in code, env files, images or CI logs. |
| Trust boundary | What the client may send; what the server recomputes; which fields are server-owned. |
| SCA and 3DS | Regions served, authentication flow, exemption handling, off-session rules, and the liability outcome. |
| Fraud | Provider risk tools, your own rules, velocity limits, blocklists, manual review queue and dispute feedback. |
| Logging | Logger, APM, error tracker, analytics, support bundle, body capture, header capture and retention. |
| Environments | Sandbox and live separation; who has live access; break-glass path. |
| Acceptance | A scope diagram, a canary test proving redaction, a client-tamper test and a mode-mismatch test. |

If you cannot establish whether card data reaches a component, treat it as in scope until proven otherwise.

## Workflow

1. **Draw the data flow.** Label every hop of card data and every token: browser, your server, gateway, database, queue, logs, vendors. Mark which are in scope.
2. **Minimize scope first.** Prefer the gateway's hosted page, embedded payment form or mobile SDK so card data goes from the customer to the provider and never to your server. This is the largest single scope reduction.
3. **Tokenize.** Store the provider's token or payment-method ID, not card data. Decide if tokens are reusable, and protect their storage and use.
4. **Classify and handle keys.** Publishable key may be client-side. Secret, restricted and webhook keys are server-only. Use one key per consumer, environment and mode; store in a managed secret store. See [secrets and keys](references/secrets-and-keys.md).
5. **Enforce the trust boundary.** The server owns amount, currency, customer, order and status. The client supplies only a method and a token. Validate and recompute every server-owned field.
6. **Handle SCA and 3DS.** Design the flow so authentication can be requested and completed, including off-session and exemption cases. Do not treat a successful redirect as proof of payment; read the intent status.
7. **Add fraud signals deliberately.** Use provider risk tools and your own velocity, amount and geography rules; route high-risk payments to review rather than silently blocking. Measure false positives.
8. **Redact at the emitter.** Card number, CVC, expiry, full tokens, keys, signatures and raw provider payloads must not reach logs, traces, metrics, analytics, error trackers or support bundles. Test with a canary.
9. **Separate modes and environments.** Distinct keys, webhook secrets and storage for sandbox and live; assert at startup.
10. **Verify.** Run the client-tamper, mode-mismatch, redaction-canary and 3DS success/failure tests. Record what the sandbox cannot prove.
11. **Report.** State the scope, what was minimized, what remains in scope and why, key handling, redaction coverage, tests actually run, and residual risk.

## Correctness and security

- **Scope is a property of architecture, not intent.** If card data can reach your server, it is in scope even if you "don't store it".
- **SAQ A is conditional.** PCI SSC states that for e-commerce SAQ A, all elements of the payment page delivered to the browser must originate only and directly from a PCI DSS compliant third-party service provider or payment processor, with no element from the merchant's website, and all other eligibility criteria must be met. An inline iframe or redirect has different implications; confirm with the acquirer.
- **Tokenization is not declassification.** A reusable token can initiate charges; treat it as a sensitive credential with its own access control.
- **Client input is hostile.** Never accept price, currency, customer ID, status or "already paid" from the client.
- **Key separation.** Test keys must never authorize a live request, and a publishable key must never be treated as a secret.
- **Webhook authenticity.** Payment state changes come from signed provider events or authenticated API reads, not from an unsigned callback or redirect.
- **SCA is regional and issuer-driven.** Authentication can be frictionless, challenged or exempt; a decline is not always a fraud signal. Keep the liability-shift evidence from the provider.
- **Fraud controls are a tradeoff.** Blocking more reduces fraud but loses good customers. Record the rule, the data it uses, and the false-positive rate.
- **Least data and least retention.** Do not store what you do not need; set retention for payment metadata, dispute evidence and audit logs.
- **Version-dependent.** Provider token formats, key prefixes, SAQ criteria and SCA rules change. Verify against the detected provider and current PCI SSC guidance.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Card form on your origin | Card numbers reach your server or JS | Replace with hosted fields or hosted page; stop collecting; assess scope |
| Card data in logs | Numbers, CVC or full tokens in logs, traces or error reports | Rotate anything exposed, purge stores, redact at the emitter, canary-test |
| Secret key in client bundle | `sk_` or restricted key shipped to browser | Treat as compromised, rotate, move the call server-side, rebuild and purge artifacts |
| Test/live key mix | Real charge during testing or failed live payment | Separate keys and secrets; assert mode at startup; reconcile affected records |
| Client-trusted price | Manipulated amount or currency | Recompute server-side from a product/price ID; reject mismatch |
| Token over-exposure | Token usable by any service or client | Scope access, encrypt at rest, restrict use, audit |
| Missing 3DS handling | Payments stuck in `requires_action` | Handle the next action, then re-read status; support off-session rules |
| Blind fraud block | Good customers declined with no visibility | Add review queue, reason codes and false-positive measurement |
| Unverified webhook | Forged event fulfills an order | Verify signature on the raw body before acting; see `payments-webhooks` |
| Stale scope diagram | New vendor or script quietly added | Re-derive scope from the deployed architecture, not the old document |

If a live key or card dataset is exposed: revoke or rotate first, preserve non-secret evidence, check access logs, notify the owner, and only then clean repositories and artifacts. Do not repeat the value, and do not test it against a live service.

## Verification and completion criteria

Run the project's checks and distinguish **passed**, **failed** and **not run**:

- **Scope diagram:** every component that handles card data or tokens is labeled in or out, with the mechanism that justifies "out".
- **Client-tamper test:** changing amount, currency, customer or status in the request is rejected by the server.
- **Mode test:** a sandbox key cannot reach live resources, and production startup fails with a test key.
- **Redaction canary:** a synthetic card-like value placed in the payment path is absent from logs, traces, errors, metrics, analytics and support exports.
- **Bundle scan:** the built client assets contain no secret or restricted key.
- **Token access:** only the intended service and role can read and use stored tokens.
- **3DS/SCA:** an authentication challenge completes, and a failed authentication does not produce a paid order.
- **Webhook trust:** an unsigned or wrongly signed event cannot change payment state.
- **Retention:** payment metadata and evidence have a documented retention period.

Complete when card data is architecturally out of your systems or explicitly scoped and justified; keys are separated, server-side and rotable; the client trust boundary is tested; redaction is canary-proven; SCA and fraud behavior are observable; and the remaining PCI scope is written down with the evidence. A statement that "we use Stripe, so we're compliant" is not a completion.

## Related first-party skills

Load only what the task needs; family and parent links are advisory, not transitive dependencies.

- `payments` — family entry point for a broad payment review.
- `payments-providers` — gateway choice, adapter boundary and sandbox versus live.
- `payments-checkout` — pricing integrity and the intent state machine.
- `payments-billing` — saved methods, invoices, refunds and disputes.
- `payments-webhooks` — signed events, replay and reconciliation.
- `api-design-webhooks` — general webhook contract when the provider scheme is not the subject.
- `security`, `security-secrets`, `security-secure-design` — risk framing, secret lifecycle and isolation.
- `authentication`, `authentication-sessions`, `authentication-authorization` — identity and access around payment actions.
- `observability-logging` — redaction and audit-trail design.
- `backend-configuration` — environment and secret injection.
- `testing` — canary and boundary test strategy.
- `reliability-incident-response` — containment for a confirmed exposure.

## External recommendations

None. No entry in `catalog/external-skills.yaml` applies to payment security at this time. Use the detected provider's documentation and the primary sources below; first-party fallback is this skill, `security-secrets` and `payments-webhooks`.

## Sources

- PCI Security Standards Council, *PCI DSS v4.0.1 SAQ A* and eligibility criteria. https://listings.pcisecuritystandards.org/documents/PCI-DSS-v4-0-SAQ-A.pdf — checked 2026-12-08.
- PCI Security Standards Council, *FAQ on SAQ A eligibility for e-commerce merchants*. https://www.pcisecuritystandards.org/faqs/if-a-merchant-s-e-commerce-implementation-meets-the-criteria-that-all-elements-of-payment-pages-originate-from-a-pci-dss-compliant-service-provider-is-the-merchant-eligible-to-complete-saq-a-or-saq-a-ep/ — checked 2026-12-08.
- Stripe, *API keys* (publishable versus secret, sandbox versus live). https://docs.stripe.com/keys — checked 2026-12-08.
- Stripe, *Strong Customer Authentication readiness*. https://docs.stripe.com/strong-customer-authentication — checked 2026-12-08.
- Stripe, *Authenticate with 3D Secure*. https://docs.stripe.com/payments/3d-secure/authentication-flow — checked 2026-12-08.
- OWASP, *Logging Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — checked 2026-12-08.
- OWASP, *Secrets Management Cheat Sheet*. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — checked 2026-12-08.

Provider behavior, PCI criteria and SCA rules change. Confirm against the detected provider, the current PCI SSC guidance and the acquirer before making a compliance-dependent claim. The dated register is [sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [PCI scope](references/pci-scope.md) | Determining what is in scope, choosing hosted fields versus iframe versus redirect, or documenting a SAQ position |
| [Secrets and keys](references/secrets-and-keys.md) | Storing, separating, rotating or auditing payment keys, webhook secrets and tokens |
| [Fraud, SCA and logging](references/fraud-sca-logging.md) | Adding risk signals, 3DS/SCA handling, or redaction and retention rules |
| [Failure modes](references/failure-modes.md) | A leak, tamper finding, mode mix-up or stuck authentication needs a cause and recovery |
| [Sources](references/sources.md) | Checking the exact URL, version or date behind a payment-security claim |
