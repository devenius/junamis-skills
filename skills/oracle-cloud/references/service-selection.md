# Service selection

Load when a request is broad or unclassified and you must choose an OCI service and the owning child skill before acting.

## Selection order

1. **Find the resource in the request.** Instance, volume, bucket, database, cluster, function, network, policy, budget, quota, log or metric.
2. **Find the lifecycle stage.** Create, configure, run, observe, cost, recover or retire.
3. **Choose the OCI service** that natively owns that resource and stage.
4. **Choose the child capability** that owns the procedure: compute, data or operations.
5. **Add cross-domain skills** only when the task needs them (see the family SKILL.md table).

## Common request to service map

| Request | OCI service | Child |
|---|---|---|
| Launch or resize a VM, choose a shape, boot volume | Compute | `oracle-cloud-compute` |
| Set up a VCN, subnet, security list or NSG | Networking | `oracle-cloud-compute` |
| Run containers without managing nodes | Kubernetes Engine (OKE) or Container Instances | `oracle-cloud-compute` |
| Run a small event handler or cron job | Functions | `oracle-cloud-compute` |
| Store files or unstructured data | Object Storage | `oracle-cloud-data` |
| Attach a disk to an instance | Block Volume | `oracle-cloud-data` |
| Relational database (Oracle) | Autonomous AI Database or Base Database | `oracle-cloud-data` |
| MySQL with analytics accelerator | MySQL HeatWave | `oracle-cloud-data` |
| Key-value, JSON or table documents | NoSQL Database | `oracle-cloud-data` |
| Encryption keys and vaults | Key Management / Vault | `oracle-cloud-data` |
| Who can do what | IAM | `oracle-cloud-operations` |
| Spend guardrail | Budgets | `oracle-cloud-operations` |
| Hard compartment limit | Compartment Quotas | `oracle-cloud-operations` |
| Metrics, alarms, logs | Monitoring and Logging | `oracle-cloud-operations` |
| Delete and prove it is gone | Resource lifecycle and work requests | `oracle-cloud-operations` |

## Deciding between children when a task spans two

Pick the child that owns the **irreversible or risky decision**, then let the others inform it:

- Creating an instance needs compute (shape) and networking (subnet, security). The shape and firewall decision is compute; the policy that lets the caller launch is operations.
- Putting a database in a private subnet needs data (the database) and compute (the network path). The database choice is data; the VCN and NSG change is compute.
- Deleting a stack needs operations (termination verification) even when the resources were created by compute or data.

## When to load the family instead of a child

- The stack is not identified yet, or the request crosses compute, data and operations.
- You need the tenancy, region or compartment model before you can classify the work.
- The caller asks a comparison question across OCI services or across clouds.

Do not load every child. A family skill is a selector, not a bundle.
