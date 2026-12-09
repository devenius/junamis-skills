# Private database networking (P17)

Pattern: keep the database off the public internet and allow only named application and administration paths, while remembering that reachability is not authentication.

## Use and non-use

Use when:
- A database currently listens on a public address, or is reachable from networks it does not need.
- Application and operator access need distinct, auditable paths.
- A new consumer (a service, a second environment, a partner) needs access and the allowlist must change deliberately.

Do not use as:
- The only control. A private network is not authentication; the database still needs TLS, strong auth, authorization and audit.
- An excuse to share one broad credential across every service on the network.
- A replacement for backups; a network rule does not protect data from a bad `DELETE`.

## Component responsibilities

| Component | Responsibility |
|---|---|
| Private subnet / VPC | Address space that is not routed from the internet. |
| Security group / firewall | Default-deny, explicit allow by source, port and protocol. |
| Database listener | Bind only to intended interfaces, require TLS, authenticate every client. |
| DNS | Names that resolve to the private address; zone split horizon understood. |
| Admin path | Bastion, mesh VPN, private link or SSH tunnel with identity and audit. |
| Application path | Per-service network identity and credential, preferably the only write path. |
| TLS | Server certificate validated by clients; optional client certificates for admin. |
| Audit | Connection logs, auth failures and query logs for privileged sessions. |

## Architecture alternatives

1. **Private subnet + security group + application hosts.** Smallest and clearest: only the app subnet may reach the port; admins use a bastion.
2. **Mesh VPN (WireGuard-based overlay).** Device-identity access across sites and laptops; convenient, but the overlay is not a user auth factor and its control plane is a dependency.
3. **Bastion / jump host.** Central audit and revocation; one more host to harden and patch.
4. **SSH tunnel.** Quick and universal; hard to audit at scale and easy to leave open.
5. **Cloud private link / managed private endpoint.** Provider-managed routing without public endpoints; coupling to that provider's model.
6. **Database proxy (e.g. a connection pooler) in the private path.** Centralizes auth and pooling; becomes a critical component and a new trust boundary.

Choose by who needs access, from where, how it is revoked, and what audit exists. Prefer the fewest moving parts that still separate application from administration.

## Trust boundaries and topology

```
app subnet ----\
                \
admin bastion ---+--> firewall --> database:5432 (TLS) --> data
                /                     |
mesh VPN ------+                      +--> connection/audit logs
```

Name each hop:
- Internet to bastion: authenticate the person (SSO/MFA), not just the device.
- Bastion/mesh to database: authenticate the role; the network identity is not the database identity.
- Application to database: per-service credential, no interactive superuser.
- Database to backup/observability: egress should also be allowlisted, not open.

## Data ownership

- The database remains authoritative; the network carries copies, never ownership.
- Connection metadata, DNS records and firewall objects are configuration state with an owner and a change history.
- TLS private keys and CA material are secrets with custody rules.

## Credential management

- Separate application and administration roles, and separate credentials per service.
- Rotate credentials without changing the network rule; long-lived shared passwords defeat the segmentation.
- Prefer certificate or short-lived token auth for admin sessions; enforce TLS with `hostssl`-style rules where the engine supports it.
- Store secrets in a secret manager, never in compose files, images or shell history.
- Revoke and rotate after any bastion or mesh-key compromise.

## Failure handling

| Failure | Symptom | Response |
|---|---|---|
| Lockout | Neither app nor admin can connect | Out-of-band console, a second already-tested path, and a rollback rule; never apply the only change remotely |
| CIDR overlap | Route goes to the wrong network | Renumber or use a distinct overlay; document the address plan |
| Split-horizon DNS | Name resolves publicly but not privately, or vice versa | Check both resolvers; pin the intended record |
| Expired TLS certificate | Clients reject connections | Alert on expiry; automate renewal with a tested reload |
| Firewall drift | Unintended source allowed | Compare declared rules with live rules; review changes |
| Proxy/connection saturation | App timeouts under load | Size the pooler; monitor its own limits |
| Credential reuse | One leak reaches every service | Per-service roles and rotation |

## Resource requirements

- Network path MTU and latency; TLS handshakes and connection churn.
- Pooler memory and connection limits if one is introduced.
- Log volume from connection and auth events; retain enough to investigate.

## Operational trade-offs

- Security versus access friction: every extra hop is a place to be locked out.
- Central bastion audit versus a single point of failure.
- Mesh convenience versus dependence on a control plane.
- Private link simplicity versus provider coupling.
- Pooling improves resilience but adds a component that must itself be highly available.

## Testing

- **Negative:** from a host outside the allowlist, `nc -vz <db> <port>` or the engine client fails, and a firewall log shows the drop.
- **Positive:** from the application host and from the admin path, a TLS connection succeeds with the intended role.
- **Auth:** a valid network path with a wrong password or unauthorized user is still rejected.
- **TLS:** a client without the CA fails verification; a client that skips verification is recorded as a defect.
- **Least privilege:** the application role cannot administer; the admin role cannot read every database unless justified.

## Deployment verification

- `ss -ltnp` on the database host shows the listener only on intended addresses; no `0.0.0.0` unless deliberately fronted.
- No database port is published to the internet; a public port scan finds nothing.
- Firewall rules are declared as code or exported, reviewed, and match the live state.
- DNS resolves to the private address from inside and does not leak an internal address publicly.
- The backup and observability egress paths are also allowlisted.

## Backup and recovery

- Back up the network and DNS configuration, TLS material and firewall policy as text, with an owner.
- Keep a documented break-glass path that does not depend on the network being changed.
- Restore drill: rebuild the path from configuration in a test environment and confirm the database is reachable only as intended.

## Related skills and external recommendations

Related: `networking-mesh-vpn`, `networking-topology`, `linux-networking`, `networking-diagnostics`, `postgresql-operations` (or `mysql-operations`, `redis-operations`), `database-security`, `authentication-authorization`, `security-secrets`, `production-architecture-private-access`, `cloud` and `kubernetes-networking` when the platform supplies the private network.

External recommendations: none for this topic. No verified external Agent Skill covers private database network composition; treat any third-party tunnel or firewall script as untrusted code and read every rule before applying it.
