# Failure modes and recovery

## Triage order

1. Is the host up and is there console access?
2. Are the panel containers/services running? (`docker ps`, `docker service ls`)
3. Is the port bound where you expect? (`ss -tlnp`)
4. Does the proxy reach the panel, and does the panel trust the proxy?
5. Is the data volume healthy and not full?
6. Is the certificate valid?
7. Did something change recently: update, proxy edit, DNS, firewall, disk?

Keep a console session open while changing anything that could remove your access.

## Symptom table

| Symptom | Likely cause | Check | Recovery |
|---|---|---|---|
| Dashboard unreachable on the port | Panel stopped, port closed, firewall | `docker ps`; `ss -tlnp`; firewall | Start the service; reopen only through the proxy or private network |
| Login loop / 401 / CSRF error | URL, `X-Forwarded-Proto` or Host mismatch | Browser URL; proxy headers; panel config | Align the public URL and trusted headers; do not disable CSRF |
| Redirect to wrong host | Panel configured with an old domain | Panel settings; proxy Host | Correct the domain and restart |
| HTTPS invalid/expired | ACME failed, DNS changed, port blocked | Certificate; ACME logs | Renew via the working challenge; keep a console path |
| Suddenly redirected to a setup page | Database lost or wrong volume | Volume mounts; database logs | Stop, restore matching data and secrets, do not "re-setup" over data |
| Unexpected admin account | Bootstrap window was exposed | Admin list; auth logs | Treat as compromise: rotate secrets, inspect host, rebuild from trusted backup |
| Update broke the panel | Bad release, failed migration | Container logs; release notes | Roll back image/release; restore snapshot if the DB migrated |
| Disk full | Images, builds, logs, Git clones | `df -h`; `docker system df` | Prune safely, expand disk, set retention |
| Deploy fails but panel works | Build resources, registry auth, port conflict | Build logs | Fix the specific cause; do not restart everything |
| App unreachable, panel fine | Proxy label, DNS, container health | `docker inspect`; proxy logs | Fix the route; confirm the container port |
| Swarm broken | Reinitialized or manager lost | `docker node ls` | Restore; do not re-run the installer on a live Swarm |
| SSH from panel fails | Key rotated or removed, network, host key | Panel logs; `authorized_keys`; reachability | Restore a scoped key; verify from the panel host |
| Data volume corrupted | Unclean shutdown, disk error | Filesystem/database logs | Restore the last verified backup; run filesystem checks on a copy |

## Compromise playbook

Because the panel is root-equivalent, assume host compromise if an unauthorized admin existed:

1. Do not keep operating the panel as if it were trustworthy.
2. Preserve evidence if an investigation is required: disk snapshot, panel logs, auth logs.
3. Isolate the host network while keeping console access.
4. Rotate every credential the host could reach: panel, SSH keys, registry tokens, Git tokens, application secrets, cloud keys.
5. Rebuild from trusted images and a backup taken before the compromise; do not restore an untrusted database over a new host without review.
6. Review what containers were started, what mounts existed and what outbound connections occurred.
7. Involve `reliability-incident-response` for process and `security-auditing` for evidence handling.

A clean reinstall without credential rotation is not recovery.

## Lockout recovery

- **Coolify:** host access can restart the container; if the admin is lost, the documented recovery depends on the release (reset via CLI/environment or database). Read the current documentation rather than editing the database blindly.
- **Dokploy:** the documentation has a reset password and 2FA procedure; the panel port may need to be re-enabled from the host if it was disabled:
  ```sh
  docker service update --publish-add "published=3000,target=3000,mode=host" dokploy
  ```
  Confirm the exact command for the installed release.

## Reporting

Say what was observed and what could not be. Example: "The panel is running and HTTPS works through the proxy, but I could not verify the direct port is closed from outside because this environment has no external vantage point. The backup restored into a scratch container, but I have not tested a full application redeploy."

Never claim a deploy, rollback, restore or port closure was verified without evidence.
