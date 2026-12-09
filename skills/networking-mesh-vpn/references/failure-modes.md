# Failure modes and recovery

## Triage order

Work from the outer layers inward. Changing policy before proving the route wastes time and widens access.

1. Is the node online and authenticated? (`tailscale status`)
2. Is the destination address correct and non-overlapping? (`ip addr`, `ip route`)
3. Is the route advertised, approved, accepted and permitted?
4. Is forwarding enabled and the firewall allowing the forward?
5. Is the return path present (SNAT or a return route)?
6. Is DNS resolving to the overlay address you expect?
7. Is MTU the reason large transfers fail?
8. Is the application itself refusing the connection?

## Symptom table

| Symptom | Likely cause | Check | Fix |
|---|---|---|---|
| Only Tailscale 100.x addresses work | Client has not accepted subnet routes | `ip route` on client | `tailscale set --accept-routes` |
| Route visible in console but not on client | Not approved, or not accepted | Console route settings; client table | Approve; accept |
| Nothing appears in console | Router not advertising or offline | Router `tailscale status` | `tailscale set --advertise-routes=...`; reconnect |
| Ping to router works, host behind it does not | Forwarding disabled or firewall drop | `sysctl net.ipv4.ip_forward`; forward chain counters | Enable forwarding; allow the flow |
| One-way connection or stalled data | Asymmetric route or SNAT mismatch | `ip route get` both ways; conntrack | Align routes; re-enable SNAT or add return route |
| Works from office, not from home | CIDR overlap or different exit node | Compare address plans | Renumber; most-specific route |
| Route dies when one router dies | Static longest-prefix without fallback | Advertised prefixes per router | HA; advertise specific prefix everywhere |
| Exit node selected but internet fails | No grant to public addresses; DNS broken | Policy; `tailscale netcheck`; DNS settings | Grant `autogroup:internet` or target CIDRs; fix DNS |
| LAN unreachable while on exit node | LAN access not allowed | Client exit-node options | Enable LAN access deliberately |
| Large downloads hang, small requests work | MTU/PMTUD black hole | Ping with increasing size; `tracepath` | Lower tunnel MTU or fix PMTUD |
| Expired key, sudden outage | Key expiry on connector | Console machine list | Reauthenticate; disable expiry for servers |
| Works today, breaks after policy edit | Over-broad rule removed, or shadowing | Diff policy | Add the narrow rule; test both directions |
| New device cannot join | Control plane unreachable or auth key invalid | Client logs; Headscale logs | Restore control-plane access; mint a fresh key |

## Recovery playbook

**Lost remote access after a change.** Use an alternate path: console, another admin account, a second network interface, or physical/hypervisor console. Tailscale key reauthentication can drop the very connection you are using; do it from local access.

**Lost control plane.** Hosted: recover the Tailscale account through the IdP and a second owner. Self-hosted: restore the Headscale database, configuration and private keys to a compatible version, then verify registration before revoking anything.

**Suspected key or device compromise.** Remove the node from the tailnet, revoke its keys, review policy changes and audit logs, rotate auth/API keys, and check the applications the node could reach. Removing the node does not revoke application credentials it may have used.

**Runaway ban or policy lockout.** Keep a second admin identity and an out-of-band path. Document the exact unban or policy rollback command before an incident.

## Reporting blocked work

State what could not be inspected, why, what remains unknown, and what access or decision would unblock it. Example: "I could not verify the client route table on the production database host because I have no shell there; the positive test came only from the staging host. The policy grant is confirmed from the admin console, but end-to-end reachability is unverified."

Never present an untested path as working. A clean policy diff is not a reachability test.
