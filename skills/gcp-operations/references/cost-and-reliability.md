# Cost controls and multi-zone reliability

## Cost controls

### Budget anatomy

- **Scope:** billing account, folders/organizations, projects, services, or one label.
- **Period:** monthly, quarterly, yearly or custom.
- **Amount:** fixed, or last period's spend.
- **Thresholds:** default 50%, 90% and 100%, on actual or forecasted spend.
- **Actions:** email to billing admins/users or project owners; Monitoring channels; Pub/Sub for automation.

### What budgets do and do not do

- An **alerts-only** budget notifies; it does **not** stop usage or billing.
- A **spend cap** budget is available only for supported services; verify before promising it.
- Notifications lag usage; set the amount below the limit you actually care about.
- You can automate a response (for example disable billing on a project) through Pub/Sub, but that is a sharp tool: test it.

### Cost drivers to name

| Driver | Where it hides |
|---|---|
| Egress / inter-region traffic | Data pulling across regions, replicas, log exports |
| Idle capacity | Minimum instances, idle VMs, over-provisioned Spanner/Cloud SQL |
| Storage growth | Versioning, soft delete, snapshots, unmanaged log retention |
| Query cost | BigQuery bytes scanned, repeated full scans |
| Accelerators | GPUs/TPUs left running |
| Observability | Log ingestion and retention, high-cardinality metrics |

Use labels for owner, environment, cost center and data classification so budgets and reports can attribute spend. Name the lever, not a price.

## Multi-zone and multi-region reliability

### Failure domains

- A **zone** is an independent failure domain inside a region.
- A **region** is a larger domain.
- Some services are zonal (a VM, a zonal disk, a zonal GKE cluster); some are regional (regional MIG, regional GKE, Cloud SQL HA); some are global (a global load balancer, a global VPC).

### Design questions

1. Which failure must be survived: zone, region, or neither (dev)?
2. What is the RTO and RPO, and has a restore been tested?
3. Is state replicated synchronously (higher latency) or asynchronously (possible loss)?
4. Is traffic failed over automatically or by a runbook? Has that runbook been exercised?
5. Does the client retry safely (idempotency)?

### Per-service orientation

- Compute Engine: regional MIG spreads instances across zones; a zonal MIG does not.
- GKE: a regional cluster has a regional control plane and nodes across zones; a zonal cluster does not.
- Cloud SQL: HA provides a standby in another zone and failover; not multi-region by default.
- Spanner: regional, dual-region or multi-region configurations.
- Cloud Storage: regional vs dual/multi-region locations.
- Cloud Run: regional service; multi-region needs your own routing.

### Incident and rollback

Prepare before the incident:

- **Detection:** the alert and the dashboard.
- **Mitigation:** the fastest safe action (failover, roll back, drain, scale).
- **Rollback target:** the previous revision, image digest, schema compatibility and config.
- **Communication:** who is told, where, and who decides.
- **Data-loss boundary:** what a rollback or failover loses.

During the incident, record timestamps and actions; prefer a reversible mitigation; do not make unverified changes under pressure. After it, write a blameless review with timeline, impact, cause and follow-ups.

Route incident command and rollback detail to `reliability-incident-response` and `reliability-rollback`.
