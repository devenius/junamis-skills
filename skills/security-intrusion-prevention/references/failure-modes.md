# Failure modes and recovery

## Emergency: you are locked out

1. Use the out-of-band console, a second admin account or a second network path.
2. Identify what banned you:
   ```sh
   fail2ban-client banned
   fail2ban-client status <JAIL>
   cscli decisions list
   ```
3. Unban:
   ```sh
   fail2ban-client unban <IP>
   fail2ban-client set <JAIL> unbanip <IP>
   ```
   For CrowdSec, delete the decision with the appropriate `cscli decisions` command for the installed version (`cscli decisions --help`).
4. Confirm access before touching configuration again.
5. Only then fix the underlying cause and document it.

Do not restart services blindly while locked out; a restart can reload the same jail and re-ban you.

## Symptom table

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Admin SSH blocked after enabling jail | Self-ban, missing allowlist | `fail2ban-client status <JAIL>`, `ignoreip` | Unban via console; add admin range with IPv6 |
| Jail enabled, nothing banned | Log not read, bad regex, wrong backend | `status <JAIL>` "Failed" count; log file permissions | Fix logpath/filter; test with a real line |
| Everything is banned | Regex matches success or all lines | Matched lines in `fail2ban.log` | Disable jail; fix filter; unban all |
| Bans IP `127.0.0.1` or proxy IP | Wrong client address in log | Proxy log vs app log | Fix trusted proxy/header handling |
| Container still brute-forced | Rule in `INPUT` while Docker uses NAT | `iptables -L DOCKER-USER -v -n` counters | Move rule to `DOCKER-USER` or proxy |
| Bouncer shows decisions but blocks nothing | Bouncer dead, wrong chain, wrong namespace | `cscli bouncers list`; bouncer logs | Restart/fix bouncer; verify a real block |
| No decisions at all | Parser mismatch, scenario not installed, no log | `cscli alerts list`; metrics | Install collection; fix acquisition |
| Logs stop being read after rotation | Tailed old inode | Engine logs; file mtime | Use rotation-aware backend; reload |
| Detections with wrong time | Clock skew or read-time timestamps | `timedatectl`; event timestamps | Fix NTP; use log timestamps |
| Allowlisted IP banned | Allowlist in wrong jail, wrong family, cached decision | `ignoreip`; allowlist inspect | Add to the right list; unban; retest |
| Attack from allowlisted range ignored | Over-broad allowlist | Allowlist contents | Narrow it; remove the entry |
| Disk fills | Decision/history database growth | `df`, database size | Configure retention/purge |
| Two tools fight | One bans, the other unbans | Decision history | One owner per decision type |

## Degraded but running

- **Bouncer down:** detection continues but enforcement stops. Treat it as a security outage and alert on it.
- **Engine down:** no detection. The firewall rules already installed may persist; confirm what remains and whether bans expire.
- **Firewall backend mismatch:** rules appear in one table and traffic traverses another. Verify with counters and a real connection.
- **Log pipeline broken:** the IPS is blind. Check the timestamp of the last parsed event, not just the service status.

## Changes that need approval

Enabling enforcement on a remote host, changing firewall chains, adding broad allowlists, extending ban times, and enabling blocklist sharing are all changes with lockout, privacy or availability impact. Propose them with rollback and get explicit approval.

## Reporting

State what was observed, what could not be inspected, and what would unblock it. Example: "The jail is active and has banned two IPs, but I cannot confirm the `DOCKER-USER` rule is hit because I lack host access; the container port may still be reachable. The unban command is documented and tested on a staging host."

Never present a monitor-only result as enforced protection.
