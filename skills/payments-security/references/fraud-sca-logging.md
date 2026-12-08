# Fraud, SCA and logging

## When to load this reference

Load when adding risk signals, handling 3D Secure or Strong Customer Authentication, or deciding what payment data may enter logs and telemetry.

## Fraud signals

Use two layers: the provider's risk tools and your own business rules.

Provider-side (names and availability differ):

- Radar or equivalent risk scoring and rules.
- Card testing and velocity detection.
- Blocklists and allowlists.
- 3DS request rules.
- Dispute and early-fraud-warning feedback.

Your-side signals:

- Velocity by customer, card fingerprint, IP, device and email domain.
- Amount and currency anomalies against the customer's history.
- Mismatch between billing country, IP country and shipping country.
- New account plus high-value plus digital goods.
- Repeated declines followed by a success.
- Disposable email or known proxy.
- Order-to-account ratio.

Design rules:

- Score and route; do not silently block everything above a threshold.
- Keep a manual review queue with reason codes and an SLA.
- Record why a payment was blocked or reviewed, and the eventual outcome.
- Measure false positives against disputes; a rule that blocks good customers is a cost too.
- Do not store extra personal data "for fraud" without a purpose and retention limit.
- Feed dispute outcomes back into rules.

## SCA and 3D Secure

Strong Customer Authentication applies to many card payments in the EEA and UK and similar regimes elsewhere. 3DS is the common authentication mechanism.

Flow essentials:

1. Create the intent or session server-side with the amount.
2. Confirm on the client with the provider's SDK.
3. If authentication is required, the intent enters a state such as `requires_action`; the client completes the challenge.
4. Re-read the status; do not assume the redirect means success.
5. Fulfill only on an authoritative succeeded state, from the server or a signed webhook.

Practical points:

- Handle both frictionless and challenge outcomes.
- Support exemptions where the provider requests them, but be ready for the issuer to challenge anyway.
- Off-session and merchant-initiated payments have different rules; authenticate and store consent at setup.
- India, Japan, Brazil and other regions have additional authentication or mandate rules; confirm locally.
- Keep the ECI or equivalent evidence for liability shift.
- A failed authentication can leave the intent retryable; do not create a new order blindly.

Never treat a client-side "success" callback as payment proof. It can be replayed or forged.

## Logging and redaction

Never log, trace or export:

- PAN, even masked beyond the last four if policy forbids it;
- CVC/CVV, track data, PIN;
- full expiry together with the PAN;
- secret or restricted keys;
- webhook signing secrets;
- full payment-method tokens or client secrets;
- full raw provider request/response bodies containing the above;
- 3DS authentication payloads.

Safe to log, with care:

- provider object IDs (preferably a suffix or a hash if policy requires);
- your own order and attempt IDs;
- event type and event ID;
- HTTP status and provider error code;
- amount and currency;
- latency and outcome.

Implementation:

- Use structured logging with an allowlist of fields, not a denylist.
- Redact at the logging library or interceptor, before the record is written.
- Scrub headers (`Authorization`, cookies, signature headers) and query strings.
- Configure APM and error trackers to disable body/header capture for payment routes.
- Disable request bodies in framework logs for payment endpoints.
- Set retention; payment metadata and audit evidence have different needs.
- Test with a canary: a synthetic value that looks sensitive, placed in the path that would be logged, then asserted absent from every sink.

## Disputes and refunds

- Keep the evidence a dispute needs: receipt, terms accepted, IP and device, delivery proof, customer communication.
- Store dispute deadlines and who owns them.
- A refund is a money movement, not a status edit; reconcile it with the provider.
- Chargebacks can arrive months later; retain enough to match them.

## Verification

- A tampered client request cannot change amount or status.
- A 3DS challenge and a failed challenge both end in the correct state.
- The redaction canary is absent from logs, traces, errors, metrics and support bundles.
- A fraud rule's block/review decision is recorded with a reason.
- Dispute evidence and deadlines are visible.
