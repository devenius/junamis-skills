# Portainer failure modes

Load when the UI is unreachable or looping, an environment is offline, the disk is full or an upgrade failed.

## Login and proxy

| Symptom | Likely cause | Fix |
|---|---|---|
| Redirect loop, never logged in | Browser HTTP, Portainer thinks HTTPS (or the reverse) | Make `X-Forwarded-Proto` match the browser-facing scheme; upgrade the browser side to HTTPS if Portainer is HTTPS. |
| `401` after login | `Secure` cookie dropped over HTTP | Same scheme alignment; check cookie in the browser. |
| `403 Origin invalid` | `Origin` and `Host` disagree | Forward `$http_host`; add `--trusted-origins` with the full URL and port. |
| Auth log shows proxy IP | `X-Forwarded-For` not trusted | Set `--trusted-proxies` to the proxy CIDRs. |
| UI broken through proxy | CSP or content rewriting | Do not inject scripts; keep CSP; avoid iframe embedding or accept `--no-csp` with a documented risk. |

## Environment and agents

| Symptom | Likely cause | Fix |
|---|---|---|
| Environment offline | Firewall, wrong address, agent down | Check agent logs, `9001` reachability, network overlap, token. |
| Edge agent cannot connect | `8000` blocked, DNS, self-signed cert | Open the tunnel port, verify FQDN, set `EDGE_INSECURE_POLL` only where justified, prefer mTLS. |
| Agent sees wrong host | Multiple Docker networks | Use the proxy's static IP on the shared network. |
| Actions succeed but nothing changes | Wrong environment selected | Confirm endpoint and context. |

## Data and disk

| Symptom | Likely cause | Fix |
|---|---|---|
| UI errors, slow, failed deploys | `/data` full | Inspect Git clones, image metadata, logs; prune deliberately; expand with a plan. |
| Portainer will not start after upgrade | Database corruption or unsupported jump | Stop; restore the pre-upgrade backup with the matching image; follow the documented path. |
| Lost admin access | Forgotten password, bad proxy | Use the documented reset/recovery path; do not delete `/data` first. |

## Exposure incident

If the UI was reachable publicly:

1. Remove exposure at the firewall.
2. Preserve logs and the auth log.
3. Rotate the admin password and any stored registry or agent credentials.
4. Review whether any container was created or changed.
5. Check the host for new images, volumes, mounts or privileged containers.
6. Rebuild from a known-good backup if host compromise is suspected; a password change is not enough after root.

## Reporting

State the edition, version, deployment and what was actually tested. "The proxy is configured" is not evidence that login works. Record an unrun restore or an unverified agent path as unverified.
