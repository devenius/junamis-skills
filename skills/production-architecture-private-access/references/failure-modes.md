# Failure modes

## Access is broken

| Symptom | Likely cause | Diagnosis | Recovery |
|---|---|---|---|
| Admin URL times out over the overlay | Route not approved/accepted, firewall, expired key | Check client route table, control-plane status, host firewall | Approve route, enable forwarding, reauthenticate the device |
| Works from one device only | ACL, tag, or DNS difference | Compare policy and resolver on both devices | Narrow or fix the grant; do not broaden to `*` |
| Redirect loop after login | Cookie domain or forwarded scheme/host mismatch | Inspect `Set-Cookie`, `Location`, `X-Forwarded-Proto/Host` at origin | Align cookie domain, portal URL and observed scheme |
| Login succeeds, then 401 | Session store unreachable or cookie dropped | Check gateway logs and session backend | Restore Redis/DB, fix cookie flags |
| MFA prompt never appears | Policy rule shadowed or host matched a bypass | Read rules top to bottom | Reorder, remove broad bypass, canary one host |
| Certificate warning | Expired or wrong-name certificate | `openssl s_client -connect host:443 -servername host` | Fix renewal or name; alert independently |
| Gateway returns 500 for all apps | Backend, database or secret failure | Gateway logs, storage health | Fail closed, restore dependency, use break-glass |

## Access is bypassed

| Symptom | Likely cause | Diagnosis | Recovery |
|---|---|---|---|
| App sees an attacker IP | Edge appends to `X-Forwarded-For` | Send forged header from untrusted client; read origin log | Strip and overwrite at edge; trust exact peers |
| Any device user is "admin" | Identity header client-settable | Forge `Remote-User` at the edge | Remove header, rotate secrets, audit access |
| Gateway skippable | App port reachable directly | Connect from overlay address bypassing proxy | Bind to proxy network, firewall, verify |
| Overlay ACL too broad | Any member reaches the admin host | Review policy, attempt from unprivileged device | Narrow to groups/tags/ports, retest deny path |
| Default credentials still active | Vendor default account | Try documented defaults in an isolated copy, scan image | Rotate, disable, add a credential check |
| Old device still trusted | Key not removed after loss | List nodes and keys | Delete node, rotate relevant secrets |

## Lockout and loss

| Event | Impact | Prevention | Recovery |
|---|---|---|---|
| SSO gateway down | All protected admin panels deny | Keep break-glass independent of gateway | Console access, local admin, restore service |
| Overlay control plane down | New logins/nodes fail; existing peers may work | Console path, spare credentials | Restore control plane or use direct management network |
| Expired device key | Operator locked out | Expiry exceptions for admin hosts, calendar | Reauthenticate with an alternate device |
| Lost encryption key | SSO users, MFA and sessions unrecoverable | Back up key separately, access-controlled | No cryptographic recovery; rebuild identity |
| Session store lost | Mass logout | Persistent shared store, backup | Restore store and secret |
| Bad policy pushed | Everyone denied or too much allowed | Canary one host, versioned policy, rollback | Revert policy, restart/reload gateway |
| Proxy misconfig | All admin traffic 502/404 | Config test before reload, staged reload | Keep old config, reload, console fallback |

## Destructive-action failures

- Admin console permits a production write without approval or snapshot. Stop, take a backup, add a read-only default and an approval step.
- A "read-only" database role can still write. Test with an actual write attempt against a disposable copy or a denied statement, not by reading the grant.
- Export leaks production data. Disable exports, purge temporary files, review access logs.
- Audit is missing for an action. Treat the action as unattributable; add logging before allowing more writes.

## Reporting blocked work

State:

- which hop or control could not be inspected;
- what evidence is missing;
- what access, approval or environment would unblock it;
- what residual risk remains until it is verified.

Never mark a control verified because a configuration file contains it. Verification is an observed request, log entry or restore.
