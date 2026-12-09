# Notify versus apply

Checked 2026-12-09. This is the policy layer; tool configuration is in [Diun and Watchtower](diun-watchtower.md).

## The two models

| Model | Tool | What it does | What it cannot do |
|---|---|---|---|
| Notify | Diun | Checks registries on a schedule, compares tag or digest, sends a notification | Change anything; it is a notifier only |
| Apply | Watchtower | Pulls the new image, stops the container, restarts it with the original options | Decide whether the new version is safe; there is no built-in canary or rollback |

Notify-first is the default because it keeps a human in the decision while still removing the "we never noticed" failure. Apply is justified only after the decision has been made repeatable: a known-good rollback, a maintenance window, a narrow scope and an owner.

## Choosing per service

| Service class | Default policy | Why |
|---|---|---|
| Stateless web/API with health check | Notify, or apply in a window | Easy to restart and revert |
| Database or search engine | Notify + manual apply | Migrations may be irreversible |
| Identity/SSO, secrets, reverse proxy | Notify + manual apply | Blast radius is the whole estate |
| Storage, backup, file gateway | Notify + manual apply | Data integrity and restores |
| The updater itself | Manual | A self-updating updater can remove its own rollback |
| Throwaway/lab containers | Apply with cleanup | Low value, fast recovery |
| Anything on `latest` | Neither until pinned | You cannot detect or revert a change you cannot name |

Write the policy down per service. "We use Watchtower" is not a policy; "Watchtower applies only to `com.example.watchtower.enable=true`, in the Sunday 02:00 window, and every such service has a recorded digest and a tested restore" is.

## Blast radius

1. Start with zero containers watched.
2. Enable one label per container.
3. Observe a full cycle with `--monitor-only`.
4. Apply to one non-critical service.
5. Widen only after a successful update *and* a successful rollback drill.

Scope by label (`--label-enable` + `com.centurylinklabs.watchtower.enable=true`) or by explicit container names. Use `--scope` when several Watchtower instances must not touch each other's containers.

## Maintenance windows

- Use Watchtower `--schedule` (six-field cron) or Diun `watch.schedule` so checks and applies land in a known window.
- Announce the window, keep it away from on-call handoff and peak traffic.
- Do not combine `--interval` and `--schedule`; choose one.
- During a freeze, stop the updater rather than trusting it to skip.
- Pair the window with a backup that finished before it.

## Pinning and rollback

- Pin by digest (`image@sha256:...`) when reproducibility matters; pin by immutable version tag when humans must read it.
- Record the current digest before every change: `docker inspect --format '{{index .RepoDigests 0}}' <container>`.
- Keep the previous image until the new one is verified. Watchtower `--cleanup` deletes it; decide explicitly.
- Keep the Compose file or `docker run` command that created the container, because Watchtower reuses the original options, not your edited file.
- Back up stateful volumes before the window and know how to restore them.
- Write the revert as an exact command, not a description.

## Approval and ownership

Every watched service needs an owner who can approve a restart and respond if it fails. An updater that restarts a service nobody owns turns a routine change into an unowned outage. Route notifications to that owner, not to a general channel.

## When apply is the wrong answer

- The service has no health check or the check does not reflect user-facing health.
- The upgrade runs a one-way migration.
- There is no retained previous image or volume backup.
- The container is on a mutable tag.
- Nobody is available during the window.
- The platform panel already manages updates; two updaters compete.

In those cases use notify, or the platform's reviewed update flow, and fix the missing precondition first.
