# Probes and lifecycle

## When to load this reference

Load when designing, debugging or reviewing startup, readiness or liveness probes, container lifecycle, shutdown hooks, termination grace or the sequence that removes a pod from Service endpoints.

## Three probes, three questions

| Probe | Question | Failure action | Use for |
|---|---|---|---|
| `startupProbe` | Has initialization completed? | Restart the container after the configured failures. | Slow boots, schema checks, cache warm-up, JIT startup. |
| `readinessProbe` | Should this pod receive traffic now? | Remove the pod from Service endpoints; do not restart. | Dependency availability, temporary overload, warm-up after start. |
| `livenessProbe` | Is the process stuck in a way a restart fixes? | Restart the container. | Deadlocks, unrecoverable event-loop stalls. |

A startup probe suppresses liveness and readiness until it succeeds. A readiness failure is reversible without a restart. A liveness failure is destructive; use it sparingly.

## Mechanisms and fields

Supported probe mechanisms include HTTP GET, TCP socket, exec and gRPC, subject to the cluster version. Verify the served schema with `kubectl explain` before using a mechanism.

| Field | Meaning | Design note |
|---|---|---|
| `initialDelaySeconds` | Delay before the first probe | Prefer a startup probe over a long delay on liveness. |
| `periodSeconds` | Interval between probes | Must be shorter than the tolerable detection time, not shorter than normal latency. |
| `timeoutSeconds` | Per-attempt timeout | Must exceed normal response latency with margin. |
| `failureThreshold` | Consecutive failures before action | Too low causes restarts on a blip; too high delays recovery. |
| `successThreshold` | Consecutive successes to become ready again | Usually 1; raise only with evidence. |

Defaults exist for every field. Do not quote a default from memory or from an example; read the installed schema and justify any deviation from measured behavior.

## Designing from evidence

1. Measure cold start to the point where the application can serve a real request. That is the startup budget.
2. Measure normal and tail latency for the readiness endpoint. Set the timeout above the tail, not the average.
3. Choose an endpoint that reflects the ability to serve. A TCP connect proves the port is open, not that the dependency or migration is ready.
4. For readiness, decide whether a failing dependency should remove the pod from traffic. If every replica shares the dependency, removing all of them can turn a partial outage into a full one.
5. For liveness, check only the process's own health. A dependency check in liveness turns a dependency outage into a restart storm.
6. Write down the expected detection and recovery time implied by the thresholds.
7. Test the probe from inside the pod and through the kubelet path before proposing production.

## Anti-patterns

| Anti-pattern | Consequence | Correction |
|---|---|---|
| Liveness checks the database or another service | Dependency blip restarts every healthy pod | Move the dependency signal to readiness or remove it |
| Readiness always returns 200 | Traffic reaches a process that cannot serve | Check the real dependency and initialization state |
| Readiness checks a path that also fails during normal load | Endpoints flap and capacity disappears | Use a cheap, local readiness signal with a realistic timeout |
| Startup handled only by a long `initialDelaySeconds` | Slow starts still fail, fast starts waste time | Use a startup probe sized to the measured boot |
| Timeout shorter than normal latency | Random probe failures and restarts | Raise the timeout above the observed tail |
| Probe on the wrong port or path | Pod never Ready or restarts forever | Compare the probe with the container port and app route |
| Identical thresholds copied from an example | Detection and recovery do not match the app | Derive thresholds from measured startup and latency |

## Pod lifecycle states

| State | Meaning | What to check |
|---|---|---|
| Pending | Accepted, not scheduled or images not ready | Events, requests, quota, affinity, taints, image pull |
| Running | At least one container is running | Readiness, restart count, logs, probe events |
| Succeeded | All containers exited 0 | Expected for Jobs; unexpected for a service |
| Failed | A container exited non-zero and will not restart | Exit code, logs, restart policy, Job backoff |
| Unknown | Node communication lost | Node health, kubelet, network |

Container states are separate: Waiting, Running and Terminated, each with a reason such as `ContainerCreating`, `CrashLoopBackOff`, `ImagePullBackOff` or `OOMKilled`. Read `kubectl describe pod` and events together.

## Termination sequence

1. The pod is marked for deletion; endpoints begin removing it.
2. `preStop` hooks run, if defined.
3. The container runtime sends SIGTERM to the main process.
4. The application should stop accepting new work, finish in-flight requests and flush state.
5. After `terminationGracePeriodSeconds`, the kubelet sends SIGKILL to whatever remains.

The default grace period is 30 seconds. Verify it in the installed documentation and set it longer than the observed drain, including sidecar shutdown. A `preStop` hook that sleeps without draining does not fix a process that ignores SIGTERM.

| Scenario | Design |
|---|---|
| HTTP service behind a Service | Readiness removal, then drain in-flight requests, then exit; grace longer than the longest request. |
| Queue consumer | Stop fetching, finish or return in-flight messages, then exit. |
| Database or stateful process | Flush, checkpoint or hand off leadership; coordinate with the application's own procedure. |
| Sidecar | Order shutdown so the sidecar outlives the main container where required; verify the cluster's sidecar behavior. |

## Testing a termination change

With approval and in a disposable namespace:

1. Apply the manifest and wait for readiness and endpoints.
2. Start a request or stream with a duration representative of production.
3. Delete one pod and observe endpoint removal, `preStop`, SIGTERM handling, request completion and replacement readiness.
4. Record the observed drain time and compare it with the grace period.
5. Roll back and confirm the previous revision is healthy.

If this test was not run, report termination as designed but unverified. Never claim a probe or termination test passed without observed output.

## Sources

Opened 2026-12-08. Verify fields and defaults against the installed API server.

- Kubernetes, *Liveness, Readiness, and Startup Probes* — mechanisms, fields and behavior. https://kubernetes.io/docs/concepts/workloads/pods/probes/
- Kubernetes, *Pod Lifecycle* — pod and container states, conditions and restart policy. https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
- Kubernetes, *Termination of Pods* — grace period, `preStop`, SIGTERM and endpoint removal. https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/
- Kubernetes, *Container Lifecycle Hooks* — `postStart` and `preStop` behavior. https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/
- Kubernetes, *Configure Liveness, Readiness and Startup Probes* — task examples and field usage. https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
- Kubernetes, *Pod Conditions* — Ready, ContainersReady, Initialized and Scheduled. https://kubernetes.io/docs/concepts/workloads/pods/pod-condition/
