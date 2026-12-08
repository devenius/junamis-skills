# Selection and composition

## When to load this reference

Load this when the request is broad, when two capabilities seem to own the symptom, or when you must hand work to another skill without losing the host context. It assumes discovery is complete enough to name a layer; if it is not, stay in read-only triage.

## 1. Selection rule

Select the capability that owns the **failing layer**, not the capability that owns the technology. A web service that cannot start because `/var` is full is a storage problem with a service symptom. A service that starts but cannot bind is a networking problem with a service symptom.

Load one child for execution. Load a second only when both layers are independently failing or one cannot be verified without the other. Never load the whole family.

## 2. Child selection matrix

| Evidence | Select | Do not select |
|---|---|---|
| Unit failed, restarts, wrong user, permission denied, cgroup OOM, journal missing | `linux-system` | `linux-security` merely because the service account is involved |
| Listener wrong, bind failure, DNS failure, route missing, firewall drop, NAT, MTU | `linux-networking` | `linux-system` when the unit is healthy and listening |
| SSH denied, sudo denied, key/certificate problem, PAM, LSM denial, patch posture, host hardening | `linux-security` | `linux-system` when the failure is authentication or policy |
| Disk/inode full, mount missing/read-only, LVM/RAID degraded, swap pressure, snapshot, encryption, restore | `linux-storage` | `linux-system` when the write failure is caused by the filesystem |
| Unknown layer; host role, boot, kernel/package lifecycle, fleet baseline, capacity | `linux` (this family) | A child before evidence identifies it |

## 3. Symptom-to-owner table

| Symptom | First read-only check | Likely owner |
|---|---|---|
| "Service won't start" | `systemctl status`, `journalctl -u`, `systemd-analyze verify` | `linux-system` |
| "Service starts then dies under load" | cgroup `memory.events`, PSI, `Result=oom-kill` | `linux-system`, then `linux-storage` if host I/O is saturated |
| "Port already in use" | `ss -lntup`, owning unit/process | `linux-system` for the process, `linux-networking` for the address design |
| "Cannot connect from outside" | Is it listening? On which address? Route/firewall? | `linux-networking` after confirming the listener |
| "Permission denied" on a file | `namei -l`, `getfacl`, `stat`, LSM log | `linux-system`; `linux-security` if policy |
| "Host is slow" | load, PSI, memory, disk, inodes, top cgroups | `linux` triage, then the pressure owner |
| "Disk is full" | `df -h`, `df -i`, largest writers | `linux-storage` |
| "Cannot log in" | Console versus SSH; auth log; sudo/PAM | `linux-security`, then `linux-networking` |
| "Logs are missing" | `journalctl --disk-usage`, storage mode, rate limit, rotation | `linux-system`; `observability` for the pipeline |
| "Host will not boot" | Console, bootloader, previous kernel, initramfs | `linux` family with `linux-storage`/`linux-security` as needed |

## 4. Justified composition

Two children are justified when the evidence crosses the boundary in a way that changes the fix:

| Situation | Composition | Why both are needed |
|---|---|---|
| Service cannot write because the data volume is full | `linux-system` + `linux-storage` | The service fix must wait for space; the storage fix must preserve service ownership. |
| Unit fails because its key file is unreadable after an SSH hardening change | `linux-system` + `linux-security` | The unit contract and the access policy both changed. |
| Service listens but clients time out | `linux-system` + `linux-networking` | Confirm process health, then address, route, firewall and MTU. |
| Container host is unstable | `linux` + `docker-operations` | Separate host pressure from runtime or container behaviour. |
| Host patch causes a service regression | `linux` + `linux-system` | Kernel/package lifecycle and unit behaviour interact. |

Composition does not mean duplicating procedure. Each skill owns its layer; the report must name which change fixed which symptom.

## 5. Adjacent domains

| Request | Owner | Boundary |
|---|---|---|
| Dockerfile, image layers, base image | `docker-images` | Host kernel and storage are read-only context. |
| Compose services, networks, volumes | `docker-compose` | Host firewall and mounts are inputs, not the design. |
| Daemon socket, capabilities, seccomp, rootless | `docker-security` | Host LSM and user namespaces are referenced, not re-designed. |
| Container resource limits, logs, restarts, volumes | `docker-operations` | Host cgroup pressure is escalated to `linux`. |
| Pod crash, ingress 503, cluster scheduling | `kubernetes` (planned) | Use host evidence only when the node or kubelet is implicated. |
| Cross-host DNS, TLS, load balancer, topology | `networking` (planned), `networking-diagnostics` (planned) | Host-local sockets and routes stay with `linux-networking`. |
| Cloud VM, image, network, IAM | `cloud` (planned), `devops-infrastructure` | Guest OS state stays with `linux`. |
| Delivery pipeline, environment parity, rollout | `devops`, `devops-ci-cd`, `devops-deployment`, `devops-environments` | Host changes produced by delivery return here for execution. |
| Threat model, audit evidence, secret handling | `security`, `security-auditing`, `security-secrets` | Host baseline is an input, not the whole control set. |
| Metrics, log pipeline, alerting | `observability`, `observability-logging` | journald/logrotate remain local responsibilities. |
| SLO, incident command, recovery design | `reliability` | Execution on the host remains with `linux-*`. |
| Latency, throughput, capacity method | `performance` | Host counters are evidence; the method comes from `performance`. |
| Database backup/restore semantics | `database` | Filesystem and mount mechanics come from `linux-storage`. |

## 6. Handoff contract

When handing off, include:

```text
Host / environment / role:
Distribution / release / kernel / init / systemd / cgroup:
Confirmed facts and the command or file behind each:
Failing layer and why it belongs to the selected skill:
What was already tried, and the result:
Access and recovery path (console, second session, snapshot):
Constraints (window, approval, data classification):
Open questions and unverified items:
```

A handoff that omits the access path or the evidence invites a second, riskier discovery pass.

## 7. Anti-patterns

- **Loading all four children.** It dilutes ownership and produces contradictory advice.
- **Routing by technology instead of layer.** "It is a Linux problem" is not a layer.
- **Fixing a symptom in the wrong layer.** Clearing disk space by deleting another team's logs, or fixing permissions by granting root.
- **Container/host confusion.** Applying boot, kernel or systemd advice inside a container, or debugging a pod as a host service.
- **Ping-ponging.** Bouncing between two skills without a decision record; write the boundary and the evidence.
- **Planned skill as if present.** If `networking`, `cloud`, `kubernetes`, `git` or `github-actions` is unavailable, use this family's method, state the gap and do not invent the missing procedure.

## 8. Decision record

For each routing decision, record: the symptom, the evidence, the selected skill, the rejected alternative and why, the access/recovery path, and the acceptance condition. This is the minimum needed for a second engineer to continue safely.

## Sources

Opened 2026-12-08.

- systemd 262, `systemd.unit(5)` (dependency and ordering semantics used to separate unit from network faults): https://www.freedesktop.org/software/systemd/man/latest/systemd.unit.html
- Linux kernel documentation, *Control Group v2* (build 7.4.0-rc6): https://docs.kernel.org/admin-guide/cgroup-v2.html
- Debian, *Debian Releases* (2026-11-21): https://www.debian.org/releases/
- Canonical, *Ubuntu release cycle* (2026): https://ubuntu.com/about/release-cycle
- systemd project documentation index (2026): https://systemd.io/
