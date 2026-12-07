# Exposure and TLS

## When to load this reference

Load when deciding where Redis listens, removing a public endpoint, configuring `bind` or protected mode, enabling TLS for clients, replicas, Sentinel or the cluster bus, verifying a certificate chain, or diagnosing a TLS handshake or hostname-verification failure.

## Map the exposure first

Enumerate every path, not just the application:

| Path | Question |
|---|---|
| Public internet | Is there a public IP, load balancer or port forward? Who owns it? |
| VPC / private subnet | Which security groups, network policies or firewall rules allow the port? |
| Peered network / VPN | Which remote networks can route to it? Is that intended? |
| Serverless / CI | Which egress ranges or private connectors can reach it? |
| Admin / bastion | Who can reach the admin path? Is it MFA-protected and audited? |
| Replication | Is primary-to-replica traffic encrypted and restricted? |
| Cluster bus | Is the bus port (`port + 10000` by default) open only between nodes? |
| Persistence | Who can read the RDB/AOF files or volume snapshots? |

“Not routable” is not “authenticated”. Use both network restriction and identity, then verify from outside the allowed path.

## Bind and protected mode

```text
bind 10.0.2.15 -::1
protected-mode yes
port 6379
```

- `bind` lists interfaces Redis listens on. Bind a private interface and loopback, not `0.0.0.0`/`::`, unless a network control fronts it.
- Modern default configurations bind loopback (`127.0.0.1 -::1`). Confirm the effective config rather than assuming.
- `protected-mode yes` is a safety net: with the default configuration, no password and no explicit bind, Redis replies only to loopback and returns an error to other clients. It is not a substitute for a firewall or ACL, and an explicit broad bind or a password changes the situation.
- `port 0` disables plaintext TCP; `tls-port` can then serve TLS on the same or another port.
- A Unix socket (`unixsocket`, `unixsocketperm`) avoids the network but still needs filesystem permissions and ACLs.

```text
CONFIG GET bind
CONFIG GET protected-mode
CONFIG GET port
```

`CONFIG GET` may be disabled on a managed service; use the provider console.

## TLS configuration

TLS is optional at build time (`make BUILD_TLS=yes`) and requires OpenSSL development libraries. Redis 8.0 supports I/O threading with TLS; older versions may not.

```text
port 0
tls-port 6379
tls-cert-file /etc/redis/tls/redis.crt
tls-key-file /etc/redis/tls/redis.key
tls-ca-cert-file /etc/redis/tls/ca.crt
tls-auth-clients yes
tls-protocols "TLSv1.2 TLSv1.3"
tls-ciphers "HIGH:!aNULL:!MD5"
tls-ciphersuites "TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256"
```

- `tls-cert-file` and `tls-key-file` are the server certificate and key.
- `tls-ca-cert-file` (or `tls-ca-cert-dir`) is the trust bundle used to verify peer certificates.
- `tls-auth-clients yes` requires a client certificate; this is mutual TLS and is the documented default. `optional` allows clients without a certificate; `no` disables client certificate authentication.
- `tls-protocols` should exclude obsolete versions; confirm the client and OpenSSL support the chosen minimum.
- `tls-groups` (Redis 8.12+) sets named key-exchange groups and can be changed at runtime with `CONFIG SET`; both sides must share at least one group or the handshake fails.
- TLS adds handshake and per-byte cost. Measure throughput and latency before and after; do not tune ciphers from a blog.

## Replication, Cluster and Sentinel

- **Replica to primary:** set `tls-replication yes` on the replica. The replica uses its TLS client certificate when `tls-auth-clients yes` is in effect.
- **Cluster:** set `tls-cluster yes` to secure the cluster bus and cross-node connections. The bus port still needs to be reachable between nodes.
- **Sentinel:** Sentinel inherits the common networking configuration. It uses `tls-replication` to decide whether its connections to Redis use TLS, and the same directive determines whether Sentinel's own port supports TLS. Configure `tls-port`, certificate, key and CA on every Sentinel.
- **Managed services:** in-transit encryption may be a toggle or always-on, and a proxy may terminate TLS. Verify client-certificate policy and whether the backend link is private.

A TLS client port with a plaintext replication link still leaks the dataset. Secure every channel.

## Client verification

