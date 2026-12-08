# Firewalls, NAT and connection tracking

## When to load this reference

Load when you must read, review or propose a host firewall rule, NAT or port-forward, or when a reload risks dropping established sessions. It covers nftables, firewalld, ufw, the iptables-nft compatibility layer and conntrack. It does not cover cloud security groups or cross-host segmentation.

## Read before you write

```bash
nft list ruleset                 # full effective nftables ruleset
nft -a list ruleset              # with handles, for targeted edits
firewall-cmd --state             # firewalld active?
firewall-cmd --get-active-zones
firewall-cmd --list-all-zones
ufw status verbose             # ufw front-end state and default policy
ufw show raw                   # underlying rules as ufw sees them
iptables-save; ip6tables-save    # when an iptables-compatible path exists
ss -lntup                        # what is actually listening
```

Determine the effective backend before editing:

| Symptom | Likely backend | Check |
|---|---|---|
| `nft list ruleset` shows tables and chains | nftables native | Rule syntax and counters |
| `firewall-cmd --state` is `running` | firewalld owns nftables | Zones, services, rich rules |
| `ufw status` is `active` | ufw front-end | `ufw status verbose`, `ufw show raw`; the raw nft/iptables rules may be partly obscured |
| `iptables-save` lists rules but nft has none | legacy iptables or nft compatibility | `iptables --version` reports `nf_tables` or `legacy` |
| Both firewalld and manual nft rules exist | Mixed ownership | Firewalld may reload and replace manual rules |

ufw is a front-end that translates its own policy into nftables or iptables rules. It can coexist with, and obscure, rules added directly with `nft` or `iptables`; inspect both the ufw view and the raw ruleset before concluding which rule is effective. Do not edit ufw and raw nftables rules as if they were independent layers without determining ownership.

Editing the wrong backend produces a rule that looks correct and has no effect.

## nftables model

| Concept | Meaning |
|---|---|
| Table | Namespace for chains; `inet` covers IPv4 and IPv6 together |
| Chain | Ordered rule list; hook and priority decide when it runs |
| Rule | Match expression plus verdict (`accept`, `drop`, `reject`, `jump`, `return`) |
| Set / map | Named lookup collections for addresses, ports, interfaces |
| Handle | Stable identifier for a rule, shown with `nft -a` |

A minimal reviewable shape:

```nft
table inet filter {
  chain input {
    type filter hook input priority filter; policy drop;
    ct state established,related accept
    iif "lo" accept
    ip protocol icmp accept
    ip6 nexthdr ipv6-icmp accept
    tcp dport 22 ip saddr 192.0.2.0/24 accept
    tcp dport 443 accept
  }
}
```

This is illustrative structure, not a drop-in ruleset. Confirm syntax, priority names and stateful keywords against the installed nftables version. A `policy drop` chain without an explicit management allowance will lock out a remote host.

### Rule ordering rules

1. The first matching verdict wins; `accept` does not override a later `drop`.
2. Established/related acceptance must precede new-connection rules if you rely on stateful filtering.
3. Interface and source restrictions belong on the same rule as the port, not in a separate broad rule.
4. A broad accept above a specific drop makes the drop unreachable.
5. Counters prove whether a rule matched; a zero counter on the expected accept rule points elsewhere.

### Validation

```bash
nft -c -f proposed.nft          # parse and check without applying
nft -c -o -f proposed.nft       # inspect proposed optimisations
nft list ruleset > before.nft   # save current state for rollback
```

`nft -c` checks syntax and some semantic validity. It does not prove reachability, ordering against existing tables, or that the management path survives. Test in a disposable namespace or VM when the change is structural.

## firewalld model

| Concept | Meaning |
|---|---|
| Zone | Trust level attached to interfaces and sources |
| Service | Named ports/protocols, optionally with helper modules |
| Rich rule | Rule with source, destination, log, limit or audit |
| Runtime | Active configuration, lost on reload unless saved |
| Permanent | On-disk configuration, applied on reload or restart |

```bash
firewall-cmd --get-default-zone
firewall-cmd --get-active-zones
firewall-cmd --zone=<zone> --list-all
firewall-cmd --zone=<zone> --list-rich-rules
```

Decision rules:

- A runtime-only change is not persistent; a permanent-only change is not active. Know which one you made.
- Moving an interface between zones can silently change its policy.
- Rich rules are evaluated within the zone; a service allow and a rich drop can conflict, so read both.
- Firewalld may own the nftables ruleset; manual nft edits can be replaced on reload.
- The user runs `--reload`, `--complete-reload` or `--runtime-to-permanent`; you prepare the commands.

