# Compute and data map

A one-page orientation for classifying a Google Cloud request before loading a child. Names are illustrative of the families, not a complete product list.

## Compute (`gcp-compute`)

| Need | Service | One-line note |
|---|---|---|
| HTTP service, scale to zero | Cloud Run service | Stateless container behind a managed HTTPS endpoint. |
| Run to completion | Cloud Run job | Batch, migration or scheduled work; array parallelism. |
| Pull-based background consumer | Cloud Run worker pool | No HTTP endpoint; scale manually or by external metrics. |
| Kubernetes platform | GKE (Autopilot or Standard) | Managed control plane; Autopilot manages nodes too. |
| Full VM control | Compute Engine | IaaS; you own the guest OS, disks and lifecycle. |
| Event glue | Cloud Run functions | Now part of Cloud Run; 1st-gen functions are legacy. |

## Data (`gcp-data`)

| Need | Service | One-line note |
|---|---|---|
| Objects, blobs, backups, lake files | Cloud Storage | Buckets with storage classes, locations, lifecycle. |
| Conventional relational app | Cloud SQL | Managed MySQL, PostgreSQL, SQL Server. |
| Horizontally scalable relational | Spanner | Strong global consistency, high availability, processing-unit capacity. |
| Analytical warehouse | BigQuery | Serverless, columnar, compute and storage separated. |
| Document / mobile backend | Firestore | Serverless, real-time sync, Standard or Enterprise edition. |
| Async messaging and streaming | Pub/Sub | Topics and subscriptions; design idempotent consumers. |

## Operations (`gcp-operations`)

| Need | Service | One-line note |
|---|---|---|
| Access control | IAM | Roles on resources, inherited down the hierarchy. |
| Network | VPC, Cloud Load Balancing, Cloud VPN/Interconnect | Global network, regional subnets, distributed firewall. |
| Metrics and alerts | Cloud Monitoring | Alert policies, channels, uptime checks, metrics scope. |
| Logs and audit | Cloud Logging | Log buckets, sinks, retention, audit logs, log-based metrics. |
| Cost | Cloud Billing budgets | Alerts by default; spend caps only where supported. |

## Classification hints

- If the question is "which product", it is family-level; answer here and route.
- If the question is "how do I configure or operate this product", it is the child.
- If the question is "who can do this, how is it observed, or what does it cost", it is `gcp-operations`.
- If the question is about a Kubernetes object rather than the cluster, it is `kubernetes*`.
- If the question is about a Terraform plan, it is `terraform*`.

## Boundary example

"Cloud Run service is timing out on database writes." Discovery: Cloud Run configuration (`gcp-compute`), Cloud SQL health and connection limits (`gcp-data`), and latency/alert evidence (`gcp-operations`). Fix the owning layer; do not redesign all three.
