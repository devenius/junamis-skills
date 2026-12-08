# Secrets, keys and tokens

## When to load this reference

Load when storing or separating payment credentials, rotating them, or auditing who can use a key or token. This reference narrows `security-secrets` to payment material.

## Inventory

| Item | Where it may live | Sensitivity |
|---|---|---|
| Publishable key | Client bundle, config | Public; identifies the account |
| Secret key | Server secret store only | Unrestricted capability |
| Restricted key | Server secret store, per service | Scoped capability |
| Webhook signing secret | Server secret store, per endpoint and mode | Can forge events if leaked |
| Encryption key | KMS or secret manager | Protects other secrets |
| Payment-method token | Database, encrypted, access-controlled | Can initiate charges if reusable |
| Customer ID | Database | Reference, but personal data |
| 3DS / authentication data | Short-lived, provider-managed | Do not persist |

Confirm the detected provider's actual key types and prefixes from its documentation. Stripe documents `pk_`, `sk_`, `rk_` and `sk_org_` families with `_test_` or `_live_` markers at https://docs.stripe.com/keys; do not generalize those prefixes to another provider.

## Storage rules

- Use the platform secret manager with workload identity. Environment variables are delivery, not a storage boundary.
- Never commit keys, webhook secrets or tokens to source control, fixture files, notebooks or docs.
- Encrypt stored tokens at rest and restrict decryption to the service that needs them.
- Do not put secrets in container images, build args, client bundles, source maps or CI artifacts.
- Keep separate secrets for sandbox, staging and production, and per service.
- Redact at the emitter; a log viewer filter is not redaction.

## Separation

- **Mode:** test versus live keys, endpoints, webhook secrets and storage.
- **Environment:** development, staging, production.
- **Consumer:** one key per service or component, least privilege.
- **Tenant:** if you serve multiple merchants, avoid one shared key that can charge all of them.

Assert at startup: the key belongs to the expected account, mode and environment. Fail closed if not.

## Rotation

A safe sequence:

1. Create the new key or secret with the same or narrower scope.
2. Deploy consumers that accept both old and new (for webhook secrets, verify against a set).
3. Switch the primary.
4. Verify new use in logs and provider dashboard.
5. Revoke the old value.
6. Prove the old value is denied.
7. Update the inventory and record the date.

For webhook signing secrets, the provider may support an overlap window during which it signs with both. For API keys, create-then-switch-then-revoke. Never revoke before the replacement is proven.

## Tokens

- Store the provider token, never the PAN.
- Treat a reusable token like a credential: access control, encryption, audit.
- Decide if the token is per customer or per payment method, and whether it can be reused across merchants.
- Support deletion and a customer-initiated detach path.
- Do not log the token in full; log a stable suffix or a hash if you need correlation.

## Client versus server

- The publishable key may reach the client.
- The secret and restricted keys never do.
- The client may create a token or confirm a payment with the provider's SDK; it must not decide the amount or the final status.
- The server must re-read the payment from the provider before fulfilling an order.

## Audit questions

- Who can read each secret, and is that recorded?
- When was each key last rotated, and was denial verified?
- Is any key shared across modes or environments?
- Does any log, dashboard or support tool display a token or key?
- Can a departing team member's access be revoked without breaking payments?
- Is there a break-glass path, and is it monitored?

## Verification

- Startup assertion rejects a mismatched mode or account.
- Client bundle scan finds no secret or restricted key.
- Token read/use is restricted to the intended role.
- Rotation test proves new works and old is denied.
- Redaction canary is absent from every sink.