```bash
redis-cli --tls \
  --cacert /etc/redis/tls/ca.crt \
  --cert /etc/redis/tls/client.crt \
  --key /etc/redis/tls/client.key \
  --sni redis.internal.example \
  -h 10.0.2.15 -p 6379 PING
```

Verification must include the certificate chain and the hostname. A client that encrypts but disables verification is vulnerable to an active man-in-the-middle. Configure the client library explicitly:

node-redis and ioredis use a `tls` object with `ca`, `cert`, `key`, `servername` and `rejectUnauthorized`; redis-py uses `ssl_ca_certs`, `ssl_cert_reqs` and `ssl_check_hostname`; go-redis uses `tls.Config`. Names differ by major — inspect the installed client and confirm the observed handshake. A boolean `tls: true` alone does not prove hostname verification.

## Certificate lifecycle

- Use a private CA or a managed certificate service; keep the private key out of the repository and restrict file permissions.
- Include the full chain in the server certificate file; clients need the intermediate certificates.
- Rotate before expiry with an overlap window: trust both old and new CA certificates, deploy the new server certificate, update clients, then remove the old CA.
- Verify whether the deployed Redis version can reload certificate files without a restart. If it cannot, plan a rolling restart and a maintenance window; do not assume `CONFIG SET` supports every TLS directive.
- Revoke a compromised client certificate at the CA and remove it from the trust configuration; a password rotation does not revoke a certificate.
- Redis 8.12.1 fixed a TLS handshake hang above 1024 connections; check the patch level for stuck handshakes.

## Verification checklist

| Check | Evidence |
|---|---|
| Public port closed | Connection attempt from an approved external host fails; no public IP/forward exists. |
| Bind is private | `CONFIG GET bind` or provider console shows only intended interfaces. |
| Protected mode not the only control | Firewall/security group and ACL exist independently. |
| Plaintext refused | A client without TLS fails against a TLS-only port. |
| Certificate verified | Client trusts the CA and matches the hostname/SNI; an untrusted CA is rejected. |
| mTLS policy | A client without a certificate is rejected when `tls-auth-clients yes`. |
| Replication and Cluster encrypted | `tls-replication yes`; `tls-cluster yes` on every node; bus port restricted. |
| Sentinel TLS | Sentinel port and Redis connections use TLS; `tls-replication yes` confirmed. |
| Certificate expiry | Monitoring alerts before expiry; rotation drill recorded. |

## Failure patterns

| Failure | Symptom | Recovery |
|---|---|---|
| Public Redis | Unauthenticated `PING`/`INFO` from the internet | Incident: isolate, preserve evidence, rotate, rebuild if compromised. |
| `bind 0.0.0.0` with password only | Brute force or scanning succeeds | Private bind plus firewall plus ACL; password is not a network control. |
| `protected-mode no` | Unintended clients reach the server | Restore protected mode and fix bind/firewall. |
| TLS without verification | Encrypted but MITM-able | Require CA trust and hostname verification; remove skip-verify flags. |
| Plaintext replication | Replica traffic exposes data | `tls-replication yes`; restrict the link; rotate exposed credentials. |
| Plaintext cluster bus | Node-to-node traffic exposed | `tls-cluster yes`; firewall the bus port. |
| Hostname mismatch | Client rejects a valid certificate | Use the certificate's SAN or correct `servername`/SNI; do not disable verification. |
| Expired certificate | Handshakes fail after a date | Rotate with overlap; alert on expiry. |
| Sentinel missing TLS | Sentinel connects in plaintext while clients use TLS | Configure TLS on all Sentinels and use `tls-replication yes`. |

## Sources

- Redis, *TLS* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/encryption/
- Redis, *Redis security* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/security/
- Redis, *High availability with Redis Sentinel* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/
- Redis, *Scale with Redis Cluster* (checked 2026-12-07): https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/
- Redis, *CONFIG SET* and *redis-cli* documentation (checked 2026-12-07): https://redis.io/docs/latest/commands/config-set/ and https://redis.io/docs/latest/develop/tools/cli/
- Redis releases, 8.12.1 latest stable on 2026-12-04 (checked 2026-12-07): https://github.com/redis/redis/releases

Version note: TLS is optional at build time; `tls-groups` is 8.12+; TLS with I/O threading is 8.0+. Managed proxies require separate backend-link and client-certificate checks.
