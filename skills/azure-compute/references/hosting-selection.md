# Hosting selection

## When to load this reference

Load when you must choose or defend a compute hosting model, or explain why one was rejected.

## Decision axes

| Axis | Question that eliminates options |
|---|---|
| Runtime control | Do you need the OS, a kernel module, a custom agent or a licensed engine that only runs on a VM? |
| Orchestration API | Do you need the Kubernetes API, custom controllers or CRDs? Only AKS gives it directly. |
| Container versus code | Is the deliverable a container image, or code that the platform runs? |
| Event model | Is the workload driven by triggers and bindings, or does it serve requests? |
| State | Does it need local durable state, sticky sessions or a stable disk? |
| Scaling shape | Does it need scale-to-zero, rapid event burst, steady capacity, or manual control? |
| Network | Does it need private ingress, VNet egress, hybrid connectivity or a fixed egress IP? |
| Team | Is there Kubernetes expertise and on-call capacity to own a cluster? |
| Cost | Is usage steady enough to justify reserved capacity, or spiky enough that consumption wins? |

## Model notes

- **App Service** is PaaS for web apps and APIs. It runs code or containers on a shared plan, offers deployment slots and built-in autoscale, and is the simplest fit for a conventional HTTP service.
- **Container Apps** is serverless containers built on Kubernetes without exposing the API. It supports KEDA scalers, HTTP and CPU/memory scaling, revisions and traffic splitting. Apps that scale on CPU or memory cannot scale to zero.
- **AKS** is managed Kubernetes with API access and a control plane managed by Azure. It is the right choice only when the team needs the Kubernetes surface and can operate it; the compute decision guide notes production clusters require multiple nodes.
- **Functions** is FaaS with triggers and bindings. The hosting plan changes scaling, timeout, networking and cost more than the function code does.
- **Virtual machines** give full control at the highest operational cost. Use them when a constraint genuinely requires an OS.

## Common pairings

| Workload | Default | Choose otherwise when |
|---|---|---|
| Public HTTP API | App Service or Container Apps | You need Kubernetes controllers, or a legacy Windows stack on a VM |
| Event processing | Functions (Flex Consumption) | Sustained high throughput needs a dedicated plan, or containers need custom dependencies |
| Background worker | Container Apps jobs or Functions | Long-running stateful work needs a VM or AKS with StatefulSets |
| Microservices with service mesh | AKS or Container Apps | You do not need the mesh or the Kubernetes API, so Container Apps is simpler |
| Legacy lift-and-shift | Virtual machines | The app is already cloud-optimized and can move to PaaS |

## Anti-patterns

- Choosing AKS because it is "more production" while lacking a cluster team.
- Choosing Functions for steady, latency-critical traffic and paying in cold starts.
- Choosing VMs for a standard web app and inheriting OS patching.
- Choosing a model before recording the hard constraints.
- Quoting a scale limit from a sample instead of checking the subscription's quota.

## Sources

Opened 2026-12-08.

- Microsoft, *Choose an Azure Compute Service* https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/compute-decision-tree
- Microsoft, *Azure Functions Scale and Hosting* https://learn.microsoft.com/en-us/azure/azure-functions/functions-scale
- Microsoft, *Azure Container Apps overview* https://learn.microsoft.com/en-us/azure/container-apps/overview
