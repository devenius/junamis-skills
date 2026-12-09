# Container update automation

## When to load this reference

Load when a host runs Watchtower, Diun or another image-polling notifier, or when an operator proposes automatic image updates for containers this skill operates. It covers the runtime mechanics, the rollback obligation and the staleness of the tools. Estate-wide update policy belongs to `self-hosting-update-automation`; this reference stays with the container and host.

## Notify first, apply second

Blind auto-update couples three unrelated risks: the new image may be broken, it may be incompatible with the running configuration or volume schema, and it may restart at the worst possible time. A notify-only check keeps a human in the loop and preserves the rollback window.

| Mode | What it does | When it is appropriate |
|---|---|---|
| Notify only | Polls the registry and reports the current and available digest | Default for anything stateful or user-facing |
| Apply with approval | A human reads the changelog, then pulls and recreates | When a backup and a tested rollback exist |
| Blind auto-apply | Pulls and restarts without review | Only stateless, disposable workloads with a proven rollback |

Notify-first still needs a pinned digest, a changelog link in the message, a backup before the update, and a recorded way back to the previous digest.

## Watchtower

Watchtower pulls new images and restarts containers, and it needs access to the Docker socket, which is host-root equivalent (see `docker-security`). Its last release was v1.7.1 on 2023-11-11; treat that staleness as a maintenance and security risk and prefer a maintained mechanism where one exists. If it is used, enable label-based selection, run `--dry-run` first, use monitor-only mode and notifications, and never give it every container on the host.

## Diun

Diun checks registries and notifies; it does not update containers. Version 4.34.0 was released 2026-11-19 with signed releases and SBOM/provenance. It still needs registry credentials and a notification channel, and the message can leak image names or tokens if the channel is untrusted.

## Registry and credential handling

- Use a read-only registry credential for polling, not a push credential.
- Pin production images by digest; a moving tag makes the notification meaningless.
- Keep the previous image locally until the new one is verified, or record its digest so it can be pulled again.
- Never put registry tokens in a notification payload or a container label.

## Rollback and verification

1. Record the current digest and configuration.
2. Back up stateful volumes (see [Backup and recovery](backup-and-recovery.md)).
3. Pull the new image and read its changelog and health check.
4. Recreate in a change window, not on a timer.
5. Verify health, logs, data and the critical journey.
6. Roll back to the recorded digest if verification fails, and keep the evidence.

## Sources

- Watchtower v1.7.1 release (2023-11-11): https://github.com/containrrr/watchtower/releases
- Diun 4.34.0 release (2026-11-19): https://github.com/crazy-max/diun/releases
- Docker runtime and volume documentation already cited in `sources.md`.
