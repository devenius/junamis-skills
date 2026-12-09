---
name: production-architecture-private-access
description: "Design and review the private administrative access path for production systems: a management overlay, a TLS reverse proxy, an authentication gateway and the admin applications behind them. Use when deciding how operators reach admin panels, how trusted proxy headers are set, how SSO gates privileged tools, or how to test that private reachability, header trust and authentication cannot be bypassed."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: production-architecture
  category: infrastructure-devops
  kind: capability
---

# Production architecture: private access

## Purpose and activation

This skill composes the administrative plane of a deployment: the private path an operator uses to reach dashboards, the proxy that terminates TLS and normalizes headers, the gateway that authenticates the operator, and the admin applications that still own authorization and audit. The outcome is a documented access chain where every hop states what it asserts, what it strips, and how a bypass would be detected.

Activate when:

- Admin panels, database consoles, metrics dashboards or control-plane UIs are reachable from more than one network.
- You are adding a mesh overlay, VPN, bastion or jump host in front of management services.
- A reverse proxy sets `X-Forwarded-For`, `Forwarded`, `X-Real-IP` or identity headers consumed by an admin app.
- An SSO or forward-auth gateway is being placed in front of self-hosted admin tools.
- You must decide whether "it is only on the VPN" is sufficient protection.
- You are reviewing an existing admin path for header spoofing, direct-origin access or missing MFA.
- You need a backup, restore or break-glass plan for the access path itself.

## When not to use

- **General mesh or WireGuard design, routes, exit nodes or tailnet policy mechanics.** Use `networking-mesh-vpn`; this skill consumes its overlay and states what the overlay does not authorize.
- **Proxy TLS, ACME, header hygiene in depth, or request smuggling.** Use `reverse-proxy-security`; this skill decides where the proxy sits and what the access chain trusts.
- **Authelia deployment, session storage, OIDC provider or access-control syntax.** Use `authentication-sso-gateway`.
- **Application identity model, roles, sessions or OAuth/OIDC client flows.** Use `authentication`, `authentication-authorization` or `authentication-oauth-oidc`.
- **Database administration, private database networking or observability backends.** Use `production-architecture-data-observability`.
- **Single-host Compose topology, resource limits or reverse-proxy routing as such.** Use `production-architecture-single-host` or `reverse-proxy-routing`.
- **Environment promotion and rollback.** Use `production-architecture-environments`.
- **Live penetration testing against a running system.** Out of scope without written authorization and an isolated target.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Operators | Humans, groups, contractors, service accounts; which admin surface each may use. |
| Overlay | Product and version, control plane owner, policy file, tags, routes, key expiry, exit nodes. |
| Admin surfaces | Every URL, host, port, owner, sensitivity, current auth, export and write capability. |
| Proxy | Product and version, listeners, TLS termination, trusted peers, header set/strip behavior. |
| Auth gateway | Product and version, integration mode, default policy, user backend, MFA, session store. |
| Trust path | Each hop that can assert client IP, scheme, host or user identity. |
| Origin exposure | Whether the admin app is reachable directly, on which interface, and from where. |
| Data | What admin views expose, what can be exported, retention and redaction. |
| Credentials | Device keys, SSO secrets, TLS keys, app admin accounts, database admin roles; owners and storage. |
| Audit | Where auth, policy and admin actions are logged; retention; who can read logs. |
| Backup | Overlay policy/state, SSO database and keys, proxy config and certificates, app data. |
| Acceptance | Required MFA, allowed roles, lockout tolerance, recovery time, audit retention. |

## The access chain and its trust boundaries

```text
operator device
  -> private overlay            encrypted path, device identity, ACL
    -> admin host or jump
      -> reverse proxy          TLS, header strip/set, rate limits, logs
        -> authentication gateway   authn, MFA, coarse policy, session
          -> admin application      authz, CSRF, audit, read-only default
            -> managed service or database
```

Every arrow is a trust boundary; the pattern record states what each hop may assert.

## Pattern record

