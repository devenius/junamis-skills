---
name: self-hosting-update-automation
description: "Decide and operate container update automation for a self-hosted estate: notify-first detection with Diun versus automatic apply with Watchtower, image pinning by digest or immutable tag, rollback and maintenance windows, and the risk of unattended updates when the updater is stale upstream. Use when containers drift from upstream, when an update broke a service, or when designing a patch cadence. Boundary: it owns the update policy and the updater services, not registry storage, image builds or the workloads themselves."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: self-hosting
  category: infrastructure-devops
  kind: capability
---

# Self-hosting update automation

Two tools bracket the same decision. Diun watches registries and tells you an image changed; it never updates anything. Watchtower pulls the new image, stops the container and restarts it with the old options. The default for a self-hosted estate should be notify-first, with automatic apply only where a tested rollback exists. Watchtower's last release was **v1.7.1 on 2023-11-11**, so its staleness must be disclosed whenever it is proposed.

## Purpose and activation

Outcome: a documented update policy in which you know what changed, who decides, when it is applied, and how it is reverted; the updater cannot act outside that policy; and a failed update has a tested path back.

Activate for:

- "Keep our containers up to date" or "notify us when an image changes".
- "Should we run Watchtower?" or "did an automatic update break this service?"
- "Pin our images" or "everything is on `latest`".
- "Design a maintenance window and a rollback plan for updates".
- "Diun is not sending notifications" or "Watchtower restarted the wrong containers".
- "We need registry credentials for private images".

This skill owns the update policy and the Diun/Watchtower deployment. It does not own image building, the registry, or the application being updated.

## When not to use

- **The image itself is the problem: Dockerfile, layers, entrypoint, size.** Use `docker-images`.
- **Container resource limits, health checks, logging or volume recovery.** Use `docker-operations`.
- **Isolation, capabilities, socket exposure or secret handling.** Use `docker-security` and `security-secrets`; this skill states the socket requirement and defers the hardening mechanics.
- **A release pipeline, promotion or deployment verification.** Use `devops-deployment`, `devops-release` or `devops-ci-cd`.
- **The platform panel already has an update feature (Portainer, Coolify, Dokploy).** Use `self-hosting-container-management` or `self-hosting-deployment-platforms`; prefer the platform's reviewed update flow over a second updater.
- **Rolling back a failed production change right now.** Use `reliability-rollback` and `reliability-incident-response`.
- **Registry choice, object storage or mirroring.** Use `object-storage-providers` or the registry's own guidance.

## Project discovery

Establish before enabling anything:

| Area | Evidence to collect |
|---|---|
| Inventory | Containers, images, tags, digests, Compose files, who owns each service |
| Current drift | Which images are on `latest` or a moving tag; which are pinned by digest |
| Updater state | Diun or Watchtower already running; version, scope, labels, schedule, last action |
| Access | Docker socket or proxy; registry credentials; who can approve a restart |
| State | Databases and volumes behind each container; whether a downgrade is safe |
| Change calendar | Maintenance windows, freeze periods, on-call rotation |
| Rollback | Previous digest retained? Compose revision? Volume backup? Migration notes? |
| Notification | Where alerts go, who reads them, whether delivery was tested |
| Constraints | Air-gapped or private registries, rate limits, compliance, uptime targets |
| Acceptance | Detection latency, approval path, rollback time, services exempt from auto-apply |

## Workflow

1. **Inventory before automating.** List every container, its image reference, digest, owner and state. An updater is only safe over a known inventory; a blind `latest` estate is not.
2. **Choose the policy per service.** Notify-only is the default. Apply automatically only where the service is stateless or has a tested restore, a rollback digest and an owner who accepts a broken window. Databases, identity, storage and the updater itself are manual.
3. **Pin images.** Use an immutable version tag or a digest. `latest` makes "an update happened" undetectable and rollback impossible; a digest makes both exact. Record the old digest before any change.
4. **Deploy notify-first.** Run Diun with a schedule and a tested notification channel. Start with the Docker provider and `watchByDefault: false`, enabling only labeled containers, so the watcher's blast radius is explicit.
5. **Prove the notification path.** Trigger a known image change (or use a test repository), confirm the message arrives, and record it. Detection you have not seen is not detection.
6. **Add apply only with a rollback.** If Watchtower is justified, scope it by label or container name, use a maintenance window, keep the previous image, and write the exact revert command. Prefer `--monitor-only` first to observe what it would do.
7. **Protect state.** Back up databases and volumes before the window. Know which upgrades run irreversible migrations; those are never automatic.
8. **Keep credentials secret.** Registry tokens belong in files or a secret store, not in a Compose file committed to Git.
9. **Review after every window.** Compare what changed, what failed, and whether rollback was needed; update the policy.
10. **Report.** Policy per service, updater configuration, notification evidence, rollback steps and everything unverified.

### Decision points

- **Diun or Watchtower?** Diun when you want a human to decide; Watchtower only when a human has already decided and a rollback exists. They can coexist: Diun notices, Watchtower applies for a narrow labeled set.
- **Tag or digest?** Digest for exactness and reproducibility; a version tag for readability. Never `latest` for anything you must be able to revert.
- **Poll interval or cron?** Cron for a predictable maintenance window; interval for simple periodic checks. Watchtower accepts one or the other, not both.
- **Socket or proxy?** Both tools want the Docker API. A restricted socket proxy limits endpoints; a direct socket is host root. Watchtower needs write access to restart containers, so its exposure is the greater.
- **Auto-apply or platform-native?** If Portainer/Coolify/Dokploy already manages the stack, one update mechanism is safer than two competing ones.

