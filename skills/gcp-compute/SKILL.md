---
name: gcp-compute
description: "Choose and operate a Google Cloud compute runtime: GKE, Cloud Run, Compute Engine or Cloud Run functions. Covers workload fit, scaling and capacity, VPC connectivity, service accounts, and the cost and operational trade-offs of each option. Use when selecting a runtime, sizing or scaling it, connecting it to a network or identity, or reviewing why a Google Cloud workload is slow, expensive or fragile. Read-only; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: gcp
  category: infrastructure-devops
  kind: capability
---

# Google Cloud compute

## Purpose and activation

Outcome: a named runtime for a workload, justified by its request model, scaling shape, isolation need, networking path, identity and operational cost, with the scaling and capacity limits that bound it recorded.

Activate when:

- The runtime is not yet chosen: "should this be Cloud Run or GKE", "do we need a VM for this".
- A runtime is chosen but scaling, concurrency, instance size, node pools or capacity are in question.
- The workload must reach a VPC, a database or another service, and the path is unclear.
- A service account, workload identity or key is part of the compute design.
- A Google Cloud workload is slow, expensive, or failing under load and the cause may be runtime fit rather than application code.

## When not to use

- **The data service is the task.** Use `gcp-data` for Cloud SQL, Spanner, BigQuery, Firestore, Pub/Sub or Cloud Storage design.
- **IAM policy, monitoring, logging, budgets or rollback is the task.** Use `gcp-operations`.
- **The broad project, region or service-selection question is unanswered.** Start with `gcp`.
- **The cluster's workloads, manifests or policy are the task.** Use `kubernetes`, `kubernetes-workloads`, `kubernetes-networking`, `kubernetes-security` or `kubernetes-operations`. This skill covers GKE as a compute choice, not Kubernetes object design.
- **The container image is the task.** Use `docker` or `docker-images`.
- **Provider-neutral architecture or cost is the task.** Use `cloud-architecture`, `cloud-reliability` or `cloud-cost`.
- **You are asked to create, scale, delete or reconfigure a workload now.** Stop at a reviewed plan and name the command for the user.

## Project discovery

Record what was inspected, what the user reported and what remains unknown. Do not substitute these anchors for the installed values.

| Area | What to establish |
|---|---|
| Project and region | Project ID, region, zones, and whether the runtime is regional or zonal. |
| Request model | HTTP request/response, background pull, batch to completion, long-lived singleton, or event-driven. |
| Traffic shape | Steady, spiky, bursty, or always-on; expected concurrency; cold-start tolerance; latency target. |
| Runtime today | GKE mode (Autopilot or Standard) and version, Cloud Run service/job/worker pool, Compute Engine machine type, or function generation. |
| Scaling controls | Cloud Run min/max instances and concurrency; GKE node pools, autoscaling and pod requests; managed instance groups; function limits. |
| Networking | VPC network and subnet, ingress and egress path, Serverless VPC Access or Direct VPC, load balancer, and firewall rules. |
| Identity | The service account each workload runs as, and whether it uses an attached identity or a key. |
| State | Whether the workload is stateless, needs a local disk, or depends on a warm cache or singleton. |
| Cost and SLO | Budget owner, the SLO or RTO/RPO, and the cost drivers (idle minimum, egress, accelerators, node headroom). |
| Acceptance | The measurable outcome, the load test, and the observation window. |

The Google Cloud CLI was at 594.0.1 on 2026-11-21; confirm with `gcloud version`.

## Workflow

1. **Classify the workload.** Write down the request model, traffic shape, state, latency target and failure tolerance. The runtime follows from these, not from familiarity.
2. **Compare runtimes against the contract.** Use the table below. Name the one or two that fit and the constraint that decides between them.
3. **Check the region and quotas.** Confirm the runtime, machine type or accelerator is available in the chosen region and zone, and check project and region quota before designing for scale.
4. **Design scaling.** For each candidate, state the scale-to-zero or minimum-instance choice, the maximum, the concurrency or request-per-instance target, the autoscaling signal, and the cold-start or surge behavior.
5. **Design the network path.** Decide ingress (public, internal, load balanced) and egress (Direct VPC, connector, NAT, Private Google Access). Confirm which firewall rules and routes the path depends on.
6. **Design identity.** Give each workload its own service account with a narrow role. Prefer attached identity or workload identity federation over exported keys.
7. **Compare cost and operations.** Estimate the fixed minimum, the per-use component and the operational surface (patching, cluster upgrades, node capacity). Do not quote prices; name the drivers.
8. **Plan rollout and rollback.** State the revision or version strategy, the health signal, the rollback target and the data-loss boundary.
9. **Hand off.** The user creates, scales and reconfigures. Provide the reviewed configuration and the verification commands.

