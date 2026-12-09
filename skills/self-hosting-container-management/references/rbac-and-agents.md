# RBAC and agents

Load when granting access to Portainer, choosing roles, or deciding between Agent and Edge Agent.

## Two different control layers

1. **Portainer access control:** which Portainer user may perform which operation on which Docker/Swarm/Kubernetes resource.
2. **Docker API power:** what the operation can do to the host once allowed.

RBAC narrows layer 1. It never narrows layer 2. A user allowed to create a container can ask for a privileged one unless the environment settings forbid it.

## Roles

In Business Edition the role hierarchy includes Environment Administrator, Operator, Helpdesk, Standard user and Read-only user. The permission matrix is per resource type (templates, stacks, services, containers, images, volumes, networks, configs, secrets, registries, host, Swarm).

- **Read-only** can view most resources and logs, but cannot create, edit, start, stop or delete.
- **Standard user** can create and edit the resources they have access to.
- **Operator / Helpdesk** sit between read-only and environment admin with narrower rights.
- **Environment Administrator** has full rights in one environment.

Community Edition does not have the full role hierarchy. Verify the edition before promising a role.

## Resource access control

- Administrators can set a resource to admin-only, public to all Portainer users, or restricted to teams/users.
- Stacks and services propagate their access to the resources they create.
- Resources created outside Portainer are `external` and admin-only by default; labels can grant access:
  - `io.portainer.accesscontrol.public`
  - `io.portainer.accesscontrol.teams=dev,prod`
  - `io.portainer.accesscontrol.users=bob,adam`
- Labels are set by whoever deploys the resource, so they are not a security boundary against a host-level attacker.

## Per-environment security settings

For non-administrators, restrict the operations that turn a container into host access:

- privileged mode;
- host PID namespace;
- device mappings;
- extra capabilities;
- bind mounts;
- use of stacks.

These are the settings that make RBAC meaningful. With them left open, a "standard" user is effectively root.

## Choosing an agent

| Factor | Standard Agent | Edge Agent |
|---|---|---|
| Connection direction | Agent listens, Portainer dials | Agent dials out to Portainer |
| Inbound port per node | `9001` | None |
| Best for | Trusted LAN, few nodes | Remote, untrusted or many nodes |
| Tunnel port | n/a | `8000` on Portainer |
| mTLS | Depends on deployment | BE only |

Portainer's FAQ: Edge is usually more secure because the scope of concern is the Portainer instance, not every agent. But the Edge join token is still a powerful secret, and the Portainer instance becomes the single high-value target.

## Agent security notes

- The Agent can mount `/:/host` for host-management features and needs the Docker socket. Treat every agent as a root-equivalent endpoint.
- Restrict `9001` to Portainer's address, not the whole network.
- Use TLS/mTLS where supported, and rotate join tokens if a node is retired or lost.
- A compromised agent is a compromised node; network placement matters.

## Review checklist

- Edition and role matrix are known, and no CE deployment claims BE-only controls.
- Most users are read-only; admin count is small and named.
- Resource access is restricted per team, not public by default.
- Non-admin environment settings disable privileged, host PID, devices, capabilities and bind mounts.
- Agent ports are reachable only from the intended peer.
- Join tokens and admin credentials are treated as secrets.
