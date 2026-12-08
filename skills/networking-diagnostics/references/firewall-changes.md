# Safe firewall changes

## When to load this reference

Load this when a firewall rule, default policy, security group or ACL must change. This procedure applies to host firewalls (nftables, iptables, firewalld), cloud security groups and network ACLs. A wrong change can remove your only access.

## 1. Rules

- Never flush rules or set a default-deny as a diagnostic.
- Understand what currently allows your own access before changing anything.
- Make the smallest scoped change: one source, one port, one direction.
- Have a rollback and a second access path before applying.
- Get explicit confirmation naming the target, port, source and rollback.
- Change one thing at a time and verify from the same vantage point.

## 2. Procedure

### Step 1: Read the current state

```bash
# nftables
sudo nft list ruleset
# iptables
sudo iptables -S; sudo iptables -t nat -S
# firewalld
sudo firewall-cmd --list-all
sudo firewall-cmd --zone=<zone> --list-all
# cloud: use the provider's read-only describe command for the security group / NACL
```

Identify:

- Default policies (INPUT/FORWARD/OUTPUT, and the base chain policy).
- The rule(s) that permit your management access (SSH, VPN, console).
- Where the target traffic enters (interface, zone, chain).
- Whether there is a stateful connection-tracking rule.
- The device and zone that actually enforce the policy. It may not be the host.

### Step 2: Save the baseline

```bash
sudo nft list ruleset > /tmp/opencode/nft-baseline-$(date -u +%Y%m%dT%H%M%SZ).rules
sudo iptables-save > /tmp/opencode/iptables-baseline-$(date -u +%Y%m%dT%H%M%SZ).rules
sudo firewall-cmd --runtime-to-permanent   # only if you intend to persist current state
```

Store it where it survives the change (not only in memory).

### Step 3: Write the smallest change

Prefer adding a specific allow over changing a default policy. State the rule in words:

```text
Allow TCP 443 from 203.0.113.0/24 to the app host in zone "internal".
```

### Step 4: Write the exact rollback

```bash
sudo nft -f /tmp/opencode/nft-baseline-<timestamp>.rules
sudo iptables-restore < /tmp/opencode/iptables-baseline-<timestamp>.rules
```

For a cloud security group, the rollback is the exact revoke of the rule you added, or restoration of the previous group definition.

### Step 5: Keep a second access path

Console, serial, provider console, second VPN path, or a scheduled job that restores the baseline after N minutes:

```bash
# example: schedule a restore; cancel it after verification
echo "nft -f /tmp/opencode/nft-baseline-<timestamp>.rules" | sudo at now + 10 minutes
sudo atq
```

Do not rely on the same session you are about to cut off.

### Step 6: Confirm

Get an explicit "yes" from the owner for the specific change and rollback. Record who approved and when.

### Step 7: Apply and verify

Apply one change, then from the same vantage point run the same test as before, plus a check that unrelated access still works:

```bash
curl -v telnet://host:443
ssh -o ConnectTimeout=5 user@host true
```

### Step 8: Clean up

Remove temporary rules, cancel the timed restore after success, save the final state if persistence is intended, and record the result.

## 3. Rollback decision tree

| Situation | Action |
|---|---|
| Change applied, target works, everything else works | Cancel timed restore; persist if intended; record. |
| Target works, something else broke | Roll back now; re-scope. |
| Target still fails | Roll back unless the change is provably unrelated; re-diagnose. |
| Locked out | Use second path or wait for timed restore; restore baseline; then re-approach. |

## 4. Common mistakes

- Changing the cloud security group but testing through the host firewall (or the reverse).
- Forgetting IPv6 rules.
- Removing an implicit `established,related` accept.
- Assuming a rule order that does not apply (nftables is declarative; iptables is first-match).
- Using `-A` (append) when a drop rule earlier means the allow never matches.
- Persisting a temporary rule to permanent config.
- Leaving a broad `0.0.0.0/0` rule after testing.

## 5. Report template

```text
Enforcing device / zone:
Change (verbatim rule):
Reason:
Baseline saved at:
Rollback command:
Second access path:
Owner who approved:
Applied at (UTC):
Verification (same vantage point):
Unrelated access checked:
Final state:
Unverified / remaining risk:
```