### Runtime selection

| Runtime | Fits | Watch |
|---|---|---|
| Cloud Run service | Stateless HTTP services, APIs, event handlers, scale to zero, bursty traffic. | Cold starts when scaled to zero; per-request or instance billing choice; concurrency setting; ephemeral writable disk only. |
| Cloud Run job | Work that runs to completion, batch, migrations, scheduled tasks, array parallelism. | Completion and retry semantics; no long-lived server; resources sized per execution. |
| Cloud Run worker pool | Pull-based background consumers (Pub/Sub, Kafka, RabbitMQ) with no HTTP endpoint. | Does not autoscale by itself; needs external-metric autoscaling; at least one instance to run. |
| GKE Autopilot | Kubernetes-native platform where you want Google to manage nodes. | Pod cost model; Kubernetes API surface; cluster upgrades still need planning. |
| GKE Standard | You need node-level control, special machine types, DaemonSets or custom networking. | You own node pools, capacity, upgrades and their disruption. |
| Compute Engine | Full VM control, custom OS, stateful services, specialized hardware, lift-and-shift. | You patch the guest OS; managed instance groups and load balancing are yours to design. |
| Cloud Run functions | Small event-driven code, glue, webhooks. | Now part of Cloud Run; 1st-gen functions are legacy; check the current deployment path. |

Cloud Run is fully managed and charges only while instances run under request-based billing, with a free tier; GKE charges cluster management plus node or pod resources (with a free tier for cluster management); Compute Engine is billed per VM and disk. Confirm the current model on each pricing page rather than trusting this summary.

### Scaling checklist

- **Signal:** requests or concurrency for Cloud Run; CPU or custom metrics for GKE; managed instance group autoscaling for VMs.
- **Floor and ceiling:** a minimum above zero removes cold starts but creates a fixed cost; a maximum protects downstream systems and the budget.
- **Concurrency:** raising concurrency lowers cost per request but can starve a shared database connection pool.
- **Dependency limits:** the runtime's maximum is meaningless if Cloud SQL connections or a downstream API quota saturate first.
- **Headroom:** GKE and Compute Engine need spare node or VM capacity for surge and for rolling upgrades.

## Correctness, security and operations

**Correctness**

- The runtime must satisfy the request model. A batch job forced into an HTTP service, or a stateful singleton forced into an autoscaled service, fails in ways that look like application bugs.
- Cloud Run instances are disposable: the container file system does not persist after shutdown. State belongs in an external datastore.
- GKE pod-level success is not workload success. Check requests and limits, probes, node pressure and endpoints together.
- A zonal VM or node pool is one failure domain. Multi-zone needs a regional design, and multi-zone is not multi-region.

**Security**

- One workload, one service account, one narrow role. Do not reuse the default Compute Engine service account for new workloads.
- Avoid exported service account keys. Use attached service accounts, Workload Identity Federation, or GKE Workload Identity.
- Keep ingress internal unless public access is required and reviewed. Restrict administrative and debugging ports.
- Do not print credentials, tokens or full environment dumps.

**Performance and cost**

- Cold start is a latency and cost trade-off, not only a latency problem; a minimum instance count is a fixed cost.
- Network egress, cross-zone traffic, idle nodes and accelerators usually dominate surprise bills. Name the driver, not a price.
- Right-size before scaling out: an oversized VM or request hides a concurrency or query problem.
- Measure the load test result; do not quote an unmeasured throughput or savings number.

**Operations**

- Name the environment and project in every claim. A staging result is not a production guarantee.
- Keep the previous revision or version and its compatibility visible until the new one passes its window.
- Record the deploy marker so logs and metrics can be read against the change.
- Prefer infrastructure as code for repeatable runtime creation; hand off to `terraform` when that is the delivery path.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong runtime | Cold starts, timeouts or OOM under a request pattern the runtime cannot serve | Re-classify the request model and move the workload to a matching runtime rather than tuning blindly. |
| Scale to zero | First request after idle is slow or times out | Set a minimum instance or accept the latency; measure before and after. |
| Concurrency too high | Latency spikes or dependency connection exhaustion | Lower concurrency or add a pool/proxy; check the downstream limit. |
| Downstream saturation | The runtime scales but the database or API does not | Bound max instances; size the dependency; add backoff and retries. |
| Missing network path | Service cannot reach a private database or internal API | Confirm subnet, connector or Direct VPC, route, firewall and DNS before changing the runtime. |
| Over-broad identity | A workload can reach services it never uses | Replace the shared service account with a dedicated, narrowly scoped one. |
| Key leakage | A service account key is found in code, CI or an image | Treat as disclosed; disable and rotate first, then move to attached identity. |
| Zonal assumption | A design claims HA but the VMs or nodes sit in one zone | Verify placement; redesign regional or document the single-zone risk. |
| Cost drift | Idle minimums, egress or oversized nodes dominate the bill | Trace the fixed and variable components; right-size and set floors deliberately. |