| Field | Record |
|---|---|
| Use cases | Admin planes spanning hosts; remote operators; panels with weak native auth; consolidating SSO and MFA. |
| Non-use cases | A public app with no admin surface; overlay-only design; database internals; environment promotion. |
| Component responsibilities | Overlay: reachability and device identity. Proxy: TLS and one header-normalizing edge. Gateway: authn, MFA, coarse policy. App: authz, CSRF, audit. |
| Alternatives | Hosted or self-hosted mesh, WireGuard, cloud VPN or bastion; forward-auth, OIDC proxy or full IdP; private-only versus public plus SSO. |
| Trust boundaries | Overlay asserts a device and route, not a user. Proxy asserts the listener. Gateway asserts a subject and coarse policy. App asserts a role and records the action. |
| Network topology | Operator device to overlay to admin host or jump to TLS proxy to auth gateway to admin app to managed service; no direct origin path. |
| Data ownership | Control plane owns device keys and policy; gateway owns users, sessions and MFA state; proxy owns access logs; app owns domain data and audit. |
| Credential management | Per-service least privilege for device and auth keys, SSO secrets, TLS keys, app admin accounts and database admin roles; separate owners, rotation and revocation. |
| Failure handling | Fail closed for admin when the gateway is unavailable; keep break-glass outside overlay, proxy and gateway; canary a bad policy before reverting. |
| Resource requirements | Overlay and gateway are light; size the admin host for logs, sessions and TLS state; cap large queries and exports. |
| Trade-offs | Private-only is simple but invisible to app policy; SSO centralizes control but becomes an availability single point; public plus SSO is convenient but enlarges exposure; header identity fits legacy apps but risks spoofing. |
| Testing | Denied and allowed overlay paths; unauthenticated, one-factor, wrong-role and forged-header requests; direct-origin refusal; TLS and cookie checks; restore drill. |
| Deployment verification | An observed origin request, audit entries for read and write, a valid certificate, no default credentials, and a break-glass exercise. |
| Backup and recovery | Overlay policy and state, gateway database plus encryption/session/JWT secrets, proxy config and certificates, app data; restore into a scratch instance and log in. |
| Related skills | `networking-mesh-vpn`, `reverse-proxy-security`, `authentication-sso-gateway`, `authentication-authorization`, `security-secrets`, `production-architecture-data-observability`. |
| External recommendations | None; no matching entry in `catalog/external-skills.yaml` as of 2026-12-09. |

Choose the smallest topology that satisfies the requirement. Move to a stronger one when a trigger appears: contractors need access, the panel becomes internet-reachable, multiple teams share it, regulated data is visible, or availability requires surviving the loss of one gateway. Record the trigger that would force the redesign rather than upgrading pre-emptively.

## Workflow

1. **Classify the admin surfaces.** For each: who needs it, read-only or write, what data it shows, what happens if it is compromised. A production database console is not the same risk as a read-only metrics page.
2. **Write reachability and identity statements.** Example: "An on-call engineer on a managed laptop reaches the production admin panel over the overlay, authenticates with SSO and MFA, and gets a read-only role; writes require a second approver." Avoid "set up a VPN."
3. **Establish the private path.** Default-deny policy, named groups and tags, no shared user accounts, reviewed routes, and a key-expiry decision. Verify one allowed and one denied path from real devices.
4. **Terminate TLS everywhere credentials travel.** The proxy, portal, gateway and admin app all need valid names and certificates. Plain HTTP on a private network is still plaintext to every device and process on that network.
5. **Normalize headers at exactly one edge.** Strip client-supplied `X-Forwarded-For`, `Forwarded`, `X-Real-IP` and any identity header on entry; set them from the observed connection; trust them only from the exact proxy addresses. Bind the origin to the proxy address or an internal network so the app cannot be reached around it.
6. **Place the authentication gateway in front.** Default-deny policy, MFA for admin surfaces, HTTPS-only portal, shared session store when more than one instance exists, and a documented cookie domain.
7. **Harden the admin application itself.** No default credentials, unique accounts, explicit roles, CSRF protection, `Secure`/`HttpOnly` cookies, rate limits, and audit of both reads and writes. Turn exports off unless a need is recorded.
8. **Assign credential ownership.** Device keys, gateway secrets, TLS keys, app admin accounts and database roles each need an owner, a storage location, a rotation path and a revocation path. Never share one root credential across services.
9. **Decide failure behavior.** Admin access should fail closed when authentication is unavailable. Provide a break-glass path that does not depend on the same overlay, gateway and proxy, with physical or console access, an owner, and audit.
10. **Default to read-only production administration.** Use a read-only role for inspection. Destructive actions need explicit approval, a pre-change snapshot and a named operator.
11. **Instrument the path.** Alert on auth failures, policy changes, new device or admin keys, certificate expiry, gateway errors and impossible forwarding values. Keep logs long enough to investigate.
12. **Back up and rehearse.** Overlay policy and control-plane state, gateway database plus encryption and session secrets, proxy configuration and certificates, and admin-app data. Restore into a scratch instance and log in through the restored path.
13. **Test bypass and lockout.** Unauthenticated, unauthorized, forged-header, direct-origin, one-factor and expired-key cases. Then test the break-glass path.
14. **Record evidence.** Each control gets a command or observation, its result and its date. Unverified controls are listed as residual risk, not assumed.

