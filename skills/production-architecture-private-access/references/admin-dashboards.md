# Secure administrative dashboards

## Inventory before hardening

For each admin surface record: URL, host, port, owner, data shown, read/write capability, export capability, current authentication, current authorization, and who needs it. Include metrics, database consoles, queue dashboards, proxy status pages, container managers and identity-provider admin UIs. An unlisted panel is an unowned trust boundary.

Classify by consequence:

- **Read-only telemetry**: low write risk, but may leak topology, customer data or credentials in URLs.
- **Configuration and control**: can change production behavior, issue credentials or delete data.
- **Identity and access**: can create administrators; treat as the highest tier.
- **Data consoles**: can read or modify authoritative records; require the strongest controls.

## Required controls

An admin panel needs all four together:

1. **Authentication** - a real subject, preferably SSO with MFA. No shared logins and no default accounts.
2. **Authorization** - roles that distinguish read, write and administrative actions. The gateway's coarse allow is not a role.
3. **TLS** - a valid certificate and no plaintext listener, even on a private network.
4. **Audit** - who read or changed what, when, from which address, and with what result.

Add rate limiting, CSRF protection, secure cookies, session timeout, and a logout that invalidates server-side state.

## Layering

```text
overlay -> proxy -> gateway -> app role check -> action audit
```

- The **gateway** answers "is there an authenticated subject allowed to reach this host?" It is coarse and host-oriented.
- The **application** answers "may this subject read this record or perform this write?" It knows the domain.
- Do not move domain authorization into path rules if the app already has roles; duplicated policy drifts.

## Sessions and cookies

- Use `Secure`, `HttpOnly` and an appropriate `SameSite` value.
- Keep one cookie domain per protected site, avoid overlapping suffixes, and never use a public suffix.
- Store sessions in a shared, persistent backend when more than one gateway instance exists.
- Short idle timeout and absolute lifetime for admin sessions; reauthenticate for destructive actions.
- Invalidate sessions on logout, role change and credential reset.

## Defaults and bootstrap

- Remove or rotate every vendor default account before exposure.
- Bootstrap the first admin through a local, audited procedure, not a public setup page.
- Disable unauthenticated setup endpoints after initialization.
- Keep a named owner for each admin account; avoid a single shared "admin" login.

## Exports and data handling

Admin views often expose more than the product UI. Default exports off, cap row counts, watermark or log downloads, and set retention. Treat CSV/JSON exports as production data copies that need the same access control as the database.

## Read-only by default

Give inspection work a read-only role. A write or destructive action should require:

- an explicit request with the target and expected effect;
- a second approver or a recorded approval;
- a fresh snapshot or backup when the action is not reversible;
- a named operator and an audit entry.

## Alternatives

| Need | Option | Trade-off |
|---|---|---|
| Small operator set, strong isolation | Overlay + SSO gateway + app roles | Client per device, gateway dependency |
| Distributed operators | Public URL + SSO + MFA + WAF | Larger attack surface, more monitoring |
| Legacy app with no auth | Identity-aware proxy | Header trust must be airtight |
| Highest-risk console | Bastion + jump + app auth | Friction, but strong containment |
| Machine-to-machine admin | mTLS or short-lived tokens | Lifecycle and revocation work |

## Verification

- Unauthenticated request redirects or returns 401.
- Authenticated subject with the wrong role gets 403, not a hidden menu only.
- One-factor subject on a two-factor host gets a challenge.
- Forged forwarding or identity header does not change the result.
- Direct origin request is refused.
- Cookie flags and TLS are visible from a real client.
- An admin read and an admin write both appear in audit with subject and source address.
- Export is disabled or logged.
