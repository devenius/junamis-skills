---
name: self-hosting-container-management
description: "Operate Portainer as a container management plane without turning it into a host-root backdoor: choose CE or BE, pick agent versus Edge Agent, constrain Docker socket trust, set up teams and resource access control, harden the bootstrap and reverse-proxy path, and back up and restore the data volume. Use when deploying or reviewing Portainer, granting users access to Docker environments, or debugging login loops and agent connectivity."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: self-hosting
  category: infrastructure-devops
  kind: capability
---

# Self-hosting container management

## Purpose and activation

Portainer is a management plane in front of Docker, Swarm and Kubernetes. It is convenient precisely because it can do almost anything to the host, which is also its main risk: the Docker API it proxies is equivalent to host root. The outcome of this skill is a Portainer deployment whose exposure, socket access, users, bootstrap and backup are deliberate and documented, not a convenience panel with an admin login on the internet.

Activate when:

- deploying Portainer on a host, or adding remote environments;
- choosing Community or Business Edition, or deciding between the Agent and the Edge Agent;
- granting teams or users access to environments, stacks or resources;
- hardening an existing instance, disabling HTTP, or putting it behind a proxy;
- diagnosing a login loop, 401, wrong client IP or unreachable agent;
- planning backup, restore or upgrade of the Portainer data volume.

## When not to use

- **Docker daemon, Compose, image or container runtime mechanics.** Use `docker`, `docker-compose`, `docker-operations` or `docker-images`; this skill owns the management plane.
- **General isolation, capabilities or seccomp for containers.** Use `docker-security`; this skill records the socket and privileged-flag decisions Portainer depends on.
- **Writing the reverse-proxy configuration or TLS policy.** Use `reverse-proxy-implementations` and `reverse-proxy-security`; this skill states what Portainer needs from them.
- **Identity design, sessions or OAuth flows.** Use `authentication` and its children; Portainer's own accounts and roles are covered here.
- **Kubernetes workload or cluster administration.** Use `kubernetes`, `kubernetes-operations` or `kubernetes-security`.
- **Host kernel, firewall or storage work.** Use `linux`, `linux-security` or `linux-storage`.
- **General homelab posture across many services.** Use `self-hosting`; this skill is the Portainer-specific child.

## Project discovery

| Area | Evidence to collect |
|---|---|
| Edition and version | CE or BE, exact version, LTS or STS, support status. |
| Deployment | `docker run`, Compose, Swarm, Podman or Kubernetes; where the container runs. |
| Docker access | Socket bind mount, TCP+TLS endpoint, rootless daemon, socket proxy; read-only or read-write. |
| Agents | None, standard Agent (`9001`), Edge Agent (outbound), Edge tunnel (`8000`), mTLS. |
| Exposure | Published ports, bind addresses, firewall, DNS, proxy, TLS termination, HTTP enabled or disabled. |
| Proxy contract | Forwarded scheme and host, `--trusted-origins`, `--trusted-proxies`, CSP, session cookie. |
| Users and roles | Admins, teams, standard/read-only users, external auth, MFA, session lifetime. |
| Resource control | Per-environment security settings, resource access control, stack restrictions. |
| Data | `portainer_data:/data` size, Git clones, database health, backup and last restore. |
| Update | Pin, release channel, changelog, previous image, database backup. |
| Acceptance | Who needs access to what, availability target, whether production is in scope. |

Record the version and check date. Portainer CE and BE differ in exactly the controls this skill cares about, so never assume an edition.

## Workflow