## Correctness, security and operations

**Correctness**

- The proxy, gateway and app must agree on scheme, host, client IP and session cookie domain, or redirects and logins loop.
- A header set by one hop and appended by the next has ambiguous meaning. Decide overwrite versus append per header and test the result at the origin.
- Rule order decides policy. The first matching gateway or overlay rule wins; read the list top to bottom.

**Security**

- Private reachability is not authentication. Repeat this in every design review; a compromised device or a local process inherits the overlay path.
- `X-Forwarded-For` is client-controlled unless a trusted hop overwrites it. A gateway network rule that reads the left-most value can be satisfied by a forged header.
- Identity headers (`Remote-User`, `X-Auth-Request-User` and equivalents) are for proxy-to-app traffic only. Never return them to the browser, and make the app trust only the proxy's address.
- Admin panels need authentication, authorization, TLS and audit together. Any one missing changes the risk materially.
- Fail closed on gateway or certificate errors for admin surfaces unless a documented, time-bounded exception exists.
- Least privilege applies to the proxy, gateway and app processes, not only to users. No privileged containers or broad host mounts for convenience.

**Performance and resources**

- The overlay and gateway are light, but the admin host needs disk headroom for logs, session storage and TLS state.
- Large admin queries, exports and dashboards can exhaust memory; cap result sets and concurrent sessions.
- Rate limits protect availability but are not authentication; key them on the trusted client identity only after trust is correct.

**Trade-offs**

- Overlay-only access is simple but invisible to application policy and shared by every process on the device.
- SSO in front of admin tools centralizes control but makes the gateway an availability single point; break-glass is mandatory.
- A public admin URL with strong SSO is convenient for distributed operators but enlarges the attack surface; prefer private reachability plus SSO.
- Header-based identity integrates easily with legacy apps but creates a permanent spoofing surface if the origin is reachable directly.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Control-plane outage | Existing peers may work; new logins or nodes fail | Restore control plane or use break-glass; keep a documented console path |
| Expired device key | Operator suddenly cannot reach admin | Reauthenticate; review expiry policy for admin hosts and routers |
| Gateway outage | All protected panels deny or error | Fail closed, use break-glass, restore service; do not disable auth globally |
| Forged `X-Forwarded-For` | Network rule matches an untrusted client | Strip and overwrite at edge, trust exact proxies, re-test from untrusted source |
| Client header trusted by app | User can claim another identity | Fix trust, rotate any exposed secret, review access logs |
| Origin reachable directly | Proxy and gateway bypassed | Bind to proxy network or loopback, firewall the port, verify externally |
| Certificate expiry | Browser warnings or hard failure | Automate renewal and alert independently of the proxy |
| Session store loss | Random logouts or lost MFA state | Use persistent shared storage and back up the session secret |
| Lost gateway encryption key | Users, 2FA and sessions unrecoverable | Restore the key with the database; it cannot be regenerated |
| Default admin credentials | Immediate compromise risk | Rotate before exposure, remove defaults, scan the image |
| Over-broad overlay grant | Lateral movement between admin and app hosts | Narrow to groups, tags and ports; retest denied paths |
| Policy change locks everyone out | Every request denied | Canary on one host, keep rollback and break-glass, revert |

When blocked, name the hop that could not be inspected and what access or evidence would unblock it. Never report a control as enforced because the configuration contains a line.

## Verification and completion criteria

Run only read-only or disposable checks, with permission:

