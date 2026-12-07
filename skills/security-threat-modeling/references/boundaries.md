# Trust boundary patterns

## When to load this reference

Load this reference when you have a data flow but are unsure where trust changes. It supplies the common crossing patterns, the assumption that usually fails and the questions that surface a real threat. It is a prompt set, not a checklist.

## Boundary table template

| Flow | From → to | Authentication | Authorization | Data class | Assumed by receiver | Enforced by |
|---|---|---|---|---|---|---|
| Link redemption | anonymous browser → preview | share token | token scope: document + tenant | document content | token proves tenant membership | preview service |

## Web and API edge

**Crossing:** anonymous internet or a browser session into an application process.

**Assumption that fails:** "The UI only sends valid values" or "the gateway authenticates, so the handler can trust the user ID."

Questions:

- Which headers are set by the edge and which can the client forge? Is a tenant or user header trusted without stripping at the proxy?
- Does authentication identify the caller, while authorization checks the object? A valid session is not a permission.
- Are tenant identifiers derived from the session or accepted from the request body or path?
- Does the route exist in production even if the UI hides it? Check the route table, not the navigation.
- Are error bodies, redirects and cache headers revealing object existence or other tenants' data?

Typical threats: IDOR, tenant confusion, session fixation, CSRF on cookie-authenticated writes, reflected or stored XSS, open redirect, cache poisoning, mass assignment.

## Service-to-service calls

**Crossing:** one workload calling another, often with a service identity, mTLS or a shared network.

**Assumption that fails:** "It is inside the cluster, so it is trusted."

Questions:

- What identity does the callee verify: a network location, a shared token, a workload certificate or a signed request?
- Can any workload in the namespace or mesh call this endpoint? What stops a compromised low-privilege service from calling a high-privilege one?
- Does the callee apply its own authorization, or does it trust a role header set by the caller?

Typical threats: lateral movement after one workload compromise, confused deputy, role-header spoofing, retry amplification, audit gaps that hide which user triggered an action.

## Queue and event bus

**Crossing:** producer → broker → consumer, often across trust and tenancy zones.

**Assumption that fails:** "Only our services can publish" or "the message was validated at the API."

Questions:

- Who can publish to the topic? Is producer identity enforced by credentials, ACLs or signing?
- Does the consumer re-check the tenant and authorization, or trust `tenant_id`, `user_id` and `role` in the payload?
- What happens on replay, duplicate delivery, out-of-order delivery or a poison message?
- Can one producer fill the queue or cause unbounded fan-out?
- Are dead-letter queues readable by the same broad audience as the main queue?

Typical threats: forged events, cross-tenant event injection, replay of a legitimate event, duplicate side effects, queue flooding, poisoned dead letters leaking payloads.

## Webhook ingress

**Crossing:** third party → public endpoint → internal queue or database.

**Assumption that fails:** "The URL is secret, so the request is genuine" or "the signature check happens somewhere downstream."

Questions:

- Is the signature verified over the raw body before parsing, with a constant-time comparison and a current secret?
- Is there a timestamp or nonce, and is replay outside the window rejected?
- Are event IDs deduplicated, and is processing idempotent?
- Does the receiver handle unknown event types, oversized bodies and slow senders?
- Can an attacker use the webhook to trigger expensive work or outbound calls?

Typical threats: forged events, replay, signature bypass through body re-serialization, SSRF through callback URLs in the payload, denial of service through retries, secret confusion across tenants.

## Workers, cron and background jobs

**Crossing:** scheduler or queue → worker with elevated data access.

**Assumption that fails:** "The job runs on our infrastructure, so its input is safe."

Questions:

- Where does the job's input come from, and can a user influence it?
- Does the worker run with broader database or storage credentials than the request path?
- Is the job idempotent, and what happens if it runs twice or after a deploy?
- Can a user schedule unbounded work, choose an arbitrary output path or trigger an export of another tenant's data?

Typical threats: privilege amplification through a background credential, cross-tenant export, unbounded resource use, replay after retry, orphaned jobs after deploy.

## Admin, support and break-glass paths

**Crossing:** operator or support tool → customer data or tenant configuration.

**Assumption that fails:** "Only staff can reach the admin console, so it does not need the same review."

Questions:

- How is the operator authenticated, and is the admin console on the same domain and session as the customer app?
- Can support impersonate a user? Is the impersonation visible to the customer, time-boxed and audited?
- What does break-glass grant, who approves it and what revokes it?
- Can an operator read another tenant's data without a ticket reference or a second approver?
- Are bulk operations, exports and permission changes logged with the actor and the reason?

Typical threats: insider mass disclosure, impersonation without consent, privilege escalation through a support tool, unlogged bulk export, admin session theft through the customer origin.

## CI/CD and deployment

**Crossing:** repository, build runner and artifact registry → production.

**Assumption that fails:** "Only maintainers can merge, so the pipeline is trustworthy."

Questions:

- Which secrets and cloud roles can a pull-request build reach? Are fork builds isolated?
- Are third-party actions and images pinned to a commit or digest?
- Can a contributor change the deployment workflow, the artifact or the environment protection rules?
- Who can deploy to production, and is approval separated from code authorship?
- What happens if a dependency, registry or artifact is replaced?

Typical threats: secret exfiltration from CI, malicious dependency execution, artifact tampering, unaudited production deploy.

## Third-party callbacks and embedded content

**Crossing:** your application ↔ a processor, payment provider, identity provider or embedded widget.

**Assumption that fails:** "The provider is trusted, so its response or frame is safe."

Questions:

- What data leaves your boundary, and what does the provider retain?
- Is the callback URL allowlisted, or can a user supply it?
- Are provider responses parsed as hostile input, with size and schema limits?
- Does an embedded frame or script get access to your origin, cookies or DOM?
- Is there a shared parent domain that lets one subdomain set cookies or read data for another?

Typical threats: open redirect through a callback, token leakage in a referrer or URL, XSS through third-party markup, cookie scope across subdomains, supply-chain compromise of a widget.

## Data stores and tenant boundaries

**Crossing:** application role → database, object store, cache or search index.

**Assumption that fails:** "The ORM always adds the tenant filter" or "the bucket is private, so only our app can read it."

Questions:

- Does the application connect as an owner role that bypasses row-level policy?
- Is the tenant filter applied in every query path, including exports, admin tools and raw SQL?
- Can a signed object URL outlive the authorization decision that produced it?
- Are backups, replicas, analytics copies and search indexes in the same tenant-isolation story?

Typical threats: cross-tenant read through a missed filter, privilege escalation through a database owner role, signed URL reuse, backup exposure.

## Evidence checklist for a boundary row

- [ ] Both sides, including the human or service identity, are named.
- [ ] Authentication is named and checked at this hop; authorization checks the object, not only the channel.
- [ ] The data class, direction, receiver assumption and enforcing component are written down.
- [ ] A normal flow and an attack flow exist, and the evidence status is existing, planned or assumed.

## Sources

- OWASP, *Threat Modeling Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Attack Surface Analysis Cheat Sheet*, https://cheatsheetseries.owasp.org/cheatsheets/Attack_Surface_Analysis_Cheat_Sheet.html — accessed 2026-12-07.
- OWASP, *Application Security Verification Standard 5.0.0*, published 2025-05-30 — accessed 2026-12-07.
- NIST, *SP 800-160 Vol. 1 Rev. 1*, November 2022 — trust and isolation concepts; accessed 2026-12-07.
