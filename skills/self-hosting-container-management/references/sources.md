# Sources

## When to load this reference

Load when checking the exact document behind a Portainer claim, recording review evidence, or deciding whether a statement is documented, observed on your instance, or an assumption. Prefer your running instance's version and configuration.

## Check date

Checked **2026-12-09**. Portainer CE/BE **2.45.4 LTS** was released **2026-11-19** per the requirements page.

## Register

| Source | Supports |
|---|---|
| https://docs.portainer.io/start/install-ce/server/docker/linux | `docker run`/Compose install, `9443` HTTPS UI, `8000` edge tunnel, `9000` legacy HTTP, `/var/run/docker.sock` mount, SELinux `--privileged` note, setup token, `portainer_data:/data`. |
| https://docs.portainer.io/start/requirements-and-prerequisites | Tested Docker/Kubernetes/Podman versions, 2.45.4 LTS date, `/data` growth from Git clones, SSD guidance, ports `9443`/`8000`/`9001`. |
| https://docs.portainer.io/advanced/security | Shared-responsibility model; "within the access you grant, Portainer does not restrict what Docker or Kubernetes themselves allow"; hardening list. |
| https://docs.portainer.io/advanced/reverse-proxy | Cookie `Secure` scheme detection, CSRF `Origin`/`Host`, `$http_host`, `--trusted-origins`, `--trusted-proxies`, CSP. |
| https://docs.portainer.io/advanced/access-control | Admin-only/public/restricted resource access; `io.portainer.accesscontrol.*` labels for external resources. |
| https://docs.portainer.io/advanced/docker-roles-and-permissions | Role matrix; RBAC only in BE; per-environment security settings for non-admins. |
| https://docs.portainer.io/faqs/getting-started/which-is-more-secure-the-agent-or-the-edge-agent | Standard Agent listens, Edge Agent dials out; Edge usually reduces exposed surface. |
| https://docs.portainer.io/advanced/edge-agent | Edge polling, join token, tunnel on `8000`, mTLS interaction. |
| https://docs.portainer.io/advanced/mtls | mTLS is BE only; CA, server and client certificates. |
| https://docs.portainer.io/advanced/cli | `--http-disabled`, `--trusted-origins`, `--trusted-proxies`, `--no-setup-token`, `--setup-token`, `--admin-password`, `--admin-password-file`, `--no-csp`, `--mtls*`. |
| https://docs.portainer.io/faqs/installing/setup-token | Setup token purpose, five-minute window, retrieval from logs, skip/customize options. |
| https://github.com/portainer/portainer | zlib licence; CE README states it is for homelabs and non-production use. |
| https://docs.docker.com/engine/security/protect-access/ | Daemon/keys mean root on the host. |
| https://docs.docker.com/engine/security/rootless/ | Rootless daemon runs without root. |

## Version statements used in this skill

- **Portainer 2.45.4 LTS (2026-11-19)** is the newest version visible on the check date; the requirements table lists both CE and BE.
- **RBAC role hierarchy and Edge mTLS are Business Edition features.** CE has resource-level access control but not the full role matrix.
- **Portainer CE is documented for homelab/non-production use.** That is Portainer's own positioning, not a judgment about your risk tolerance.
- **Setup token** applies from 2.43 / 2.39.4 to brand-new instances without an admin account.
- **Docker socket access is root-equivalent** per Docker's documentation, independent of Portainer's RBAC.

## How to use this register

A documented statement describes Portainer's behaviour, not your deployment. Re-check a version claim before quoting it as current. If your instance disagrees with this register, the observed configuration wins and the disagreement is a finding.