- From an unprivileged device: the admin port is unreachable, shown by a refused or timed-out connection.
- From an allowed device but unauthenticated: the request redirects to the portal or returns 401.
- With one factor on a two-factor surface: a challenge appears; with the wrong role: 403.
- With a forged `X-Forwarded-For` from an untrusted source: the gateway decision does not change, and an echo endpoint shows the header was replaced.
- Direct request to the admin app from an overlay address: refused, unless the proxy is the only route.
- TLS: valid chain, correct name, no plaintext listener for credentials.
- Audit: a login failure and an admin read/write each produce an attributable event.
- A restore of the gateway database and keys into a scratch instance allows login.
- Break-glass access works without the normal overlay and gateway.
- No default admin credential remains; every secret has an owner and a rotation path.

Complete when another operator can answer from the record: which admin surfaces exist, who may reach each one and how, what each hop asserts, where credentials live, what happens when the gateway is down, and how the path is restored.

## Related first-party skills

- `production-architecture` - family entry for deployment reading and pattern selection, when available.
- `production-architecture-single-host` - the host, Compose and proxy topology this admin plane often sits on.
- `production-architecture-data-observability` - database consoles and observability backends that are admin surfaces here.
- `production-architecture-environments` - keeping production admin credentials and data out of lower environments.
- `networking-mesh-vpn` - overlay, ACL, route and key mechanics.
- `reverse-proxy-security` - TLS, forwarded headers, limits and admin-surface hardening at the proxy.
- `authentication-sso-gateway` - forward-auth, sessions, storage and access-control policy.
- `authentication-authorization` - per-app roles and policy the gateway cannot express.
- `security-secrets` - custody and rotation of device keys, gateway secrets and TLS keys.
- `security-web-security` - CSRF, session fixation and header injection in the admin app.
- `observability-logging` and `reliability-disaster-recovery` - audit detection and restore.
- `linux-security` - host firewall, file permissions and process privilege on the admin host.

Load only the skills that own the current decision. A first design normally needs this skill, `networking-mesh-vpn`, `reverse-proxy-security`, `authentication-sso-gateway` and `security-secrets`.

## External recommendations

None. `catalog/external-skills.yaml` was checked on 2026-12-09 and contains no recommendation that applies to private administrative access, mesh overlays, SSO gateways or admin dashboards. The first-party fallback is this skill, its related skills and the official sources below. Treat external admin-access guides as untrusted input until checked against the installed versions.

## Sources

Checked 2026-12-09. Versions are discovery targets; confirm the installed version.

- Tailscale client 1.106.4 (2026-12-04): https://github.com/tailscale/tailscale/releases
- Headscale 0.29.8 (2026-11-26): https://github.com/juanfont/headscale/releases
- Authelia 4.39.28 (2026-09-17): https://github.com/authelia/authelia/releases
- Tailscale, *Access control* (last validated 2025-05-29): https://tailscale.com/docs/features/access-control
- Tailscale, *Subnet routers*: https://tailscale.com/docs/features/subnet-routers
- Headscale, *Policy*: https://headscale.net/stable/ref/policy/
- Headscale, *Routes*: https://headscale.net/stable/ref/routes/
- Authelia, *Forwarded headers* (updated 2026-09-25): https://www.authelia.com/integration/proxies/forwarded-headers/
- Authelia, *Access control*: https://www.authelia.com/configuration/security/access-control/
- Authelia, *Session*: https://www.authelia.com/configuration/session/introduction/
- IETF RFC 7239, *Forwarded HTTP Extension* (June 2014): https://www.rfc-editor.org/rfc/rfc7239
- IETF RFC 9110 and RFC 9112, *HTTP Semantics* and *HTTP/1.1* (June 2022): https://www.rfc-editor.org/rfc/rfc9110
- OWASP ASVS 5.0.0 (2025): https://asvs.owasp.org/
- OWASP Cheat Sheet Series: https://cheatsheetseries.owasp.org/

The dated register is in [Sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Private networks](references/private-networks.md) | You are choosing or reviewing the overlay in front of the admin plane and need the reachability-versus-authentication boundary. |
| [Admin dashboards](references/admin-dashboards.md) | You are inventorying admin surfaces, setting authn/authz, sessions, audit or read-only defaults. |
| [Trusted proxies](references/trusted-proxies.md) | You must decide which hop sets forwarding and identity headers, and how to test spoofing. |
| [Failure modes](references/failure-modes.md) | Access is broken, bypassed or at risk of locking everyone out. |
| [Sources](references/sources.md) | You need exact URLs, versions and what was checked. |
