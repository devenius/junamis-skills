# Payment security failure modes

## When to load this reference

Load when a payment security control has failed or is suspected to have failed: a key or card value exposed, a client tampering finding, a mode mix-up, stuck authentication, or scope that grew without anyone noticing.

## Detection and recovery

| Failure | Detection | Immediate action | Follow-up |
|---|---|---|---|
| Secret key in client bundle | Bundle scan, source map review | Treat as compromised; rotate at provider | Move call server-side; rebuild; purge artifacts and caches |
| Card data in logs | Log search with a canary or pattern | Stop the emitter; restrict access to the logs | Rotate exposed tokens/keys; purge; redact at the emitter; canary test |
| Card data in database | Schema and column review | Stop writes; scope the exposure | Tokenize; migrate; delete; confirm with the assessor |
| Test key in production | Startup check, failed live payment | Fail closed; switch keys | Assert mode at startup; audit records created |
| Live key in test | Unexpected real charge | Stop the process; reconcile | Separate secrets; refund; add guard |
| Client-trusted amount | Tamper test | Reject the request | Recompute server-side; add a regression test |
| Token over-exposure | Access review | Restrict reads | Encrypt, scope, audit |
| Missing 3DS handling | Intents stuck in `requires_action` | Complete or cancel the flow | Implement next-action handling; test success and failure |
| Fraud rule overreach | High false-positive rate | Move to review rather than block | Add reasons, measure, tune |
| Unsigned callback trusted | Order paid without provider evidence | Disable the path | Verify signature or re-read from provider |
| Scope creep | New script, vendor or service handling data | Re-derive the diagram | Update scope, contract and controls |
| Stale key after offboarding | Old key still works | Rotate | Access review and denial test |

## Exposure response

For a leaked key, token or card dataset:

1. **Do not repeat the value** in chat, tickets, code or reports.
2. **Contain:** revoke or rotate at the provider; disable the path.
3. **Preserve evidence:** access logs, timestamps, request IDs, without the secret itself.
4. **Assess:** were there unauthorized reads or charges? Check provider and own logs.
5. **Notify:** owner, security, and any legal/regulatory contact per policy.
6. **Clean:** purge logs, artifacts, history and caches after rotation.
7. **Verify:** prove the old value is denied and the new path works.
8. **Record:** incident note, root cause, prevention.

Do not test a leaked credential against a live service; that confirms and extends the exposure.

## Tampering investigation

- Reproduce with a modified request: amount, currency, customer, status, metadata.
- Check whether the server recomputes or trusts each field.
- Check authorization: can a customer act on another customer's payment?
- Check whether the provider response is verified before fulfillment.
- Add a negative test for each field.

## Authentication stuck states

- Read the intent status from the provider, not the browser.
- Check whether the client handled the next action.
- Check whether the 3DS data or return URL is misconfigured.
- Check whether an off-session or exemption rule applies.
- Time out abandoned authentications and allow a safe retry.

## Scope regression

After any change to payment scripts, vendors, mobile SDKs, analytics or support tools, re-ask:

- Does card data or a reusable token now reach a new system?
- Is a new script on the payment page?
- Did a log sink start capturing bodies?
- Is the scope diagram still true?

## Reporting

State: the control that failed, the affected mode and environment, the evidence, what was rotated or contained, what remains unverified, and the production action the owner must perform. Never include the secret or card value.
