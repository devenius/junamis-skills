---
name: oracle-cloud-compute
description: "Choose and operate OCI compute: Compute instances versus Kubernetes Engine (OKE) versus Functions, shape and OCPU sizing, boot volumes, instance pools and scaling, VCN subnets and security lists versus network security groups, and the cost and operational trade-offs between them. Use for launches, resizes, container or serverless placement, and instance networking on Oracle Cloud Infrastructure. Read-only advice; the user applies changes."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: oracle-cloud
  category: infrastructure-devops
  kind: capability
---

# OCI compute

## Purpose and activation

Outcome: a compute decision whose runtime (VM, OKE or Functions), shape, image, boot volume, network path and firewall model are chosen and justified, with capacity and cost risks named. This capability owns shapes, boot volumes, VCNs and security lists for OCI.

Activate when:

- You must launch, resize, pool or retire a Compute instance.
- You must choose between Compute, OKE and Functions for a workload.
- You must size a shape (OCPU and memory) or pick an image and boot volume.
- You must place an instance in a VCN, subnet, security list or NSG.
- You must scale a workload and decide between vertical resize, instance pools and OKE autoscaling.
- A network or firewall symptom is tied to an instance's VNIC.

## When not to use

- **The task is block or object storage, database or vault.** Use `oracle-cloud-data`.
- **The task is IAM policy, budget, quota, monitoring or incident.** Use `oracle-cloud-operations`.
- **The broad tenancy, region or service question is unresolved.** Start with `oracle-cloud`.
- **The cluster's workloads, RBAC or network policy are the subject.** Use `kubernetes*`; this skill covers provisioning the cluster and its nodes.
- **The change is Terraform.** Use `terraform*` for plan safety.
- **The task is provider-neutral container or VM design.** Use `cloud-architecture` or `devops-infrastructure`.

## Project discovery

OCI shapes and capacity change continuously. OCI CLI 3.98.x is the reference CLI (CHANGELOG 3.98.0, 2026-12-08); confirm `oci --version`. Establish:

| Area | What to find |
|---|---|
| Region and AD | Target region, AD name for this tenancy, and whether the region has one or three ADs. |
| Shape | `oci compute shape list --compartment-id <c> --availability-domain <ad>`; the shapes actually available and their OCPU/memory bounds. |
| Workload | CPU, memory, GPU, local disk, latency, burst versus steady, OS and architecture (x86 or Arm). |
| Image | Platform image or custom image, its release date and flexible-shape compatibility. |
| Boot volume | Size, performance level, whether it survives termination, and encryption key. |
| Network | VCN, subnet (regional or AD-specific), public or private, route table, security list, NSG, public IP. |
| Scaling | Instance pool, autoscaling policy, OKE node pool, or manual resize. |
| Access | SSH key or bastion, instance principal, and the IAM policy that allows launch. |
| Limits and cost | Compute limits in the region, compartment quota, and the cost shape of the runtime choice. |
| Acceptance | The measurable outcome: responding service, throughput, failover, or clean teardown. |

Do not assume capacity. A shape listed in documentation may be unavailable in a region or AD, and A1 Arm capacity is commonly constrained.

## Workflow

1. **Discover.** Record region, AD, available shapes, image, VCN and subnet, and the caller's effective policy.
2. **Choose the runtime** with the table below. Do not default to VMs for everything.
3. **Size the shape.** Start from measured demand, choose a flexible shape, set OCPU and memory, and note that network bandwidth scales with OCPU on most flexible shapes.
4. **Choose the image and boot volume.** Match the shape's architecture; size the boot volume for images and logs; decide whether the boot volume persists after termination.
5. **Place it in the network.** Pick a regional subnet where possible, a private subnet for back ends, and decide the firewall model (NSG preferred, security list for subnet-wide rules).
6. **Plan scaling.** Choose vertical resize, instance pool with autoscaling, or OKE node autoscaling; state the trigger and the ceiling.
7. **Check limits and cost.** Confirm Compute limits, quota, and the OCPU-hour and storage drivers of the bill.
8. **Verify.** Launch in a non-production compartment, check the VNIC and firewall, then record what was and was not tested.

## Compute versus OKE versus Functions

| Criterion | Compute (VM or bare metal) | OKE (managed Kubernetes) | Functions (serverless) |
|---|---|---|---|
| Control | Full OS and network control | Container orchestration; node control varies by node type | Code only; no servers |
| Ops burden | You patch and scale | Oracle manages the control plane; node patching depends on node type | Oracle manages runtime and scaling |
| Long-running service | Good | Good | Poor fit |
| Bursty or event work | Over-provisioned | Good with autoscaling | Good; billed per execution |
| Container-native team | Possible but manual | Best fit | For small handlers |
| Stateful workload | Good with block volumes | Needs persistent-volume design | Poor fit |
| Cost driver | OCPU-hours plus storage, even when idle | Cluster plus nodes plus load balancers | Invocations and execution time |

