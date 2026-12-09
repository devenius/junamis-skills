# Deployment

## When to load this reference

Load when installing Redis Insight, choosing between desktop, Docker and Kubernetes, mapping ports and volumes, configuring environment variables, or putting the UI behind a reverse proxy.

## Deployment choices

| Option | Install shape | Default port | Data location | Auth |
|---|---|---|---|---|
| Desktop | Native package for Windows, macOS or Linux | 5530 | User home directory app data | Local OS user |
| Docker | `redis/redisinsight` image | 5540 | `/data` inside the container | None built in |
| Kubernetes | Helm chart or manifests | Chart-defined | Persistent volume claim | None built in; use ingress auth |
| Cloud VM | Docker or package on a host | 5540 if Docker | Host volume | None built in |
| Redis Cloud console | Provider-hosted | n/a | Provider-managed | Provider account |
| VS Code extension | Editor extension | n/a | Editor-managed | Editor/OS |

Defaults are configuration, not guarantees. Confirm them on the running instance with `docker port`, `docker inspect` and the UI's own settings.

## Docker baseline

```bash
docker run -d --name redisinsight \
  -p 127.0.0.1:5540:5540 \
  -v redisinsight:/data \
  -e RI_ENCRYPTION_KEY="$(cat /run/secrets/insight_key)" \
  redis/redisinsight:<pinned-version>
```

- `-p 127.0.0.1:5540:5540` binds to loopback. Dropping the `127.0.0.1:` part publishes on every interface.
- `-v redisinsight:/data` persists connections and history.
- Pass the encryption key from a secret, never as a literal in a shell that records history or in a committed compose file.
- Pin a version tag or digest instead of `latest`.

## Kubernetes shape

A minimal safe deployment has:

- a `Deployment` with the pinned image and `RI_ENCRYPTION_KEY` from a `Secret`;
- a `PersistentVolumeClaim` mounted at `/data`;
- a `Service` of type `ClusterIP`, not `LoadBalancer` or `NodePort` by default;
- an `Ingress` that terminates TLS and enforces authentication, with a timeout above 30 seconds;
- a `NetworkPolicy` that limits who can reach the pod;
- a read-only ACL user for the Redis connection.

Do not put the encryption key in a `ConfigMap`. Treat the PVC as a secret, including its snapshots.

## Configuration environment variables

| Variable | Purpose | Notes |
|---|---|---|
| `RI_APP_PORT` | Listening port | Docker 5540, desktop 5530. |
| `RI_APP_HOST` | Bind host | Docker 0.0.0.0 by default; bind privately. |
| `RI_ENCRYPTION_KEY` | Encrypts sensitive data in `/data` | Docker only per docs; must be reused on later runs. |
| `RI_SERVER_TLS_KEY` | HTTPS private key | Serving TLS, not authentication. |
| `RI_SERVER_TLS_CERT` | HTTPS certificate | Must match the served host. |
| `RI_PROXY_PATH` | Subpath when behind a proxy | Path rewriting is not supported. |
| `RI_DATABASE_MANAGEMENT` | Set `false` to disable connection management | Useful for shared instances. |
| `RI_LOG_LEVEL` | Log verbosity | Lower it in production to avoid leaking query text. |
| `RI_FILES_LOGGER` / `RI_STDOUT_LOGGER` | Log destinations | Docker logs live in `/data/logs`. |
| `RI_ACCEPT_TERMS_AND_CONDITIONS` | Accept the EULA non-interactively | Understand the license first. |

Module-specific views only appear when the connected Redis exposes the module.

## Preconfigured connections

Connections can be supplied with environment variables or a JSON file, for example `RI_REDIS_HOST*`, `RI_REDIS_PORT*`, `RI_REDIS_USERNAME*`, `RI_REDIS_PASSWORD*`, `RI_REDIS_TLS*` and the TLS CA/cert/key variants, or `RI_PRE_SETUP_DATABASES_PATH` for a JSON file.

- The `*` is a unique connection identifier.
- Changes apply after a restart.
- Restarting without the variables removes the connections they created.
- The JSON file format matches an exported connections file, and the `id` values must be unique.
- A preconfigured password in an environment variable is still a secret; use a secret manager.

## Reverse proxy

- Set the request timeout above 30 seconds; some requests are long-running.
- Proxy the WebSocket path as well as HTTP if the UI uses sockets.
- Terminate TLS at the proxy and authenticate there.
- Use `RI_PROXY_PATH` for a subpath; arbitrary path rewriting breaks the UI.
- Restrict the proxy to the intended users and log access.

## Upgrade and teardown

1. Record the version, volume name and key location.
2. Back up the volume (as a secret) or accept the loss.
3. Stop the old container or pod.
4. Start the new pinned version with the same volume and key.
5. Verify connections and history decrypt, then remove the old image.

For teardown, delete the workload, then securely destroy the volume and revoke every credential stored in it. Deleting the container alone leaves the secret on disk.
