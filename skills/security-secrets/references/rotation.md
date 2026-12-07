# Rotation and revocation

## When to load this reference

Load when planning scheduled or emergency rotation for a signing key, session key, API key, webhook secret or database credential. The invariant is the same for all: introduce the new value, prove it works, keep the old value valid only for the overlap window, then revoke and prove denial.

## Rotation models

| Model | Use for | Overlap mechanism | Proof |
|---|---|---|---|
| Dual credential | API keys, webhook secrets, shared passwords | Both values accepted during the window | Old value rejected after retirement |
| Key set with `kid` | JWT, session, token and document signing | Publish both public keys; verifier selects by `kid` | Tokens signed with the retired key fail |
| Dual database role | Database username/password | Two roles with equivalent grants, or engine-supported dual password | Old credential cannot authenticate |
| Envelope re-wrap | Data encryption keys | Re-wrap DEKs under the new KEK; keep ciphertext | Old KEK cannot unwrap new or re-wrapped keys |
| Short-lived identity | Cloud and workload credentials | New token issued; old expires | Old token expires or is denied |

Choose the model from the detected platform; provider features differ by plan, engine version and region.

## Generic sequence

1. **Announce and scope.** Identify owner, consumers, dependents, maximum exposure window and rollback.
2. **Create the new value.** Store it alongside the old one with a version or `kid`; do not overwrite.
3. **Deploy acceptance.** Consumers must accept both values before the switch.
4. **Switch the primary.** New issuance, signing or connections use the new value.
5. **Verify new use.** Exercise the real path: sign and verify, connect and query, call the API.
6. **Watch the error budget.** Keep the old value until the consumer fleet and in-flight work have moved.
7. **Revoke the old value.** Delete it from the store and disable it at the provider.
8. **Prove denial.** Attempt authentication with the old value and record the failure.
9. **Update inventory.** Record rotated-at, new version, next due date and any consumer that still needs the old value.
10. **Roll back only with a new plan.** If the new value fails, restore the old one only if it was not revoked; otherwise issue another new value.

## Signing keys

- Publish a key set with key IDs and validity metadata. Verifiers select by `kid`, not by "the current key".
- Sign new tokens with the new key while the old public key remains trusted for verification.
- Retire when the maximum token lifetime plus clock skew has passed, or when refresh has moved the population; do not guess.
- Keep private keys out of the token service's logs, metrics and error payloads; publish only public keys.
- For session signing, a short overlap plus forced refresh is safer than a long trust window for a leaked key.
- Record which key signed each token if the format allows; otherwise rely on `kid` and issuance time.
- A retired key must be removed from the verifier's trust set, not only from the signer.

## Session signing keys

1. Add the new key to the verification set; keep the old key for verification.
2. Start signing with the new key.
3. Let sessions refresh naturally, or force a bounded re-authentication window if the old key is suspect.
4. Remove the old key after the longest session lifetime and refresh interval have passed.
5. If the old key leaked, shorten the window, revoke refresh tokens and accept that some users will re-authenticate. Do not silently extend the exposure to avoid logout pain.
6. Verify with a token signed by the old key after retirement; it must fail.

## API keys and webhook secrets

- Create the new key first; deploy it to the consumer or share it with the partner through a verified channel.
- For inbound webhooks, accept both signatures during the window, then remove the old secret.
- Scope and label the new key distinctly; do not clone an over-broad key.
- Check provider audit logs for use of the old key after revocation; a hit means a consumer was missed.
- Do not email a secret in plain text; use the provider's reveal-once flow or a secure channel.

## Database credential rollover

1. **Inspect the engine and pooler.** Confirm how authentication works (password, IAM, certificate), how connections are pooled, and whether the engine supports dual passwords or requires two roles.
2. **Create the new role or password.** Grant the same or narrower privileges. Test from the same network path as the application.
3. **Deploy the new credential.** Keep the old one valid. Ensure the pool drains or refreshes; long-lived connections may survive a config change.
4. **Switch traffic.** Restart or recycle only what is needed, in batches, and watch connection errors and latency.
5. **Verify.** Query through the application, not only with a direct client. Confirm the old connection is gone.
6. **Revoke the old credential.** Terminate remaining sessions if the engine supports it, then drop or disable the old role or password.
7. **Prove denial.** Attempt a connection with the old credential; record the failure.
8. **Check jobs and replicas.** Migration jobs, cron, analytics, BI tools and replicas often hold separate copies.

Beware: a connection pooler may keep authenticating with the old password after the application config changes; a read replica may have its own credential; a backup or monitoring agent may be missed.

## Emergency rotation

Trigger on confirmed or suspected disclosure, a committed value, a public artifact, a scanner finding with a live value, or anomalous use.

1. **Revoke first.** Disable the credential at the provider; do not wait for a clean repository.
2. **Rotate dependents.** Anything encrypted, signed or authenticated with the old value: sessions, tokens, webhook signatures, wrapped keys.
3. **Invalidate sessions if relevant.** A signing-key leak means existing tokens may be forged; revoke refresh tokens and shorten the session window.
4. **Check for misuse.** Pull access logs for the credential's identity, region, source IP and time range. Preserve them before cleanup.
5. **Preserve non-secret evidence.** Commit, path, rule, timestamps, request IDs and affected identity; never copy the value into the incident record.
6. **Notify.** Owner, security contact and any affected partner or customer process.
7. **Clean up later.** Remove the value from source, artifacts, caches and history through a coordinated change; rotation already removed the risk.
8. **Retest.** Prove the old value is denied and the new path works.

## Maximum exposure window

| Credential | Suggested cadence | Maximum after suspected exposure |
|---|---|---|
| Root or break-glass | Only when needed; rotate after every use | Immediate |
| Signing and encryption keys | Per policy and cryptoperiod; shorter for high value | Immediate, with dependent invalidation |
| Database admin | Scheduled, short-lived where possible | Immediate |
| Service API keys | Scheduled, scoped per consumer | Immediate |
| Webhook secrets | Scheduled or on partner change | Immediate |
| Developer credentials | On offboarding and suspicion | Immediate |

The cadence is a policy decision informed by risk, usage and provider limits. Record it; "we rotate annually" with no date or owner is not a control.

## Rollback

- Rotation is not atomic across consumers. Keep a rollback that issues a third value; do not resurrect a revoked credential.
- For signing keys, keep the old public key available for verification only as long as the documented window allows.
- For databases, keep the old role disabled but recoverable only if policy permits; otherwise create a new role.
- Record the rollback trigger, the decision-maker and the verification step.

## Sources

- NIST, *SP 800-57 Part 1 Rev. 5*, 2020-05-04 — cryptoperiods and key lifecycle. https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final — accessed 2026-12-07.
- OWASP, *Secrets Management Cheat Sheet*, living page — rotation and revocation practice. https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *ASVS 5.0*, 2025-05-30 — key and credential lifecycle requirements. https://owasp.org/www-project-application-security-verification-standard/ — accessed 2026-12-07.
- HashiCorp, *Vault documentation*, living — leases and dynamic secrets. https://developer.hashicorp.com/vault/docs — accessed 2026-12-07.
- AWS, *Secrets Manager rotation documentation*, living — rotation strategies and Lambda rotation. https://docs.aws.amazon.com/secretsmanager/ — accessed 2026-12-07.
- Google Cloud, *Secret Manager rotation documentation*, living — versions and rotation. https://cloud.google.com/secret-manager/docs — accessed 2026-12-07.
- Microsoft, *Azure Key Vault rotation documentation*, living — key rotation policy and versions. https://learn.microsoft.com/en-us/azure/key-vault/ — accessed 2026-12-07.
