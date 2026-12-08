# DNS: records, resolution and caching

## When to load this reference

Load this when a name resolves wrongly, slowly or not at all, or when you need to choose the right record type. The resolution path itself is stable; resolver features and record support vary by version.

## 1. Record types

| Type | Meaning | Notes |
|---|---|---|
| `A` | IPv4 address | Multiple records mean multiple addresses; clients choose order. |
| `AAAA` | IPv6 address | Absence is not an error; clients fall back to `A`. |
| `CNAME` | Alias to another name | Must be the only record at that name; not allowed at a zone apex with other records. |
| `NS` | Authoritative name servers for a zone | Delegation points. |
| `SOA` | Zone authority, serial, refresh/retry/expire, negative TTL | The negative TTL controls how long NXDOMAIN is cached. |
| `MX` | Mail exchange with preference | Resolved to A/AAAA separately. |
| `TXT` | Arbitrary text | Used for SPF, DKIM, verification, policy. Not structured by DNS itself. |
| `SRV` | Service location: priority, weight, port, target | Used by many non-web protocols. |
| `PTR` | Reverse mapping address to name | Lives under `in-addr.arpa` / `ip6.arpa`. |
| `CAA` | Which CAs may issue for the name | Certificate-authority authorization. |
| `SVCB` / `HTTPS` | Service binding: priority, target, params | Can advertise ALPN, port, IP hints; HTTPS is the HTTP-specific form (RFC 9460). |
| `DS`, `DNSKEY`, `RRSIG`, `NSEC`/`NSEC3` | DNSSEC chain and proofs | Validation must be enabled at the resolver to matter. |

## 2. Resolution path

1. The application calls the stub resolver. On glibc this reads `/etc/resolv.conf` (or is redirected to systemd-resolved at `127.0.0.53`); `nsswitch.conf` decides the order of files, DNS and other sources.
2. Search domains and `ndots` decide whether the name is tried as-is or with suffixes appended. This is a common cause of "it resolves on my machine but not the server".
3. The recursive resolver checks its cache, then walks root → TLD → authoritative, following NS delegations and CNAME chains.
4. The answer (or NXDOMAIN/NODATA) is cached for the TTL, bounded by the negative TTL for negative answers.
5. DNSSEC, if configured, validates the chain from the root trust anchor; a bogus answer becomes SERVFAIL rather than a wrong answer.

## 3. Reading a `dig` response

```text
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 12345
;; flags: qr rd ra; QUERY: 1, ANSWER: 1, AUTHORITY: 0, ADDITIONAL: 0
;; OPT PSEUDOSECTION:
; EDNS: version: 0, flags: do; udp: 1232
;; QUESTION SECTION: ;example.com. IN A
;; ANSWER SECTION: example.com. 300 IN A 192.0.2.10
```

- `status:` is the rcode: `NOERROR` (which may still be NODATA), `NXDOMAIN`, `SERVFAIL`, `REFUSED`, `TIMEOUT`.
- `flags:` `rd` is recursion desired, `ra` recursion available, `ad` authenticated data (DNSSEC validated), `do` DNSSEC OK.
- `ANSWER: 0` with `NOERROR` is NODATA: the name exists but has no record of that type.
- Compare `dig name` with `dig @<authoritative-ns> name` to separate resolver/cache from zone content.

## 4. Failure classes

| Class | Signature | Check |
|---|---|---|
| Stub/resolver misconfiguration | Works with `@8.8.8.8`, fails without | `resolvectl status`, `resolv.conf`, search domains |
| Authoritative NXDOMAIN | NXDOMAIN from the authoritative server | Zone content or delegation |
| NODATA | NOERROR, empty answer | Wrong record type or missing record |
| SERVFAIL | Validation or upstream failure | DNSSEC bogus, broken delegation, unreachable resolver |
| Timeout | No response | Resolver unreachable, UDP/TCP 53 blocked, EDNS black hole |
| Caching | Old answer persists | TTL, negative cache, stub cache |
| Split horizon | Different answers by network | Compare each resolver explicitly |
| Truncation | TC flag set, TCP retry | Large responses, EDNS buffer size |

## 5. Transport variants

- Classic DNS uses UDP 53 with TCP fallback for truncation, or TCP 53 directly (RFC 7766).
- DNS over TLS uses TCP 853 (RFC 7858); DNS over QUIC uses UDP 853 (RFC 9250).
- DNS over HTTPS uses an HTTPS endpoint, commonly port 443 (RFC 8484).
- These encrypt queries. A packet capture that shows no plaintext DNS does not mean DNS is not in use.

## 6. Version-dependent notes

- Resolver behaviour (systemd-resolved caching, `ndots`, DNSSEC policy) differs by distribution and version; inspect the actual resolver.
- `dig` output and options differ slightly between BIND releases; `dig -v` reports the installed version. BIND 9.20.x is current in the observed distributions (9.20.31 on Arch, 9.20.30 in Debian testing).
- HTTPS/SVCB record support varies by resolver and client; do not assume a client uses the hint.

## 7. Commands

```bash
dig +short example.com
dig example.com AAAA
dig example.com MX
dig -x 192.0.2.10
dig @1.1.1.1 example.com
dig +norecurse @a.iana-servers.net example.com
dig +trace example.com
delv example.com            # DNSSEC validation using local trust anchor
```
