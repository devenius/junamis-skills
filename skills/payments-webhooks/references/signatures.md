# Signature verification

## When to load this reference

Load when implementing or reviewing the authenticity check on a payment webhook: raw-body capture, algorithm, timestamp, constant-time compare, multi-signature rotation or a provider-specific scheme.

## The non-negotiables

1. **Read the raw body as bytes**, before JSON parsing.
2. **Verify before parsing or acting.**
3. **Compare in constant time.**
4. **Authenticate a timestamp and reject stale events.**
5. **Accept any active signature during rotation, reject revoked ones.**
6. **Return `401` without internal detail on failure.**

A signature over the raw body proves the body and secret go together. A timestamp inside the signed content proves freshness. Without both, a captured request can be replayed.

## Raw body in common frameworks

The exact mechanism is framework-specific; confirm in its docs.

- Node/Express: register the webhook route with `express.raw({ type: 'application/json' })` before `express.json()`, or use a `verify` callback that stores `buf`.
- Next.js: disable the body parser and read the stream, or use the runtime's raw request API.
- Serverless/API gateway: configure a body mapping that preserves the raw body.
- Python: `request.get_data()` before parsing.
- PHP: `php://input`, not `$_POST`.
- Go: read the request body and pass the bytes to the verifier.

If any middleware has already parsed the body, the bytes are gone. Fix the order rather than re-serializing.

## Verification algorithm (generic)

```
timestamp, signatures = parse(header)
if abs(now - timestamp) > tolerance: reject
signed = timestamp + "." + raw_body
expected = HMAC(secret, signed)
if any constant_time_equal(expected, sig) for sig in signatures: accept
else: reject
```

Variations: some providers sign only the body, some use a different digest, some include the key ID. Follow the provider's documented construction exactly.

## Provider schemes (conditional)

Confirm against current provider docs and the account's mode.

### Stripe

- Header `Stripe-Signature`, comma-separated entries `t=...`, `v1=...`, plus optional debug entries.
- Signed payload is `t` + `.` + raw body; `v1` is HMAC-SHA256 with the endpoint secret (`whsec_`).
- Ignore `v0` and any scheme other than `v1`; only `v1` authenticates.
- SDK default tolerance is 5 minutes; do not set tolerance to 0, which disables the check.
- During secret roll, multiple `v1` entries may be present; accept if any matches an active secret.
- Retries are re-signed with a new timestamp.
- Source: https://docs.stripe.com/webhooks.

### Paystack

- Current header `Paystack-Signature`: `t=...,v1=<key-id>:<hex>`; HMAC-SHA512 over `t` + `.` + raw body, keyed with the whole `whsec_` secret; reject outside 300 seconds; check every `v1`.
- Legacy header `x-paystack-signature`: hex HMAC-SHA512 of the raw body keyed with the secret key; no timestamp.
- Prefer the current header when present; do not accept a failed current check because the legacy header matches.
- Source: https://paystack.com/docs/payments/webhooks/.

### Flutterwave

- v4: header `flutterwave-signature`, base64 HMAC-SHA256 of the raw body keyed with the secret hash.
- v3: header `verif-hash` containing the secret hash itself; it does not cover the body.
- Determine the version from the headers actually sent; a failed v4 check must not fall back to v3.
- The v3 scheme does not stop replays, so re-query the transaction before giving value.
- Sources: https://developer.flutterwave.com/v4/docs/webhooks, https://developer.flutterwave.com/docs/webhooks.

## Secret management

- One secret per endpoint and per mode.
- Store in a secret manager; never in code or logs.
- Rotate with overlap: provider signs with both, you verify against a set, then revoke.
- On suspected leak, revoke immediately rather than waiting for overlap.
- Do not log the secret or the signature header.

## Testing

- Valid signature accepted.
- Modified body rejected.
- Missing header rejected.
- Wrong secret rejected.
- Stale timestamp rejected; fresh accepted.
- Multiple signatures: one valid among invalid accepted; all invalid rejected.
- Re-serialized body rejected.
- During rotation: old and new accepted; revoked rejected.
- Constant-time function used (code review, not timing measurement that proves little in a noisy environment).

## Anti-patterns

- `if (header === secret)` for a scheme that is an HMAC.
- Comparing with `==` or early-exit string equality.
- Verifying after `JSON.parse`.
- Using the publishable key or the API secret key where the webhook secret is required.
- Skipping the timestamp check because the provider retries.
- Caching only the timestamp and rejecting legitimate retries.
- Accepting any signature scheme present in the header.
