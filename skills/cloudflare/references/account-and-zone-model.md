# Account and zone model

## When to load this reference

Load when you must establish which Cloudflare account, zone or environment owns a change, when token scope is unclear, or when you need to reason about what Cloudflare terminates versus what reaches the origin.

## Account versus zone

- An **account** is the billing and identity boundary. Workers, R2 buckets, KV namespaces, D1 databases, Queues and Durable Object namespaces belong to an account.
- A **zone** is a domain (for example `example.com`) with its own DNS, TLS, cache, WAF and rules. A zone belongs to exactly one account.
- The **account ID** and **zone ID** are different values and are not interchangeable in API paths. Copy them from the dashboard or `wrangler whoami`; never infer them from a hostname.
- One account can hold many zones, and one Worker can be routed to zones in the same account. CNAMEs across accounts are rejected by Cloudflare.

## Environment separation

Common separation strategies, in rough order of blast-radius isolation:

1. Separate accounts per environment or business unit, with central guardrails.
2. Separate zones or subdomains per environment in one account.
3. Separate Worker names, storage namespaces and `wrangler` environments in one account.

Strategy 3 is the weakest: a wrong `--env` or a missing binding still points at the same account. State which strategy the project uses before advising, and never assume a name such as `prod` proves the environment.

## Token and permission scope

- API tokens are scoped to an account or zone and to specific permissions. A token that can edit all zones is not least privilege.
- Global API keys (email plus key) are account-wide and should be treated as a finding if they are still in use.
- Wrangler uses the permissions of the authenticated member or token. Check `wrangler whoami` before a deploy.
- Never print token values, account secrets or sensitive IDs in a report. Record the token name and scope, not the secret.

## Trust boundary

| Hop | What Cloudflare controls | What the customer controls |
|---|---|---|
| Client to edge | Anycast routing, edge certificate, DDoS, WAF, cache | Proxy status, TLS mode, rules, plan |
| Edge to origin | Connection to the address in DNS, proxy read timeout | Origin certificate, firewall, listener, application auth |
| Worker invocation | Isolate, runtime, bindings | Code, compatibility date, secrets, limits |
| Storage API | The storage service and its replication | Keys, schema, access policy, retention, backup |

Verification questions:

- Which hostnames are proxied, and which are DNS-only?
- Can the origin be reached directly by IP or by another hostname?
- Is TLS strict end to end, or is the origin leg permissive?
- Which Worker routes shadow which origin paths?
- Which storage namespaces are shared between environments?

## What not to assume

- That a zone being "active" means every record is proxied.
- That the dashboard setting you see is already live in every Cloudflare location.
- That a Worker name, bucket name or database name is unique across accounts.
- That an add-on is available on the plan in use; Load Balancing, advanced WAF and rate limiting features are plan-dependent.
