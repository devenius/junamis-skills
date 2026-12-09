# Portainer model

Load when you need editions, ports, the data volume, deployment shape or the agent architecture.

## What Portainer is

A management plane in front of Docker, Swarm, Podman and Kubernetes. It authenticates its own users, applies its own access rules, and proxies requests to the container API. Portainer's security model is explicitly shared responsibility: it promises that every request is checked against the access you configured, but "within the access you grant, Portainer does not restrict what Docker or Kubernetes themselves allow an authorized user to do."

That sentence is the whole design constraint. Portainer's RBAC scopes *Portainer users*; it does not make the Docker API safe.

## Editions

| Aspect | Community (CE) | Business (BE) |
|---|---|---|
| Positioning | Homelab, learning, personal, non-production | Production and business-critical |
| Support | Community only, no official channel | Commercial |
| Release cadence | Periodic, not guaranteed | More frequent |
| Full RBAC role hierarchy | No | Yes |
| Edge Agent mTLS | No | Yes |
| Licence | zlib (repository) | Commercial |

CE is a real product, but it is not a production-supported one. Choosing CE for a multi-user or business system is an accepted risk that must be written down.

## Ports

| Port | Purpose | Notes |
|---|---|---|
| `9443` | HTTPS UI and API | Preferred; `30779` NodePort on Kubernetes |
| `8000` | Edge Agent tunnel server | Optional; only for Edge compute |
| `9001` | Standard Agent | Must be reachable from Portainer; `30778` NodePort |
| `9000` | Legacy HTTP | Only if explicitly enabled; avoid |

The Edge Agent needs no inbound port. The standard Agent does.

## Data volume

`portainer_data` is mounted at `/data`. It holds the database and configuration, and Git-based deployments clone repositories into it. Consequences:

- It is sensitive: it contains configuration and, depending on edition, stored credentials or secrets.
- It grows: large or many Git repositories can fill it.
- It must be backed up consistently. A copy taken while Portainer runs may be torn.
- It should live on low-latency, SSD-backed storage for larger installs (Portainer suggests roughly 3.5 MB/s, 30k IOPS, under 10 ms write latency).

Back up `/data` plus any external secrets, then restore into a scratch container of the same image version and validate.

## Deployment shapes

| Shape | Docker access | Exposed |
|---|---|---|
| Single host, socket mounted | Full local daemon | `9443` |
| Portainer + standard Agents | Portainer to `9001` on each agent | `9443`, `9001` per agent |
| Portainer + Edge Agents | Agents dial out | `9443`, `8000` on Portainer |

The documented install mounts `/var/run/docker.sock`. `--privileged` is documented as required only when SELinux is enabled; do not turn off SELinux to avoid it without recording the decision.

## Agent versus Edge Agent

- **Standard Agent:** listens; Portainer connects to it. Simple on a trusted network, but every agent needs a reachable port.
- **Edge Agent:** connects outbound to Portainer, polls, and opens a tunnel on demand. Portainer's FAQ calls Edge usually more secure because only the Portainer instance needs exposure. Use mTLS on BE for internet-facing Edge.
- The plain Agent is described as legacy with fewer edge features.
- Join tokens and Edge keys are secrets: they authorize an environment.

## Bootstrap behaviour

- New instances require a setup token, retrieved from the logs, since Portainer 2.43 / 2.39.4. It exists to stop a fresh instance being claimed by someone else.
- The admin user must be created within five minutes or the instance times out for security.
- `--setup-token`, `--no-setup-token`, `--admin-password` and `--admin-password-file` change this. `--no-setup-token` is only for a network you fully control.

## Version notes

Portainer CE/BE 2.45.4 LTS was released 2026-11-19 and supports specific Docker, Kubernetes and Podman versions. Check the requirements table for your environment rather than assuming the newest Docker is supported.
