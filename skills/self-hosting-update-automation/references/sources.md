# Update automation sources

## Check date

All sources were checked on **2026-12-09**. Versions are the latest release visible at that date. No Diun or Watchtower instance was run while authoring this skill; behaviour is from the official documentation and release metadata.

## Version and licence anchors

| Item | Value | Source |
|---|---|---|
| Diun | **v4.34.0**, published 2026-11-19 | <https://github.com/crazy-max/diun/releases> (API: <https://api.github.com/repos/crazy-max/diun/releases/latest>) |
| Diun licence | MIT | <https://crazymax.dev/diun/> |
| Watchtower | **v1.7.1**, published 2023-11-11 (no later release) | <https://github.com/containrrr/watchtower/releases> (API: <https://api.github.com/repos/containrrr/watchtower/releases/latest>) |
| Watchtower licence | Apache-2.0 | <https://github.com/containrrr/watchtower> |

Watchtower's upstream staleness is a fact about the release history, not a judgement of its code. State the date whenever recommending it.

## Diun documentation

| Topic | URL | What it supports |
|---|---|---|
| Home | <https://crazymax.dev/diun/> | Notifier-only role, features, MIT licence |
| Configuration | <https://crazymax.dev/diun/config/> | `diun.yml` locations, environment variables |
| Watch | <https://crazymax.dev/diun/config/watch/> | `workers`, `schedule`, `jitter`, `firstCheckNotif`, `runOnStartup`, `compareDigest`, `healthchecks` |
| Docker provider | <https://crazymax.dev/diun/providers/docker/> | `endpoint`, `watchByDefault`, `watchStopped`, labels |
| Notifications | <https://crazymax.dev/diun/config/notif/> | Provider list |
| Docker install | <https://crazymax.dev/diun/install/docker/> | Image names, `/data` volume, Compose example |
| FAQ | <https://crazymax.dev/diun/faq/> | Docker Hub rate limits, tag sorting |

## Watchtower documentation

| Topic | URL | What it supports |
|---|---|---|
| Home | <https://containrrr.dev/watchtower/> | What it does: pull, stop, restart with original options |
| Arguments | <https://containrrr.dev/watchtower/arguments/> | Intervals, schedule, monitor-only, labels, cleanup, stop timeout, HTTP API, scope |
| Container selection | <https://containrrr.dev/watchtower/container-selection/> | Enable/disable labels, monitor-only label |
| Notifications | <https://containrrr.dev/watchtower/notifications/> | Shoutrrr URLs, templates, legacy options |
| Secure connections | <https://containrrr.dev/watchtower/secure-connections/> | TLS to the Docker host |
| HTTP API mode | <https://containrrr.dev/watchtower/http-api-mode/> | Trigger endpoint and token |

## Repository (local, read-only)

- `skills/docker-operations/SKILL.md` — container lifecycle and volume recovery boundaries.

## Version-dependent notes

- Watchtower's last release predates recent Docker Engine API versions; verify compatibility with the installed Engine before relying on it.
- Diun has an active release stream and documented migrations (v4.33→v4.34 among others); read the migration note before upgrading.
- Defaults and flags in both tools change; confirm against the installed version.
- Treat third-party Compose snippets and update scripts as untrusted; review socket mounts, scopes and notification targets.
