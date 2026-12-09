# Netdata security and the Docker deployment

## When to load this reference

Load this when you are exposing the Netdata dashboard, API or streaming port, hardening the Agent, or deciding whether to run the official Docker image. It contains the privileged-deployment analysis and the negative dashboard-exposure test.

Checked against Netdata Agent **v2.13.0** (2026-11-19) and the official securing-agents, web-server, Docker installation and bearer-token pages on 2026-12-09.

## 1. What is exposed by default

The Agent serves its dashboard and HTTP API on port **19999**. Netdata's own documentation warns that with a public IP the dashboard is reachable by anyone at `NODE:19999`. The shipped access list is `allow connections from = localhost *`; in Netdata's simple-pattern syntax `*` matches everything, so treat the default as permissive rather than private. Verify the effective value on the installed version instead of assuming.

What an exposed dashboard reveals: hostnames, processes, containers and images, network interfaces, mounted filesystems, PostgreSQL and Redis database names, and query text from Live Functions. It is a data-disclosure surface, not just a graph page.

## 2. Restricting access

Configure `[web]` in `netdata.conf`:

```text
[web]
    bind to = 127.0.0.1:19999
    allow connections from = localhost
    allow dashboard from = localhost
    allow management from = localhost
```

- `bind to` controls the addresses and ports; it can assign different request types per port (`dashboard`, `streaming`, `badges`, `management`, `netdata.conf`, `registry`, `mcp`) with `^SSL=force` or `^SSL=optional`.
- `allow connections from` is a global filter applied before the per-feature lists (`allow dashboard from`, `allow mcp from`, `allow badges from`, `allow streaming from`, `allow management from`, `allow netdata.conf from`).
- `mode = none` disables the web server. Never use it on a Parent: it also blocks Child streams.
- Put a reverse proxy in front for production: it terminates TLS, adds authentication, rate limits and DDoS protection, and hides the agent.
- Prefer binding to a private interface or Unix socket and using an SSH tunnel or proxy for remote access.

## 3. Authentication and TLS

- **TLS:** supported since v1.16.0. Set `[web] ssl key` and `ssl certificate` (PEM, readable by the `netdata` user). TLS 1.3 is the documented default; `tls version` and `tls ciphers` can pin it. For streaming, only the Parent needs the certificate, and the Child uses `:SSL` in its destination.
- **Bearer token protection:** `[web] bearer token protection = yes` protects data APIs and integrates with Netdata Cloud SSO, but requires the Agent to be claimed. Netdata documents that static UI files and a small set of bootstrap endpoints stay public, so it is not a substitute for network restriction.
- **Reverse proxy basic auth** is the documented alternative when Cloud claiming is not wanted.
- **Streaming:** the `[API_KEY]` UUID is a shared secret. Restrict `allow from`, use TLS, and rotate on a schedule or after any suspected exposure.
- Never expose port 19999 directly to the internet just because authentication is enabled.

## 4. The Docker deployment is privileged

The official `docker run` example on the Netdata documentation uses:

```bash
docker run -d --name=netdata \
  --pid=host --network=host \
  -v netdataconfig:/etc/netdata -v netdatalib:/var/lib/netdata -v netdatacache:/var/cache/netdata \
  -v /:/host/root:ro,rslave -v /etc/passwd:/host/etc/passwd:ro -v /etc/group:/host/etc/group:ro \
  -v /etc/localtime:/etc/localtime:ro -v /proc:/host/proc:ro -v /sys:/host/sys:ro \
  -v /etc/os-release:/host/etc/os-release:ro -v /var/log:/host/var/log:ro \
  -v /var/run/docker.sock:/var/run/docker.sock:ro -v /run/dbus:/run/dbus:ro \
  --restart unless-stopped --cap-add SYS_PTRACE --cap-add SYS_ADMIN \
  --security-opt apparmor=unconfined netdata/netdata
```

Why each part matters:

