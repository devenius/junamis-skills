# Update automation failure modes

Checked 2026-12-09. Diagnose in this order: was the change detected, was it applied, did the service stay healthy, and can it be reverted?

## 1. The update was never detected

- Image is on a mutable tag and the tool compares tags only; Diun `compareDigest` should be true.
- Container is not labeled (`diun.enable=true`) and `watchByDefault` is false.
- The provider is not watching the right engine or endpoint.
- Registry credentials are missing, so the manifest request fails silently or 401s.
- Docker Hub rate limit is rejecting the check.
- The watcher itself is down; use a healthcheck (healthchecks.io or equivalent) so silence is visible.

## 2. The update was detected but not applied

- Watchtower scope or label filters exclude the container.
- `--monitor-only` is set globally or per container.
- Interval and schedule are both set (invalid) or the schedule never fires in the time zone you assumed (default UTC).
- The container is stopped and `--include-stopped`/`--revive-stopped` are not set.
- Two Watchtower instances with different scopes are fighting.
- The HTTP API mode is on without periodic polls, so nothing runs until someone calls it.

## 3. The service broke after the update

1. Check the container state, exit code and logs first; distinguish "did not start" from "started but unhealthy".
2. Record the new digest and the previous digest before touching anything else.
3. Revert to the previous image digest and recreate the container with the original options.
4. If the new version migrated a database or changed a volume format, restoring the pre-update backup is part of the rollback, not an afterthought.
5. Confirm the health check and the application's own check, then write down the cause.

Do not "fix forward" under pressure on a service you cannot test.

## 4. Rollback is impossible

Causes: the old image was pruned by `--cleanup`; the tag is mutable and points at the new image; the volume was migrated; no Compose file or run command was kept.

Responses:

- Re-pull the pinned digest if it still exists in the registry.
- Restore the volume from backup into a scratch container first.
- If neither exists, treat it as data loss: stop, preserve the current state for forensics, and involve the owner.
- Change the policy so the next update retains the artifact.

## 5. The updater is the vulnerability

- Watchtower needs the Docker socket with write access: a compromised updater is host root.
- A `:ro` socket mount does not reduce this; the API is the privilege.
- Mitigations: dedicated host, restricted socket proxy, narrow scope, no public HTTP API, token from a secret file, pinned image, reviewed configuration.
- Watchtower v1.7.1 dates from 2023-11-11 and has had no release since. Disclose this; prefer a maintained tool or the platform's update flow where the risk is unacceptable.

## 6. Notifications are wrong or missing

- Webhook/token expired or rotated.
- Wrong channel or scope, so a different team is paged.
- Notification volume floods the channel until people mute it.
- The message says "updated" without the old and new digest, so it is not actionable.

Send a test, include the image, old digest and new digest, and route to the owner.

## 7. Two mechanisms collide

Symptoms: restart loops, a container updated twice, a Compose stack recreated under a running updater.

- Keep one updater per scope.
- If a platform panel (Portainer/Coolify/Dokploy) manages the stack, disable the standalone updater there.
- Pin the updater's own image and exclude it from its own scope.

## Reporting

Record the target, old and new digest, timestamps, health evidence, rollback command and result. Mark a rollback as untested if it was not run. Never present a restart as a successful update.
