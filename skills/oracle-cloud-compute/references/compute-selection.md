# Compute selection

Load when you must choose an OCI runtime for a workload before sizing or networking.

## Decision table

| Need | First choice | Alternative | Why |
|---|---|---|---|
| Short event handler, webhook, cron | Functions | OKE job | No servers; billed per execution |
| Containerized API with rollouts | OKE | Container Instances, Compute | Scheduling, scaling, service discovery |
| One container, no cluster | Container Instances | Compute with Docker | Less operational surface than OKE |
| Full OS control, kernel tuning | Compute VM | Bare metal | Root access |
| Stateful service with block volumes | Compute | OKE with persistent volumes | Simple volume attachment |
| GPU or HPC cluster | Compute GPU/HPC shapes | OKE GPU node pool | Shape availability and RDMA |
| Legacy app that cannot containerize | Compute | Dedicated VM host | Compatibility |
| Many identical stateless VMs | Instance pool | OKE | Pool + autoscaling without Kubernetes |

## Questions that change the answer

1. **Does it need a filesystem or kernel module?** If yes, Functions is out.
2. **Is it long-running or event-driven?** Long-running favors Compute or OKE.
3. **Is the team already container-native?** If not, OKE adds a skill cost.
4. **Does it need to scale to zero?** Functions and some OKE/container setups do; a VM does not.
5. **Is state involved?** Block volumes attach to Compute in the same AD; OKE needs a persistent-volume design.
6. **What is the failure model?** One VM is one failure domain; a pool across ADs is more resilient.
7. **What is the cost at expected load?** Compare idle OCPU-hours, cluster fees, and invocation volume, not list price alone.

## Anti-patterns

- Running a Kubernetes cluster for a single static container.
- Using Functions for a stateful or long-running worker.
- Spreading one logical service across every runtime "for flexibility".
- Choosing a GPU shape before confirming the framework supports the architecture.

## Boundary with siblings

- Storage and database behind the workload: `oracle-cloud-data`.
- Policy that lets the workload launch, pull images or read secrets: `oracle-cloud-operations`.
- Workload manifests, HPA and network policy on OKE: `kubernetes*`.
