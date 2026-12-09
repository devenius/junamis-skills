# Diun and Watchtower configuration

Checked 2026-12-09. Versions: Diun v4.34.0 (2026-11-19), Watchtower v1.7.1 (2023-11-11).

## Diun (notify only)

Official docs: <https://crazymax.dev/diun/>. Image `crazymax/diun` (also `ghcr.io/crazy-max/diun`). It stores a bbolt database at `/data` and can read a `diun.yml` config file (`/etc/diun/`, `$XDG_CONFIG_HOME`, `$HOME/.config/`, or the working directory; override with `--config`).

Minimal shape (from the official install example):

```yaml
services:
  diun:
    image: crazymax/diun:latest   # pin this in real use
    command: serve
    volumes:
      - "./data:/data"
      - "/var/run/docker.sock:/var/run/docker.sock"
    environment:
      - "DIUN_WATCH_SCHEDULE=0 */6 * * *"
      - "DIUN_WATCH_JITTER=30s"
      - "DIUN_PROVIDERS_DOCKER=true"
    healthcheck:
      test: ["CMD", "diun", "healthcheck"]
```

Key `watch` settings (<https://crazymax.dev/diun/config/watch/>):

| Setting | Default | Note |
|---|---|---|
| `workers` | 10 | Concurrent checks |
| `schedule` | — | Cron expression; remove it to run once |
| `jitter` | 30s | Random delay before a run; only with `schedule` |
| `firstCheckNotif` | false | Notify on the very first analysis |
| `runOnStartup` | true | Check immediately when it starts |
| `compareDigest` | true | Compare registry digest before pulling the manifest; keep it true, especially with Docker Hub rate limits |
| `healthchecks` | — | Ping healthchecks.io (self-hostable) to detect a dead watcher |

Providers: Docker, Containerd, Kubernetes, Swarm, Nomad, Dockerfile, File (<https://crazymax.dev/diun/config/providers/>). Docker provider defaults: `watchByDefault: false`, `watchStopped: false` (<https://crazymax.dev/diun/providers/docker/>).

Docker labels (same page):

- `diun.enable=true` to opt a container in.
- `diun.watch_mode` = `tag` (default), `all`, `semver`, `semver+prereleases`.
- `diun.notify_on` = `new;update` by default; `unchange` is available.
- `diun.include_tags` / `diun.exclude_tags` regular expressions.
- `diun.max_tags`, `diun.assume_immutable_tags`, `diun.regopt`.

Notifications: Gotify, Mail, Slack, Telegram, Teams, Discord, Matrix, MQTT, Ntfy, Pushover, Rocket.Chat, Signal REST, Webhook, Apprise, AMQP, Elasticsearch and a Script provider (<https://crazymax.dev/diun/config/notif/>). Keep webhook URLs and tokens in files or secrets.

Socket note: the Docker provider needs the Docker API. It only reads, but a read-only mount is still the full privileged API; use a restricted socket proxy where the provider supports an endpoint.

## Watchtower (apply)

Official docs: <https://containrrr.dev/watchtower/>. Image `containrrr/watchtower`. It needs the Docker socket to stop and start containers.

Selected arguments (<https://containrrr.dev/watchtower/arguments/>):

| Argument | Env | Default | Use |
|---|---|---|---|
| `--interval` | `WATCHTOWER_POLL_INTERVAL` | 86400 s | Poll period |
| `--schedule` | `WATCHTOWER_SCHEDULE` | — | Six-field cron; cannot combine with interval |
| `--monitor-only` | `WATCHTOWER_MONITOR_ONLY` | false | Notify without updating |
| `--label-enable` | `WATCHTOWER_LABEL_ENABLE` | false | Only containers with the enable label |
| `--cleanup` | `WATCHTOWER_CLEANUP` | false | Remove old image after update (destroys rollback) |
| `--no-restart` | `WATCHTOWER_NO_RESTART` | false | Update without restarting |
| `--stop-timeout` | `WATCHTOWER_TIMEOUT` | 10s | Graceful stop before force |
| `--rolling-restart` | `WATCHTOWER_ROLLING_RESTART` | false | Restart one at a time |
| `--run-once` | `WATCHTOWER_RUN_ONCE` | false | One pass then exit |
| `--scope` | `WATCHTOWER_SCOPE` | — | Isolate multiple instances |
| `--http-api-update` | `WATCHTOWER_HTTP_API_UPDATE` | false | Trigger updates over HTTP |
| `--http-api-token` | `WATCHTOWER_HTTP_API_TOKEN` | — | Token for the HTTP API |

Container selection (<https://containrrr.dev/watchtower/container-selection/>):

- Exclude: label `com.centurylinklabs.watchtower.enable=false`.
- Include-only: `--label-enable` plus `com.centurylinklabs.watchtower.enable=true`.
- Per-container monitor-only: `com.centurylinklabs.watchtower.monitor-only=true`.
- No-pull per container: `com.centurylinklabs.watchtower.no-pull=true`.
- Scope: `com.centurylinklabs.watchtower.scope=<name>`.

Notifications use shoutrrr URLs via `WATCHTOWER_NOTIFICATION_URL`; the token URL is a secret (<https://containrrr.dev/watchtower/notifications/>).

## Coexistence

A common safe split: Diun watches everything and notifies; Watchtower watches a small labeled set in a maintenance window with cleanup disabled. Never let two updaters target the same container, and never let either update the updater itself unattended.