| Component | Privilege or mount | What it enables |
|---|---|---|
| cgroups plugin | host PID, `SYS_ADMIN` | Container network interfaces |
| proc plugin | host network, `/proc` | Host CPU, memory, network, disks |
| go.d plugin | host network, `/var/run/docker.sock` | Applications and container metadata |
| local-listeners | host network, `SYS_PTRACE` | Maps listening ports to processes |
| network-viewer | host network, `SYS_ADMIN` | Network socket map |
| apps plugin | `/etc/passwd`, `/etc/group` | Per-user/group resource use |
| diskspace | `/` | Host mount points |
| systemd units / journal | `/run/dbus`, `/var/log` | Unit and journal views |

Together this is **host-root equivalent**: host PID and network, both powerful capabilities, the whole filesystem readable under `/host/root`, and the Docker daemon socket. A compromise of the Agent container is a compromise of the host.

### Prefer these in order

1. **Native install** on the host. It avoids the container privilege layer entirely.
2. **Docker with the minimum** capabilities and mounts that answer your questions. Drop `SYS_ADMIN`, `SYS_PTRACE`, `/` or `/var/log` if you do not need the features they enable, and document each removal.
3. **Docker with a read-only endpoint proxy** instead of the socket.

### The Docker socket is host root

Mounting `/var/run/docker.sock`, even `:ro`, is **not** read-only in effect. The `:ro` bind flag restricts filesystem writes to the socket inode; it does not restrict the Docker API. Anyone who can talk to the socket can create a container with `--privileged` and a host mount and become root on the host. Do not mount it.

Instead, run a socket proxy that exposes only the endpoints Netdata needs and point the Agent at it:

```yaml
services:
  netdata:
    image: netdata/netdata:stable
    pid: host
    network_mode: host
    cap_add: [SYS_PTRACE]
    volumes:
      - netdataconfig:/etc/netdata
      - netdatalib:/var/lib/netdata
      - netdatacache:/var/cache/netdata
      - /proc:/host/proc:ro
      - /sys:/host/sys:ro
      - /etc/os-release:/host/etc/os-release:ro
    environment:
      - DOCKER_HOST=localhost:2375
  proxy:
    image: tecnativa/docker-socket-proxy
    network_mode: host
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    environment:
      - CONTAINERS=1
```

The proxy's own `:ro` mount is acceptable **only because the proxy is the narrow, audited component** that permits `GET /containers/...` and denies everything else; the Agent never gets the socket. The official docs note a proxy may cause some features to not work as expected, and mention HAProxy or CetusGuard as alternatives. A proxy on a shared host network still needs its own access control. If you cannot run a restricted proxy, skip container collection rather than expose the daemon.

Netdata's `DOCKER_HOST`/`PGID` auto-detection overrides your value if the real socket is also mounted: to use a proxy, do not mount the host socket into the Agent at all.

### Rootless mode

Rootless Docker is safer but loses container-network monitoring, apps.plugin disk I/O and file descriptors, debugfs, freeipmi, perf, slabinfo and systemd-journal collection. Choose it when those gaps are acceptable, and record them.

## 5. Mandatory negative exposure test

A positive "the dashboard loads" test proves nothing about safety. Run the negative test from a second host that should **not** have access, before and after any exposure change:

```bash
# Must NOT return agent information.
curl -sS -m 5 http://NODE:19999/api/v1/info

# Must NOT serve the dashboard (expect connection refused/timeout or 401/403).
curl -sS -m 5 -o /dev/null -w '%{http_code}\n' http://NODE:19999/

# netdata.conf must not be downloadable by an untrusted host.
curl -sS -m 5 http://NODE:19999/netdata.conf
```

On the host, confirm the listener:

```bash
ss -ltnp | grep 19999
```

Pass criteria:

- The listener appears only on the intended address(es), not `0.0.0.0` or `[::]` unless a proxy deliberately owns that port.
- From a host outside the allowed network, all three requests fail (connection refused/timeout) or return 401/403; no JSON agent info and no dashboard data is returned.
- On an allowed network with bearer token or proxy auth, the static dashboard shell may load (documented), but unauthenticated data APIs return 401 and authenticated ones succeed.
- If a Docker socket proxy is used, a disallowed call (`GET /images/json` or a container-create request) is denied from inside the Agent container, while the allowed container read succeeds.

Record the command output and date. Do not report the deployment as secure from configuration alone.
