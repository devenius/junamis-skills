# DNS failure classes

## When to load this reference

Load this when a name fails to resolve, resolves inconsistently, or resolves but the client cannot use the answer.

## 1. Classify the rcode and flags

| Observation | Class | Meaning | Next check |
|---|---|---|---|
| `NXDOMAIN` | Name does not exist | Authoritative says the name is absent (or a broken delegation) | Query the authoritative NS; check the zone |
| `NOERROR`, empty answer | NODATA | Name exists, no record of that type | Query the right type; check the zone |
| `SERVFAIL` | Server failure | DNSSEC bogus, broken delegation, unreachable authority | `delv`, check DNSSEC, try another resolver |
| `REFUSED` | Policy | Resolver will not answer this client/zone | Check ACLs, resolver config |
| Timeout / no response | Unreachable | UDP/TCP 53 blocked, resolver down, EDNS black hole | Query another resolver, try `+tcp`, `+norecurse` |
| `NOERROR` with `TC` flag | Truncated | Large answer over UDP | Retry over TCP (`+tcp`) |
| Wrong answer | Content | Stale cache, split horizon, wrong zone | Compare TTL and authoritative answer |

```bash
dig name                     # rcode, flags, answer
dig +tcp name
dig @1.1.1.1 name
dig @<authoritative-ns> name
dig +norecurse @<authoritative-ns> name
dig name ANY                 # may be refused; not a reliable diagnostic
delv name                    # DNSSEC validation
```

Read the `status:` line, the flags (`ad` means validated by the resolver), and the answer count.

## 2. Stub versus recursive versus authoritative

- **Stub** (the OS/library) may add search domains, reorder sources via `nsswitch.conf`, or forward to a local resolver.
- **Recursive** resolver caches, follows delegations, applies DNSSEC policy, and may enforce filtering or split horizon.
- **Authoritative** server knows the zone content; query it directly with `@ns`.

Run the same query at all three levels. The level at which the answer changes is the finding.

## 3. Common classes in detail

### NXDOMAIN
The name truly does not exist, or the delegation is broken so the parent says it does not exist. Check the parent's NS records and the child's SOA. A typo or a missing search suffix is common.

### NODATA
The name exists (SOA returned in authority, NOERROR) but has no A/AAAA. Common with mail-only names, or when a CNAME target has no address. Check `dig name A` and `dig name CNAME`.

### SERVFAIL
Often DNSSEC validation failure (bogus signature, expired RRSIG, missing DS/DNSKEY) or an unreachable authoritative server. `delv` gives a reason. Also seen with EDNS issues.

### Timeout
UDP 53 blocked, or the response exceeds the path MTU and is dropped, or the resolver is unreachable. Test `+tcp`, test another resolver, test with `+ignore` (ignore truncation) carefully.

### Truncation
TC flag set: a large answer (DNSSEC, many records) exceeded the UDP size. Clients should retry over TCP; some broken ones do not.

### Caching
TTL-based. Lowering a TTL does not purge existing caches. Negative caching uses the SOA minimum. Check the TTL in the answer you actually received.

### Split horizon
The same name maps differently depending on the resolver (internal vs public). Always state which resolver produced an answer.

## 4. Name-to-connection mismatches

Resolution can succeed and still be unusable:

- Answer is a private or overlay address and the client is not on that network.
- Answer is IPv6 but the client has no working IPv6 path.
- HTTPS/SVCB hints change the port or protocol the client uses.
- CNAME chain ends in a name the resolver cannot resolve.

Test the connection, not only the lookup.

## 5. Evidence to record

```text
Name:
Resolver(s):
Command and output per level (stub / recursive / authoritative):
rcode and flags:
Answer and TTL:
Class:
Second observation (other resolver, +tcp, delv):
Not tested:
```

## 6. Version notes

`dig` is from BIND 9.20.x in the observed distributions (9.20.31 Arch, 9.20.30 Debian testing). Options are largely stable, but check `dig -v` and the installed man page. Resolver behaviour (systemd-resolved caching, `ndots`, DNSSEC policy) differs by distribution version; inspect the actual resolver with `resolvectl status`.
