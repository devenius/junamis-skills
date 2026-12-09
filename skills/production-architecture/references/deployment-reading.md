# Reading an existing deployment

Use this reference when you inherit a system and must understand it before changing it. The goal is a defensible description, not a diagram that looks tidy.

## 1. Evidence discipline

Every statement about the system carries one label:

| Label | Meaning | Example |
|---|---|---|
| **Observed** | You saw it in running output or a manifest. | `docker compose config` shows port 5432 unpublished. |
| **Reported** | The owner told you, but you did not verify. | "We back up nightly." |
| **Inferred** | Derived from configuration or convention. | The app probably trusts `X-Forwarded-For` because nginx sets it. |
| **Unverified** | Cannot be checked with current access. | Whether the restore has ever run. |

Do not let an inferred field become observed in later notes. If the owner cannot provide access, the deliverable says `unverified` and names the access that would settle it.

## 2. Inventory method

1. **Start from the outside.** DNS, certificates, public ports and the edge proxy tell you what the world can reach. Then move inward.
2. **Enumerate runtimes.** Hosts, containers, orchestrators, serverless functions and cron. Record version, owner and update path for each.
3. **Enumerate state.** Databases, caches, queues, object storage and files. For each: engine and version, size, growth rate, retention, who writes it, who reads it.
4. **Enumerate configuration.** Environment files, secret stores, feature flags and the deploy pipeline. Note which values are secret and where they live.
5. **Enumerate dependencies.** Upstream identity, payment, email, DNS, certificate and cloud providers. A dependency you did not list is a failure you did not plan for.
6. **Enumerate humans.** Who deploys, who is on call, who can read production data, who approves destructive actions.
7. **Reconcile.** Compare what you found with what the team believes. Every disagreement is a finding.

## 3. Component card

Write one card per component so the inventory stays comparable:

```text
name:            checkout-api
role:            request-serving application
artifact:        image <name>@<digest> or commit <sha>
host/segment:    app network, behind edge proxy
listens:         8080 (internal only)
depends on:      postgres-primary, redis-cache, payment-provider
state owned:     none (writes orders to postgres-primary)
credentials:     DB user checkout_app, provider key from secret store
health:          /healthz (liveness), /readyz (dependency check)
failure impact:  checkout unavailable; orders cannot be created
owner / oncall:  team, rotation
evidence:        observed via compose config; version reported
```

A component with no owner, no health signal or no stated failure impact is a gap, not a detail.

## 4. Request and data paths

Draw two paths separately; they often differ:

- **Request path:** client -> DNS -> CDN/WAF -> load balancer -> proxy -> app -> cache/database/queue -> response.
- **Data path:** where a write originates, which store is authoritative, which copies are derived, how data is exported, backed up, archived and deleted.

For each hop record: initiator, protocol, encryption in transit, authentication, what identity is asserted, and which header or token carries it. For each dataset record: owner, replicas, backup, retention and sensitivity.

## 5. Trust-boundary map

A boundary exists wherever the level of trust changes. Mark at least:

- internet to edge;
- edge to application;
- application to database;
- application to worker or queue;
- service to third-party provider;
- operator to admin plane;
- host to container;
- backup target to production.

For each boundary state what crosses, what authenticates it, and what the receiving side is allowed to believe. "It is on the private network" is a reachability fact, not an authentication fact.

## 6. Data-ownership map

For every dataset answer:

1. Which component is authoritative?
2. Which components hold derived copies, and how are they invalidated?
3. Who may read, write, export or delete it?
4. How sensitive is it, and what is the retention rule?
5. How is it backed up, and when was a restore last proven?

Two writers to one dataset without a clear protocol is a correctness risk; one dataset with no owner is an operational risk.

## 7. Output of a reading

- A component inventory with evidence labels.
- Request and data path diagrams.
- A trust-boundary table.
- A data-ownership table.
- A gap list: unowned components, unverified backups, shared credentials, unknown versions, undocumented paths.
- The questions the owner must answer before a design decision.

Finish the reading before proposing changes. A change made on an incomplete picture usually moves the failure rather than removing it.