When blocked, report the project, region, runtime, what could not be inspected, the remaining risk and which access or decision would unblock it. Never present an unrun command or load test as passed.

## Verification and completion criteria

Read-only checks, run only with permission:

- `gcloud run services describe SERVICE --region REGION` and `gcloud run revisions list` — service configuration and traffic split.
- `gcloud container clusters describe CLUSTER --zone ZONE_OR_REGION` and `kubectl get nodes,pods -A` — GKE mode, version, node pressure and workload state.
- `gcloud compute instances describe INSTANCE --zone ZONE` and `gcloud compute instance-groups managed list` — VM and group state.
- `gcloud compute firewall-rules list` and `gcloud compute networks subnets describe SUBNET --region REGION` — the network path.
- `gcloud iam service-accounts get-iam-policy SA_EMAIL` and `gcloud projects get-iam-policy PROJECT_ID` — workload identity and its roles.

Complete when:

1. The workload contract (request model, state, latency, failure tolerance) is written down.
2. One runtime is selected with the deciding constraint, and the alternatives rejected for stated reasons.
3. Scaling floor, ceiling, signal and dependency limits are stated.
4. Ingress, egress and identity are designed with the firewall, route and role they depend on.
5. Cost and operational drivers are named without fabricated prices.
6. Rollout, health signal, rollback and data-loss boundary are stated.
7. Checks actually run are distinguished from inferred claims, and the change is left to the user.

## Related first-party skills

- `gcp` — project, region and service context for the choice.
- `gcp-data` — database, queue and storage design the runtime depends on.
- `gcp-operations` — IAM, monitoring, budgets and reliability once the runtime exists.
- `kubernetes`, `kubernetes-workloads`, `kubernetes-networking`, `kubernetes-security`, `kubernetes-operations` — GKE workload design and troubleshooting.
- `docker`, `docker-images`, `docker-security` — image build, entrypoint and runtime hardening.
- `terraform`, `terraform-changes` — repeatable runtime infrastructure and plan review.
- `cloud-architecture`, `cloud-reliability`, `cloud-cost` — provider-neutral design, resilience and billing.
- `networking`, `networking-topology`; `observability`, `reliability`, `reliability-rollback` — network path, telemetry and rollback.

Load only the skill that owns the next layer. If a related skill is unavailable, apply this skill's method, state the gap and do not invent its procedure.

## External recommendations

None. Runtime choice depends on the workload contract, project, region and budget, and no verified external skill in the catalog applies to Google Cloud compute. The first-party fallback is this skill and its references. No third-party manifests, charts or scripts are bundled.

## Sources

Opened 2026-12-08. Provider pages change; re-check against the live project and the installed CLI.

- Google Cloud, Compute Engine overview: https://cloud.google.com/compute/docs/overview
- Google Cloud, Regions and zones: https://cloud.google.com/compute/docs/regions-zones
- Google Cloud, What is Cloud Run (services, jobs, worker pools, instances): https://cloud.google.com/run/docs/overview/what-is-cloud-run
- Google Cloud, GKE overview (Autopilot vs Standard): https://cloud.google.com/kubernetes-engine/docs/concepts/kubernetes-engine-overview
- Google Cloud, Functions overview (Cloud Run functions and 1st gen): https://cloud.google.com/functions/docs/concepts/overview
- Google Cloud, VPC overview: https://cloud.google.com/vpc/docs/overview
- Google Cloud, Google Cloud CLI release notes — latest 594.0.1 (2026-11-21): https://cloud.google.com/sdk/docs/release-notes

## Reference map

| File | Load when |
|---|---|
| [Runtime selection](references/runtime-selection.md) | You must choose among GKE, Cloud Run, Compute Engine and functions, or justify moving a workload. |
| [Scaling and capacity](references/scaling-and-capacity.md) | You are setting floors, ceilings, concurrency, node pools or instance sizes. |
| [Networking and identity](references/networking-and-identity.md) | The workload must reach a VPC, database or API, or you are designing service accounts. |
| [Failure modes](references/failure-modes.md) | A runtime is slow, expensive or failing and you must separate fit, scaling, network and identity causes. |
| [Sources](references/sources.md) | You need the dated source register and version caveats. |
