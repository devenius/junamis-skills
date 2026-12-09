# Private management networks

## What the overlay decides

A management overlay decides **reachability**: which device may open a connection to which address and port. It does not decide **who** is using the device, which role they hold, or whether an action is allowed. Treat every overlay member as a network peer, not as an authenticated administrator.

The overlay is still valuable. It removes the admin plane from the public internet, gives device-level attribution, and lets you write narrow network policy. Keep it, then put authentication and authorization behind it.

## Reachability, identity and authorization

| Layer | Question | Typical owner |
|---|---|---|
| Overlay ACL | May this device reach this address and port? | Mesh control plane |
| TLS | Am I talking to the real service? | Proxy / certificate authority |
| Authentication | Who is this subject? | SSO gateway / IdP |
| Authorization | May this subject perform this action? | Admin application |
| Audit | What happened, by whom, from where? | Application and central logs |

A failure in one layer must not silently promote another. Overlay membership must not satisfy an application role, and a proxy identity header must not be accepted from a non-proxy peer.

## Choosing a control plane

| Requirement | Suitable shape | Watch |
|---|---|---|
| Small team, managed identity, low operations | Hosted mesh | Policy breadth, key expiry, shared users, vendor dependency |
| Organization must own coordination and policy | Self-hosted control plane | HTTPS, database and signing-key backup, upgrade path, one maintainer |
| Two sites or servers, static peers | Plain WireGuard | Key distribution, no revocation UI, routing symmetry, `AllowedIPs` breadth |
| Existing cloud network | Cloud VPN or private link | Route overlap, IAM, audit trail |
| No client on the device | Bastion or jump host | Shared accounts, session recording, host hardening |

Keep the smallest topology that meets the requirement. A second control plane is a second thing to back up, upgrade and break.

## Address and route planning

- Inventory CIDR space before advertising: office, cloud VPC, lab, container networks, database subnets. Overlap produces selective unreachability that looks like a firewall bug.
- Advertised, approved, accepted and permitted are four separate states. Check all four.
- Prefer the most specific route and advertise it from every candidate router; do not rely on fallback.
- A subnet router that SNATs hides the client address from the admin app. Keep SNAT unless the app needs the real client, and add the return route when disabling it.
- Record exit-node use explicitly. It changes egress, DNS and geolocation for admin traffic.

## Identity and policy

- Humans should use SSO identities and groups; servers and automation should use tags and short-lived keys.
- Avoid shared user accounts. They destroy attribution in overlay and application logs.
- Start default-deny, then add the narrowest grant for the admin host and port. Audit broad `*:*` grants and rules that permit management ports.
- Separate the admin-plane tag from the application-plane tag. An app server should not automatically reach the database console.
- Keep the policy file in version control with review and a rollback copy.

## Key lifecycle

- Decide which devices may disable expiry: admin hosts and routers that are hard to reauthenticate. Every exception is a standing risk.
- Lost or retired devices must be removed promptly; a disabled device is not the same as a deleted one.
- Auth keys for automation are credentials: scope by tag, prefer ephemeral or short-lived keys, and rotate.
- Control-plane compromise is access compromise even when traffic is end-to-end encrypted, because the control plane distributes keys and policy.

## Data ownership and backup

| Data | Owner | Backup |
|---|---|---|
| Device keys and node registry | Control plane | Yes, with restore test |
| Policy file | Operator / version control | Yes, in Git and a copy |
| Control-plane database | Control plane | Yes, encrypted, off-host |
| Audit and admin logs | Log platform | Per retention policy |
| SSO users, sessions, MFA | Gateway / IdP | Yes, with encryption keys |

Back up the policy separately from the database so a bad policy can be reverted without a full restore. Restore the control plane into a scratch environment before relying on it.

## Failure and trade-offs

- **Control-plane outage**: existing peers may keep working, but new nodes and logins may not. Keep a console or out-of-band path to the admin host.
- **Key loss or expiry**: admin access disappears. Plan reauthentication and a spare credential before enforcement.
- **ACL mistake**: either lateral reach or total lockout. Canary changes and test denied paths.
- **Convenience versus dependency**: the overlay is one more service that can fail. The break-glass path must not traverse it.

## Verification

- `tailscale status`, `tailscale ip -4` and policy review on the relevant nodes, or `wg show` with keys redacted for WireGuard.
- Positive test from an allowed group and negative test from a disallowed device.
- A key-expiry or device-removal drill on a non-critical device.
- Confirm the admin app still asks for authentication when the request arrives over the overlay.
