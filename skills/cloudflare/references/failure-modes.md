# Failure modes

## When to load this reference

Load when a Cloudflare change has already gone wrong, when access is lost, or when you must decide whether to stop and roll back before diagnosing further.

## Wrong account, zone or environment

**Symptom:** a record, Worker, bucket or database is not where the team expects, or a change has no visible effect.

**Cause:** similar names across accounts, a stale `CLOUDFLARE_ACCOUNT_ID`, a `wrangler` environment not selected, or a zone moved between accounts.

**Recovery:** stop. Identify the owning account and zone with `wrangler whoami` and the dashboard. Export the current configuration. Plan a controlled move; do not create a duplicate resource and hope the traffic finds it.

## Origin bypass

**Symptom:** WAF events do not match origin logs, or an attacker reaches the server IP directly.

**Cause:** a DNS-only record, a leftover record from before onboarding, the origin IP in a certificate transparency log, or an origin firewall open to the world.

**Recovery:** enumerate DNS records and proxy status, restrict the origin firewall to Cloudflare, rotate any exposed address where possible, and confirm with a direct-IP request that it now fails.

## Cache surprise

**Symptom:** stale content, private data served to another user, or a cache hit rate of zero.

**Cause:** a broad Cache Rule, missing `Vary` or private headers, cached error pages, or an HTML/JSON response assumed cached when it is not.

**Recovery:** inspect `cf-cache-status`, `age`, `cache-control` and `set-cookie`. Purge narrowly (URL, tag or prefix) rather than everything. Fix the rule and re-check before another purge.

## Token overreach or lockout

**Symptom:** a token can edit unrelated zones, or the team cannot authenticate after a rotation.

**Recovery:** inventory token scope, create a least-privilege replacement, keep the old token until the new one is verified, then revoke. Keep a break-glass path documented and tested.

## Unverified security claim

**Symptom:** "The WAF blocks SQL injection" or "The origin is protected" with no rule, event or log evidence.

**Recovery:** withdraw the claim. Inspect the ruleset and Security Events for the exact hostname and path, or record it as unverified. Do not fill the gap with confidence.

## Configuration drift

**Symptom:** dashboard settings differ from the repository's Terraform or `wrangler` configuration.

**Cause:** console changes made during an incident and never reconciled.

**Recovery:** export both states, diff them, decide which is authoritative, and reconcile through the reviewed path. Record the drift so it is not silently overwritten.

## Blocked work

Report the missing access, account, zone, plan entitlement or owner decision. Do not guess an ID, a limit or a setting. If a production change is unsafe without approval, stop and state what would be needed to proceed safely.