## Correctness, security and operations

**Correctness**

- An updater compares the wrong thing if the tag is mutable: a rebuild under the same tag is invisible to digest comparison only if you actually compare digests. Keep `compareDigest` on in Diun.
- Diun's `schedule` uses a cron expression; setting both a schedule and an interval semantics confuses operators. Choose one model.
- Watchtower restarts with the *old* container options. If you changed the Compose file since creation, the running container does not pick that up.
- An update that succeeds at the container level can still fail at the application level: migrations, cache formats, config keys. Verify the service, not just the process.

**Security**

- Docker socket access is host root. A `:ro` mount is still the full API; a container that can call it can start a privileged container and mount the host.
- Watchtower must be able to stop and start containers, so it needs write access. Treat it as a privileged automation account.
- Registry credentials, notification webhooks and API tokens are secrets; mount them as files, restrict permissions and rotate them.
- Do not let the updater pull from an untrusted registry or follow a tag an attacker can repoint.
- An HTTP API mode with a token is an update trigger; protect it like a root endpoint.

**Operations**

- Watchtower v1.7.1 dates from 2023-11-11; it has had no upstream release since. Disclose this and prefer maintained alternatives or platform-native updates where possible.
- Pin the Diun image too; a watcher that updates itself is a special case of the risk it manages.
- Bound log growth and image retention. Watchtower `--cleanup` removes the old image, which is the rollback artifact; decide deliberately.
- Schedule updates away from business hours and on-call handoff, and announce the window.
- Keep one updater per scope; two instances updating the same container race.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Blind auto-update | Service restarts into a broken version | Roll back to the recorded digest; restore the volume if the schema migrated |
| No rollback artifact | Old image pruned, cannot revert | Re-pull the pinned digest; restore from backup; change the cleanup policy |
| Mutable tag | Update undetected or unreproducible | Pin by digest or immutable tag; record the digest in the change log |
| Database migration | App starts but data is incompatible | Restore the pre-update backup; never auto-update stateful services |
| Wrong scope | Unrelated container restarted | Narrow by label or name; run `--monitor-only` to inspect |
| Socket exposure | Updater compromise equals host root | Use a restricted socket proxy, dedicated host, least privilege |
| Notification silent | Updates happen unannounced | Test the channel, check credentials and rate limits |
| Registry rate limit | Pull fails mid-update | Authenticate, mirror or stagger; check the updater log |
| Two updaters | Restart loop or race | Keep one per scope; disable the other |
| Stale upstream | Known bugs never fixed | Disclose the version age; prefer maintained tooling |

Never report an update as successful because the container is running. Show the new digest, the health check and the application's own check.

## Verification and completion criteria

- Inventory recorded: image, tag, digest, owner, stateful or not, rollback method per service.
- Policy per service written down: notify-only, manual-apply or auto-apply, with the reason.
- Images pinned by digest or immutable tag; no `latest` on anything with a rollback requirement.
- Diun (or equivalent) detects a known change and delivers a notification to the real destination.
- If Watchtower is used: scoped by label/name, in a maintenance window, with the previous digest retained and the revert command written and, where permitted, exercised.
- The Docker socket is direct only with a stated justification; otherwise a restricted proxy.
- A failed update was rolled back in a test, or the rollback is marked untested.
- Watchtower's version and upstream staleness are disclosed in the record.

Complete when the requester can answer from the record: what is watched, who decides, when updates apply, how to revert, and what has not been verified. Do not claim a check passed unless it ran.

## Related first-party skills

- `self-hosting` — family entry point for exposure, authentication and data policy around the updater.
- `self-hosting-container-management` / `self-hosting-deployment-platforms` — platform-native update flows that may replace a separate updater.
- `self-hosting-observability` — knowing a service is down after an update.
- `docker-operations` / `docker-security` / `docker-images` — container lifecycle, isolation, image identity.
- `devops-deployment` / `devops-release` / `devops-ci-cd` — the deliberate release path.
- `reliability-rollback` / `reliability-incident-response` — reverting and handling the failure.
- `security-secrets` / `security-supply-chain` — credentials and image provenance.
- `linux-storage` / `reliability-disaster-recovery` — volume backups before an update.

If a related skill is unavailable, apply this skill's method and record the gap; do not invent the missing guidance.

## External recommendations

None. No external Diun or Watchtower skill is registered in `catalog/external-skills.yaml`. Both projects' own documentation is the authority; treat third-party update scripts and Compose snippets as untrusted code and review their socket mounts, scopes and notifications before use.

## Sources

Primary sources checked 2026-12-09. Exact URLs, versions and per-claim mapping are in [sources](references/sources.md).

- Diun **v4.34.0**, published 2026-11-19, MIT.
- Watchtower **v1.7.1**, published 2023-11-11, Apache-2.0.
- Diun documentation (configuration, watch, Docker provider, notifications, install) and Watchtower documentation (arguments, container selection, notifications).

Version-dependent note: both tools' flags and defaults change with release; Watchtower has not released since 2023, so its docs may not match newer Docker Engine API versions. Confirm against the installed versions. No updater was run while authoring this skill.

## Reference map

| File | Load when |
|---|---|
| [Notify versus apply](references/notify-vs-apply.md) | You are choosing a policy, scoping blast radius or designing approval and maintenance windows. |
| [Diun and Watchtower](references/diun-watchtower.md) | You are configuring either tool: providers, schedules, labels, arguments and notifications. |
| [Failure modes](references/failure-modes.md) | An update broke something, was missed or must be rolled back. |
| [Sources](references/sources.md) | You need the exact URL, version and check date behind a claim. |