## NAT and conntrack

| Type | Where | Purpose |
|---|---|---|
| Source NAT / masquerade | `postrouting` | Outbound traffic uses the host address |
| Destination NAT / redirect | `prerouting` | Inbound port forward or transparent redirect |
| Hairpin NAT | `postrouting` + `prerouting` | Internal clients reach an internal service by its public address |

```bash
conntrack -L
conntrack -S
cat /proc/sys/net/netfilter/nf_conntrack_count
cat /proc/sys/net/netfilter/nf_conntrack_max
sysctl net.netfilter.nf_conntrack_tcp_timeout_established
```

Rules:

- NAT applies to the first packet of a flow; the binding is stored in conntrack. Later packets are translated by the stored state, not re-evaluated against the rule.
- Reloading or flushing a stateful ruleset can drop established flows. If sessions must survive, preserve the conntrack table and use a reload path that does not flush it.
- The conntrack table can fill under scan, churn or many short-lived connections. Near-maximum usage produces intermittent drops that look random.
- Timeouts that are too short break idle long-lived sessions; too long holds entries and delays reuse.
- Do not raise `nf_conntrack_max` without checking memory and the actual flow count.

## Safe change procedure

1. **Save** the current ruleset to a file with a timestamp and keep it outside the directory the new load replaces.
2. **Draft** the change in a version-controlled file; include both IPv4 and IPv6 coverage in an `inet` table, or state the gap.
3. **Check** with `nft -c -f` or the firewalld equivalent and review the rendered output.
4. **Preserve access**: open a second session, confirm console or serial access, and identify the exact rule permitting the current session.
5. **Arm a rollback**: a timed job that restores the saved ruleset, or an operator ready to run it, with a stated window.
6. **Apply** — the user runs the load/reload in the agreed window.
7. **Verify** from the original source: allowed probe, denied probe, established session still alive, DNS and unrelated services still working.
8. **Record** the diff, the check output, counter deltas and the rollback command.

A syntax check is not a reachability test. A reachability test from the wrong source is not proof.

## Exposure review

| Rule | Risk | Prefer |
|---|---|---|
| `tcp dport 22 accept` with no source | SSH exposed to all | Restrict to management networks or a bastion |
| `policy accept` with specific drops | Everything not listed is allowed | `policy drop` with explicit allows |
| `ip saddr 0.0.0.0/0 tcp dport 5432 accept` | Database public | Bind to private address and restrict source |
| Temporary debug allow | Forgotten open port | Time-box, log, and remove; record the owner |
| Any/any after troubleshooting | Permanent wide exposure | Restore the reviewed ruleset, then add the narrow rule |

When a change widens reachability, name the new population that can reach the service and get the owner's acceptance. Do not describe a wider rule as "just for testing" without an expiry.

## Common mistakes

- Adding a rule to the wrong table or family so IPv6 or forwarded traffic is unaffected.
- Testing with `ping` after allowing only TCP.
- Forgetting loopback, which breaks local health checks and inter-process calls.
- Relying on a default zone whose interface mapping changed.
- Using `--reload` when the requirement was to preserve established flows.
- Flushing conntrack "to make it work" and dropping every active session.
- Leaving a `reject` where `drop` was intended, or vice versa: reject reveals the host, drop looks like a timeout.

## Checklist

- [ ] Effective backend identified and recorded.
- [ ] Full ruleset and default policy read, not just one rule.
- [ ] Management-session rule identified before editing.
- [ ] IPv4 and IPv6 coverage decided.
- [ ] Proposed ruleset checked with the backend's check mode.
- [ ] Current ruleset saved for rollback.
- [ ] Second session or console confirmed.
- [ ] Allowed and denied probes run from the named source after apply.
- [ ] Conntrack impact considered for stateful reloads.
- [ ] Exposure change named and accepted by the owner.

## Sources

Opened 2026-12-08.

- `nft(8)`, nftables man page updated 2026-07-02: tables, chains, rule syntax, `-c/--check`, `-a` handles, `list ruleset`. https://netfilter.org/projects/nftables/manpage.html
- nftables wiki, "Quick reference" and "Performing Network Address Translation (NAT)": chain types, NAT first-packet semantics, sets and maps. https://wiki.nftables.org/
- firewalld manual pages: zones, services, rich rules, runtime versus permanent, `firewall-cmd`. https://firewalld.org/documentation/man-pages/
- Netfilter conntrack sysctl, Linux kernel documentation (tree reported 7.4.0-rc6): count, max and timeout variables. https://docs.kernel.org/networking/nf_conntrack-sysctl.html
