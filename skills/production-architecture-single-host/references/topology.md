# Single-host topology

Use this reference when you draw the one-host layout, map trust boundaries and data ownership, or decide whether one host is still enough.

## 1. Is one host appropriate?

One host is a good fit when all of these hold:

- The product is small or internal, with one operator or a small team.
- Load fits comfortably with headroom, and growth is predictable.
- Minutes of downtime are acceptable, or the host can be rebuilt quickly.
- Data may live on owned infrastructure, and the budget prefers it.
- Someone is available to respond to alerts.

It is the wrong fit when any of these hold:

- An SLO requires surviving host loss or a zone failure.
- Multiple teams need isolated failure domains or noisy-neighbor protection.
- Regulated multi-tenant data requires physical or logical separation.
- Load is bursty beyond the host's capacity.
- Nobody owns operations.

State the accepted single point of failure explicitly. It is a decision, not an accident.

## 2. Reference layout

```text
internet
  |
  v
[ edge proxy :80/:443 ]  TLS, routing, header policy, rate/body limits
  |            \
  |             \-> admin/metrics listener (loopback or private only)
  v
[ app network ]
  |-- frontend (static/SSR)
  |-- api  ---------------------> [ db network ] --> database
  |                                  \------------> cache
  |-- worker  -----------------> queue / broker
  \-- scheduler

[ host ]  firewall, SSH (key, restricted), patching, log rotation, backup agent
[ backup target ] off-host, encrypted, versioned
```

Only the proxy publishes a port. Everything else is reachable on internal networks or loopback. The operator reaches administration through SSH or a private overlay, never the public listener.

## 3. Trust boundaries

| Hop | Authentication | What the receiver may believe |
|---|---|---|
| Internet -> proxy | TLS, optional rate limit/WAF | Nothing about the client beyond what TLS and the proxy establish. |
| Proxy -> app | Shared network, proxy-set headers | The client address and scheme only because the proxy stripped and re-set them. |
| App -> database | Per-service DB user and password | The app identity; not another service's data. |
| App -> worker/queue | Broker credentials per worker | The message envelope, not the payload's claims. |
| Operator -> admin | SSH key or SSO + MFA | The operator identity, authorized for the action. |
| Host -> container | Namespaces, capabilities, user | Only the mounted resources and granted capabilities. |
| Backup target -> production | Separate credentials, write-only from prod | The restore is initiated from a controlled environment. |

A boundary without authentication is a gap. A private network does not remove the need for it.

## 4. Data ownership

| Dataset | Authoritative owner | Derived copies | Retention |
|---|---|---|---|
| Relational data | Database service | Cache, search index, read replicas | Per policy; backups longer |
| Uploads / media | Object volume or external object store | CDN or local cache | Per policy |
| Sessions | Cache or database | None | Short TTL |
| Jobs | Queue / broker | Metrics | Until acknowledged; dead letters kept |
| Logs / metrics | Observability store | Dashboards | Bounded, e.g. weeks |
| Secrets | Secret store | Process memory only | Rotated on schedule |

One writer per dataset, or a documented protocol. Every dataset needs a backup and a restore path, except disposable caches.

## 5. Alternatives

| Option | Wins when | Costs |
|---|---|---|
| Single host | Small load, tight budget, one operator | Host-loss outage, noisy neighbors, one maintenance window |
| Split app and database hosts | Database needs memory or isolation | Two hosts to secure, patch and back up |
| Managed database + app host | You want backups, upgrades and failover handled | Cost, provider dependence, network latency |
| Multi-node orchestrator | HA and many services are required | Complexity, skills, cost |
| Managed PaaS | You want to focus on the product | Less control, cost at scale, platform limits |

At least three alternatives, including "keep the current shape", belong in the decision record.

## 6. Redesign triggers

- Host loss exceeds the accepted outage or the RTO.
- Memory, CPU or disk stays above the headroom threshold under normal load.
- The database is starved by another service, or swaps under pressure.
- One team's workload disrupts another.
- Restore or rebuild takes longer than the stated RTO.
- A security requirement demands separation the host cannot provide.
- Cost of one large host exceeds a better-shaped alternative.

When a trigger fires, reopen the decision record rather than quietly adding services.

## 7. Non-use cases

- Do not present one host as high availability because services restart.
- Do not put an admin dashboard on the public proxy because it is convenient.
- Do not run unrelated products on one host "to save money" without isolation and ownership.
- Do not treat a snapshot on the same disk as a backup.

## 8. Worked decision

A small SaaS with one operator, a Postgres database, an API, a frontend and a worker, on a 4 vCPU / 8 GB VPS. Single host is accepted for year one because downtime tolerance is one hour and the rebuild runbook is tested. Triggers to split the database or move to managed Postgres: memory pressure above 70%, restore time above the RTO, or a customer SLA requiring host-loss survival. This is recorded as an ADR, not assumed forever.