1. **Inventory environments and people.** List every Docker/Swarm/Kubernetes endpoint, its owner, and who needs to see or change it. Decide whether read-only is enough for most users. This drives edition and topology before any install command.
2. **Choose the edition honestly.** Portainer documents CE for homelabs, learning and non-production use, without support or a guaranteed cadence; BE adds the commercial support and the RBAC role hierarchy. Full RBAC and Edge mTLS are Business Edition features. If you need role-based access for several people or production support, CE is the wrong tool and saying otherwise is a security claim you cannot back.
3. **Choose the agent topology.** For a single host, the local socket is the simplest. For remote hosts, a standard Agent listens on `9001` and Portainer connects to it; an Edge Agent dials out to Portainer, so only the Portainer side needs exposure. Portainer's own FAQ calls Edge usually more secure because the exposed surface is one system, not every agent. Prefer Edge for anything across an untrusted network, and mTLS with BE.
4. **Treat socket access as host root.** The documented install mounts `/var/run/docker.sock`, and the Docker documentation is explicit that daemon access gives root on the host. `:ro` does not change this: the API still allows creating a privileged container that mounts the host. Prefer, in order: a socket proxy that allowlists only the endpoints Portainer needs, a rootless Docker daemon, or a dedicated host. Record which of these you used, or why none was possible.
5. **Decide exposure and TLS.** Bind the UI to loopback or a private interface. Serve HTTPS (`9443`) or terminate at a trusted proxy; disable plain HTTP once TLS works. Do not publish `9000` for legacy reasons without a written exception. See [Hardening](references/hardening.md).
6. **Make the proxy contract correct.** Portainer sets `Secure` cookies when it believes the scheme is HTTPS; a browser on HTTP with a proxy speaking HTTPS to Portainer produces a login loop. Forward the original host (`$http_host`), set `X-Forwarded-Proto` to the browser-facing scheme, configure `--trusted-origins` when the origin is rewritten, and `--trusted-proxies` so the auth log shows the real client IP. Never trust these headers from an arbitrary source.
7. **Close the bootstrap window.** New instances require a setup token from the logs; the admin must be created within five minutes. Create the admin immediately, set a strong password, enable MFA, and do not pass `--no-setup-token` outside a fully controlled network. Prefer `--admin-password-file` for automated installs.
8. **Grant least privilege.** Create teams, assign environments, restrict resources, and use read-only users where possible. For non-admins, disable privileged mode, host PID, device mappings, extra capabilities and bind mounts in the environment settings. Access control limits *Portainer users*; it does not make Docker less powerful.
9. **Set a stack policy.** Decide who may deploy or edit stacks, whether Git deployment is allowed, and where repositories are cloned. Stacks inherit access from their parent, and Git clones can grow `/data` substantially.
10. **Back up before you need it.** Back up `/data` with the instance quiesced, plus any external secrets. Test a restore into a scratch container running the same image version. A database copied while running may be inconsistent.
11. **Update deliberately.** Pin the image, read the release notes, back up first, and keep the previous image. Jumping from a very old version can corrupt the database, so do not skip the documented path.
12. **Verify and record.** Exercise admin and read-only paths, the proxy login, an agent connection and a restore. Write down what passed and what was not tested.

### Edition and topology quick table

| Need | CE | BE |
|---|---|---|
| Homelab, single admin | Yes | Optional |
| Role hierarchy (read-only, operator, helpdesk) | No | Yes |
| Edge Agent mTLS | No | Yes |
| Commercial support / production blessing | No | Yes |

| Topology | Exposed ports | Prefer when |
|---|---|---|
| Local Docker socket | `9443` only | Single host you already administer |
| Standard Agent | `9001` on each agent | Trusted LAN between Portainer and agents |
| Edge Agent | `9443` + `8000` on Portainer only | Remote or untrusted networks |

## Correctness, security and operations

**Correctness.** Portainer's view of the scheme and host must match the browser's, or cookies and CSRF checks fail. Read back the effective flags, not the compose file. Confirm the image tag and digest you actually run.

**Security.** Socket access, host bind mounts and privileged mode are the real privilege boundary; RBAC is not. A Portainer admin can usually do anything Docker can. Keep the management plane off the public internet, put it behind private access plus authentication, and monitor its auth logs. Treat `/data` as secret material: it holds credentials and configuration.

**Operations.** Named volume for `/data`, SSD-backed for larger installs, with a tested restore. Keep the setup token and admin password out of shell history and logs. Record who holds admin and how access is recovered if the proxy or identity provider fails.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| UI exposed publicly | Login page reachable from the internet | Firewall to loopback/VPN, review auth logs, rotate credentials, then harden. |
| Login loop behind proxy | Redirect to login, `401`, cookie never set | Align browser and proxy scheme, forward `$http_host`, set `X-Forwarded-Proto`, check `--trusted-origins`. |
| Wrong client IP in auth log | Origin shows the proxy address | Set `--trusted-proxies` to the proxy CIDRs; do not trust the header from elsewhere. |
| Socket over-trust | A Portainer compromise is host root | Remove the socket from unrelated containers; use a constrained proxy or rootless daemon; isolate the host. |
| Agent unreachable | Environment offline | Check `9001` path and firewall, agent logs, network overlap; Edge needs `8000` reachable and a correct join token. |
| Setup token lost | Cannot finish first-run setup | Read it from the container logs; or restart with a known `--setup-token` / admin password on a controlled network. |
| `/data` full | UI errors, failed deployments | Find Git clones, images metadata, logs; prune deliberately; expand with a plan; keep a backup. |
| Corrupt database after upgrade | Portainer fails to start | Restore the pre-upgrade backup into the same image version, then follow the documented upgrade path. |
| CE used in production | No RBAC hierarchy, no support | Record the accepted risk or move to BE; do not claim CE provides controls it lacks. |

