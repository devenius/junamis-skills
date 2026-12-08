# Pod hardening, security context and image trust

## When to load this reference

Load when you are writing or reviewing a pod `securityContext`, reducing capabilities, adding seccomp or AppArmor, making the root filesystem read-only without breaking the app, or defining the image trust gate at admission.

## Security context fields

| Field | Level | Effect | Common mistake |
|---|---|---|---|
| `runAsNonRoot` | Pod or container | Kubelet rejects a container that would run as UID 0 | Image defaults to root, so it never starts |
| `runAsUser` | Pod or container | Numeric UID | Assuming a username works; only the numeric UID is used |
| `runAsGroup` | Pod or container | Numeric primary GID | Group-owned files become unreadable |
| `fsGroup` | Pod | Group ownership and permissions for supported volumes | Applied to volumes that do not support it |
| `readOnlyRootFilesystem` | Container | Root filesystem mounted read-only | App writes a cache or pid file and crashes |
| `allowPrivilegeEscalation` | Container | Blocks setuid and similar escalation | Left true while claiming hardening |
| `capabilities.drop` | Container | Removes Linux capabilities | Dropping `ALL` without adding back `NET_BIND_SERVICE` for a low port |
| `capabilities.add` | Container | Adds capabilities | Adding `SYS_ADMIN` or `NET_ADMIN` without a narrow reason |
| `seccompProfile.type` | Pod or container | `RuntimeDefault`, `Localhost` or `Unconfined` | Leaving it unset; restricted requires an explicit profile |
| `appArmorProfile.type` | Container | `RuntimeDefault`, `Localhost` or `Unconfined` | Assuming AppArmor is loaded on every node |
| `seLinuxOptions` | Pod or container | SELinux label | Setting labels that do not match the node policy |
| `privileged` | Container | Near-full host access | Used to "make it work" |
| `hostNetwork`, `hostPID`, `hostIPC` | Pod | Shares host namespaces | Breaks isolation and policy expectations |
| `hostPath` | Volume | Mounts a node path | Container escape and data exposure |

## Restricted-profile recipe

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: api
  namespace: team-a
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    runAsGroup: 10001
    fsGroup: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: api
      image: registry.example.com/api@sha256:<digest>
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop:
            - ALL
      volumeMounts:
        - name: cache
          mountPath: /var/cache/api
        - name: tmp
          mountPath: /tmp
  volumes:
    - name: cache
      emptyDir: {}
    - name: tmp
      emptyDir: {}
```

Adjust UID, GID, writable paths and image digest to the workload. The recipe is a starting point, not a drop-in production manifest.

## Making read-only root work

1. Run the container once with a read-only root and read the failure: which path is written, and by which process.
2. Mount a writable `emptyDir` only at that path.
3. Fix file ownership with `fsGroup` or an init container that changes ownership to the runtime UID.
4. Do not mount the whole filesystem read-write to avoid one path.
5. Re-test startup, request handling, log rotation and graceful shutdown.

If the application writes a pid file or a temp directory, mount the narrowest path. A broad writable mount defeats much of the benefit.

## Capabilities

| Capability | Grants | Guidance |
|---|---|---|
| `NET_BIND_SERVICE` | Bind ports below 1024 | Add back only if the app cannot use a high port |
| `NET_ADMIN` | Network configuration | Avoid; use a CNI or node-level control |
| `SYS_ADMIN` | Broad administrative operations | Treat as privileged |
| `SYS_PTRACE` | Inspect other processes | Avoid in application pods |
| `CHOWN`, `SETUID`, `SETGID` | Change ownership and identity | Prefer image build-time ownership |
| `DAC_OVERRIDE` | Bypass file permissions | Avoid in application pods |

Drop `ALL`, then add the single capability that is proven necessary. Record why in the manifest or the review.

## Seccomp, AppArmor and SELinux

- `RuntimeDefault` uses the container runtime's default profile and is the usual restricted baseline. `Localhost` loads a profile from the node; the profile must exist on every node that can schedule the pod.
- `Unconfined` removes syscall filtering. It needs a named reason and an owner.
- AppArmor profiles are node-level assets. A `Localhost` profile that is missing on a node fails the pod or falls back depending on configuration.
- SELinux options must match the node's policy. A wrong label produces permission errors that look like application bugs.
- These controls reduce kernel attack surface; they do not replace a non-root user, dropped capabilities or a read-only filesystem.

## Image trust

| Control | Proves | Does not prove |
|---|---|---|
| Digest pin | Exact image content | That the content is safe or trusted |
| Private registry | Access control to the image | That the image was built correctly |
| `imagePullSecrets` | Registry authentication | Image integrity |
| Signature or provenance check | Who built and signed the artifact | Absence of vulnerabilities |
| Vulnerability scan | Known issues at scan time | Runtime behaviour or new CVEs |
| Admission allowlist | Only approved registries run | That every image in the registry is approved |

Design rules:

1. Pin by digest for production, not only by tag. Tags are mutable.
2. Use a dedicated image pull secret or node-level credential provider; do not bake registry credentials into the image.
3. Put registry and signature policy at admission, but keep the policy engine highly available.
4. Define what happens when a scan finds a critical issue: block, warn, or allow with an owner and expiry.
5. Keep SBOM and provenance generation in `security-supply-chain`; this skill consumes the result.

## Review checklist

- [ ] Non-root with a numeric UID that the image supports.
- [ ] No privilege escalation.
- [ ] All capabilities dropped; any addition justified.
- [ ] Read-only root filesystem with narrow writable mounts.
- [ ] Seccomp profile set; AppArmor and SELinux considered where the node supports them.
- [ ] No host namespaces or hostPath unless the workload is a documented system component.
- [ ] Resource requests and limits set so QoS and eviction are predictable.
- [ ] Image pinned by digest and pulled from an approved registry.
- [ ] The hardened pod was started and served a real request.

## Sources

Retrieved 2026-12-08.

- Kubernetes, "Configure a Security Context for a Pod or Container" — field semantics and examples. https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
- Kubernetes, "Pod Security Standards" — baseline and restricted control lists. https://kubernetes.io/docs/concepts/security/pod-security-standards/
- Kubernetes, "Restrict a Container's Syscalls with seccomp" — profile types. https://kubernetes.io/docs/tutorials/security/seccomp/
- Kubernetes, "Restrict a Container's Access to Resources with AppArmor" — profile loading and annotation/field behavior. https://kubernetes.io/docs/tutorials/security/apparmor/
- Kubernetes, "Images" — image names, tags and digests. https://kubernetes.io/docs/concepts/containers/images/
- Kubernetes, "Pull an Image from a Private Registry" — pull secrets. https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/