Decision defaults:

- Use **Functions** for short, event-driven, stateless handlers and scheduled jobs.
- Use **OKE** when the workload is already containerized and needs scheduling, scaling and rollout.
- Use **Compute** for full OS control, stateful services, specialized shapes, or simple long-running workloads.
- Use **Container Instances** for a container without a cluster when that is simpler than OKE.

## Shapes

A shape template fixes OCPU, memory and other resources. Key facts from the Compute Shapes page (2026-12-08):

- **OCPU** is a physical core; on x86 one OCPU is two vCPUs. On Arm A1 one OCPU is one core, and on A2/A4 one OCPU is two cores.
- **Flexible shapes** let you choose OCPU and memory at launch and resize later; examples include `VM.Standard.E4.Flex`, `VM.Standard.E5.Flex`, `VM.Standard.E6.Flex`, `VM.Standard.A1.Flex` and `VM.Optimized3.Flex`.
- **Standard** shapes balance cores, memory and network. **Dense I/O** shapes add local NVMe. **GPU** shapes serve accelerated work. **Optimized/HPC** shapes serve high-frequency or cluster networking.
- Memory limits are shape-specific (for example, a per-OCPU maximum with a total cap). Read the current table rather than quoting a number from memory.
- Previous-generation shapes remain supported but may have limited capacity in high-demand regions.

Always confirm with `oci compute shape list`; the documentation table is a catalog, not a capacity guarantee.

## Networking

- A **VCN** is a regional private network with CIDR blocks, gateways, route tables, security rules and DHCP options. Allowed VCN size is /16 to /30.
- A **subnet** is AD-specific or regional; Oracle recommends regional subnets. It has one route table, one or more security lists and a DHCP option set.
- **Security lists** apply to every VNIC in a subnet. The default security list includes SSH ingress on port 22 and all egress; it does not include RDP or ping.
- **Network security groups (NSGs)** apply to selected VNICs and are the recommended firewall model for most cases. A VNIC can be in up to five NSGs. Some services do not yet support NSGs.
- A packet is allowed if any applicable rule allows it. Stateful rules track return traffic; mixing stateful and stateless rules for the same traffic is a common error.
- Gateways: **internet gateway** for public ingress and egress, **NAT gateway** for egress without ingress, **service gateway** for private access to Object Storage and other Oracle services, **DRG** for on-premises and cross-VCN, **LPG/RPC** for VCN peering.

```bash
oci network vcn list --compartment-id <c>
oci network subnet list --compartment-id <c> --vcn-id <vcn>
oci network security-list list --compartment-id <c> --vcn-id <vcn>
oci network nsg list --compartment-id <c> --vcn-id <vcn>
```

## Scaling

- **Vertical**: change the shape's OCPU and memory; some shapes allow live resize, others require a stop. Check the instance's shape family first.
- **Horizontal with instance pools**: create a pool from an instance configuration, set size, and attach an autoscaling policy with a schedule or metric rule.
- **OKE node pools**: scale nodes with autoscaling; use cluster autoscaler or the OKE node-pool autoscaler. Pods scale separately with HPA/KEDA.
- **Functions**: scales automatically; design for concurrency limits and cold start.

State the trigger, minimum, maximum and cooldown. Autoscaling without a ceiling is a cost incident waiting to happen.

## Cost and operations trade-offs

- Compute bills OCPU-hours and memory-hours for flex shapes plus boot/block storage, whether or not the instance is busy. Stop or resize idle instances.
- OKE bills the cluster (basic versus enhanced differs), the worker nodes and any load balancers. A small workload can cost more on OKE than on one VM.
- Functions bills per invocation and execution time; a chatty function can cost more than a small always-on VM.
- Cross-AD and cross-region traffic, NAT gateway processing, and public egress are cost drivers; private service-gateway access is often cheaper.
- Operational burden is a cost too: OKE removes control-plane work but adds Kubernetes skills; Functions removes patching but constrains runtime and state.

## Correctness, security and operations

**Correctness**

- Match image architecture to shape (Arm images for A-series).
- Volume and instance must be in the same AD.
- Boot volume size must hold the image plus growth; resizing a boot volume may require partition work in the guest.
- Flexible-shape network bandwidth scales with OCPU; a large-memory, low-OCPU choice can be network-bound.

