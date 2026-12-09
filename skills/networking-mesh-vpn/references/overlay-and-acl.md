# Overlay and access policy

## What a mesh overlay is

A mesh overlay is a virtual network built from encrypted point-to-point links between nodes. Each node gets a stable overlay address, and the control plane distributes the public keys, addresses and policy needed for nodes to find and authenticate each other. Tailscale and Headscale use WireGuard as the data plane; plain WireGuard is the same data plane without the identity and coordination layer.

The useful mental model has three planes:

| Plane | Function | Examples |
|---|---|---|
| Identity/control | Who a node is, what it may reach, how policy is distributed | SSO login, node keys, tailnet policy file, Headscale database |
| Coordination | How nodes discover each other and negotiate paths | Tailscale coordination service, Headscale, DERP map |
| Data | The encrypted packets between peers | WireGuard tunnels, direct paths, DERP relays |

The data plane is end-to-end encrypted between peers. The control plane does not need to carry payload traffic, but it distributes keys and policy, so its compromise or misconfiguration changes who can reach what. Protect control-plane accounts, API keys and databases accordingly.

## Identity model

- **Users** come from the IdP/SSO provider. Their identity is only as strong as the IdP session, so MFA and device posture belong to the IdP.
- **Groups** aggregate users and are the preferred selector for human access.
- **Tags** identify non-human workloads and servers. Tagged devices have key expiry disabled by default, which is convenient and also means a stale tag is durable access.
- **Autogroups** are built-in selectors such as `autogroup:self`, `autogroup:member` and `autogroup:internet`. They are broad by design; use them deliberately.
- **Auth keys, OAuth clients and API keys** are credentials for automation. Prefer short-lived or ephemeral keys, scope them to one role, and store them outside the repository.

A shared user account collapses attribution and makes least privilege impossible. Use one identity per person and tags for shared services.

## Grants versus ACLs

Tailscale's current policy syntax is **grants**; ACLs remain supported for compatibility. A grant names sources, destinations and the capabilities permitted at the network or application layer. A legacy ACL expresses similar network rules with a different shape. The model is default-deny: absent a rule, a connection is denied.

Policy review checklist:

1. Is the default truly deny, or is there a broad allow near the top?
2. Do any rules target `autogroup:member`, `*` or an entire RFC1918 range?
3. Are management ports (22, 443 admin, 2375/2376, 6443, 9000/9443) reachable by groups that do not administer them?
4. Are `autoApprovers` narrow? Auto-approval bypasses the human check on a route or exit node.
5. Does `autogroup:internet` exist only for devices that should use an exit node?
6. Is Tailscale SSH intentionally granted, with the right users and check mode?
7. Is there a test from a disallowed identity that proves the rule does not leak?

## Reachability is not authorization

The tailnet answers "can this device open a connection". It does not answer "may this person perform this action". Once a connection is allowed, the application sees a normal HTTP/TCP client and must enforce its own authentication, authorization, tenancy and audit.

Failure patterns that the overlay cannot prevent:

- A compromised laptop already authenticated to the tailnet.
- A shared account used by several contractors.
- An over-broad grant that exposes an admin UI to all members.
- A leaked application password used from an allowed host.
- A malicious process on a host that is allowed to reach the database.
- A subnet router that exposes more than the intended range.

Defense in depth for a private admin surface: overlay grant for the network path, SSO with MFA at the application, role-based authorization inside the application, and an audit log of both network and application events. Removing any one layer should still leave a real control.

## Tags and ownership

Use tags for servers and services so access does not depend on one employee's account. Define a tag owner and a purpose. Review tag membership when a service is retired. Because tagged devices default to no key expiry, pair tags with an inventory and a removal procedure.

## Policy change safety

- Keep the policy file in version control and review the diff.
- Export or copy the current policy before editing.
- Test with a canary identity first, not with the administrator account you need for rollback.
- Keep an out-of-band path (console, another admin, physical access) in case a policy locks you out.
- Record the intent of each rule as a comment or in the change description; unexplained rules are never removed.