Never delete `/data` or the database to "fix" a login problem before taking a copy.

## Verification and completion criteria

- Edition, version and check date are recorded, and the deployment matches the documented topology.
- The UI is reachable only from the intended interface; HTTP is disabled or an exception is written.
- The proxy login works end to end with the correct scheme and host, and the auth log shows the real client IP.
- A read-only user cannot perform a write, and a restricted resource is invisible to a non-member.
- Non-admin environment settings disable privileged mode, bind mounts, host PID, devices and extra capabilities unless justified.
- Docker socket access is minimized or justified, and no unrelated container mounts it.
- Bootstrap is closed: named admin, strong password, MFA, setup token no longer useful.
- `/data` has a backup that was restored into a scratch instance and validated.
- The previous image and database backup exist for rollback, and the update path is documented.
- Unverified items and accepted risks are written in the service record.

Complete when another operator can answer from the record: who can reach Portainer, who can do what inside it, what host privilege it indirectly holds, and how it is restored.

## Related first-party skills

- `self-hosting` - family entry, service inventory and exposure decisions.
- `docker`, `docker-operations`, `docker-security` - daemon model, runtime operations and isolation.
- `reverse-proxy`, `reverse-proxy-security` - proxy contract and trusted-header handling.
- `authentication`, `authentication-sso-gateway`, `authentication-authorization` - identity in front of the panel and policy inside apps.
- `networking-mesh-vpn` - private access instead of public exposure.
- `linux-security`, `linux-storage` - host hardening and the data volume.
- `reliability-disaster-recovery` - restore and continuity.
- `security-secrets` - admin credentials, setup token and database secrets.

Load only what the task needs. A simple single-host install usually needs this skill, `docker-security`, `reverse-proxy-security` and `self-hosting`.

## External recommendations

None. The Portainer documentation MCP server is a documentation-access method, not an agent skill, and no Portainer skill is verified in the repository's external recommendation catalog. The first-party fallback is this skill, its references and the official documentation in [Sources](references/sources.md).

## Sources

Checked 2026-12-09. Portainer CE/BE 2.45.4 LTS was released 2026-11-19.

- Portainer, *Install CE with Docker on Linux*: https://docs.portainer.io/start/install-ce/server/docker/linux
- Portainer, *Requirements and prerequisites*: https://docs.portainer.io/start/requirements-and-prerequisites
- Portainer, *Security and compliance*: https://docs.portainer.io/advanced/security
- Portainer, *Using Portainer with reverse proxies*: https://docs.portainer.io/advanced/reverse-proxy
- Portainer, *Docker roles and permissions* (RBAC is BE only): https://docs.portainer.io/advanced/docker-roles-and-permissions
- Portainer, *Which is more secure, the Agent or the Edge Agent?*: https://docs.portainer.io/faqs/getting-started/which-is-more-secure-the-agent-or-the-edge-agent
- Docker, *Protect the Docker daemon socket*: https://docs.docker.com/engine/security/protect-access/

The dated register is in [Sources](references/sources.md).

## Reference map

| File | Load when |
|---|---|
| [Portainer model](references/portainer-model.md) | You need editions, ports, data volume, agents or the deployment shape. |
| [RBAC and agents](references/rbac-and-agents.md) | You are granting access, choosing a role or agent, or setting per-environment restrictions. |
| [Hardening](references/hardening.md) | You are constraining the socket, exposing the UI, closing bootstrap or planning backup/update. |
| [Failure modes](references/failure-modes.md) | Login loops, agent outages, disk pressure or a failed upgrade. |
| [Sources](references/sources.md) | You need exact URLs, versions and what was verified. |