**Security**

- Private subnets for back ends; public IPs only where required.
- Prefer NSGs over subnet-wide security lists for least privilege, and do not open 0.0.0.0/0 to 22 or 3389.
- Use bastion or instance principal instead of distributing SSH keys.
- Encrypt boot and block volumes with a customer-managed key when required.
- Do not print SSH private keys or OCIDs of sensitive resources.

**Operations**

- Use instance pools for repeatable fleets, and tag instances for owner and environment.
- Keep the boot volume on termination only when you intend it; otherwise orphaned volumes accumulate.
- Record capacity risk: a successful launch today is not a guarantee of capacity tomorrow.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Shape unavailable | `Out of host capacity` | Try another AD or shape, request capacity, or use a different region; do not retry blindly. |
| Wrong architecture | Instance will not boot | Use an image matching the Arm or x86 shape. |
| Volume in another AD | Attach fails | Create or restore the volume in the instance's AD. |
| Default security list left open | SSH exposed to the internet | Replace with an NSG and narrow ingress; audit existing rules. |
| No route or gateway | No internet or no service access | Add the correct gateway and route rule; use a service gateway for OCI services. |
| Over-provisioned shape | High idle cost | Resize down; stop unused instances. |
| Autoscaling runaway | Cost spike | Set maximum size and cooldown; alert on pool size. |
| Lost boot volume | Data gone after termination | Set preserve-boot-volume where intended, and back up. |

## Verification and completion criteria

```bash
oci compute instance list --compartment-id <c>
oci compute instance get --instance-id <id>
oci compute shape list --compartment-id <c> --availability-domain <ad>
oci network vnic get --vnic-id <id>
oci network nsg rules list --nsg-id <nsg>
```

Complete when:

1. Region, AD, shape, image, boot-volume policy and OCPU/memory are stated with evidence.
2. The runtime choice (Compute, OKE, Functions) has a named reason and an alternative rejected.
3. Subnet, gateway, route, security list and NSG are known, and the exposed ports are intentional.
4. Scaling trigger, floor and ceiling are defined.
5. Limit and cost drivers are named, and a non-production launch or plan was verified.
6. What was not tested (capacity, failover, load) is recorded.

## Related first-party skills

- `oracle-cloud`: family entry for tenancy, region and service selection.
- `oracle-cloud-data`: storage, databases and vaults that attach to compute.
- `oracle-cloud-operations`: IAM, quotas, monitoring, termination verification.
- `kubernetes`, `kubernetes-workloads`, `kubernetes-networking`: operating workloads on OKE.
- `terraform`, `terraform-changes`: expressing the fleet as code and reviewing the plan.
- `networking`, `linux`: deep routing and guest-OS evidence.
- `cloud-architecture`, `devops-infrastructure`: provider-neutral design.

## External recommendations

None. Compute choices depend on region, capacity, tenancy, shape catalog and workload, so no generic external skill applies. The first-party fallback is this skill and its references. No third-party modules or scripts are bundled.

## Sources

- Oracle, Compute Shapes: https://docs.oracle.com/en-us/iaas/Content/Compute/References/computeshapes.htm — opened 2026-12-08.
- Oracle, Networking Overview: https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/overview.htm — opened 2026-12-08.
- Oracle, Security Lists: https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/securitylists.htm — opened 2026-12-08.
- Oracle, Network Security Groups: https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/networksecuritygroups.htm — opened 2026-12-08.
- Oracle, Kubernetes Engine overview: https://docs.oracle.com/en-us/iaas/Content/ContEng/Concepts/contengoverview.htm — opened 2026-12-08.
- Oracle, Functions overview: https://docs.oracle.com/en-us/iaas/Content/Functions/Concepts/functionsoverview.htm — opened 2026-12-08.

Shape catalogs, capacity and defaults change continuously. These pages were opened for this revision; no instance was launched and no network was changed.

## Reference map

| File | Load when |
|---|---|
| [Compute selection](references/compute-selection.md) | You are choosing Compute, OKE, Functions or Container Instances for a workload. |
| [Shapes and scaling](references/shapes-and-scaling.md) | You are sizing a shape, choosing an image or boot volume, or planning autoscaling. |
| [Networking and firewalls](references/networking.md) | You are placing an instance and choosing subnets, gateways, security lists or NSGs. |
| [Failure modes](references/failure-modes.md) | A launch, capacity, attach or connectivity failure is in front of you. |
| [Sources](references/sources.md) | You need the dated source register or version boundaries. |
