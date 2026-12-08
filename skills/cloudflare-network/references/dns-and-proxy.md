# DNS and proxy

## When to load this reference

Load when changing DNS records, deciding proxy status, reviewing TLS mode, or confirming whether an origin is reachable around Cloudflare.

## Record inventory

For each hostname in scope record:

| Field | Why it matters |
|---|---|
| Type | Only A, AAAA and CNAME can be proxied |
| Name | Wildcards can shadow more specific expectations |
| Content | The origin address; a stale value sends traffic to the wrong place |
| Proxy status | Orange cloud (proxied) versus grey cloud (DNS-only) |
| TTL | Proxied records use an automatic TTL; DNS-only records honor the configured value |

Export the full record set, not only the record you intend to change. Leftovers from onboarding, old providers and verification are common.

## Proxy behavior

- Proxied records answer with Cloudflare anycast addresses; DNS-only records answer with the origin address.
- Proxying is on by default when a domain is onboarded through the dashboard.
- If any A/AAAA record on a name is proxied, all records on that name are treated as proxied.
- A CNAME chain can inherit proxying from another zone in the same account. Cross-account CNAMEs are prohibited.
- Proxied requests are subject to Cloudflare's request-size, connection and proxy-read-timeout limits, which vary by plan.

## When DNS-only is correct

- Mail (MX and related), domain verification, non-HTTP protocols.
- Third-party SaaS that terminates its own TLS and cannot tolerate the proxy.
- Temporary debugging, with an explicit plan to restore proxying.

DNS-only for ordinary web traffic exposes the origin IP and removes WAF, cache and HTTP analytics. Treat it as a finding unless there is a stated reason.

## TLS modes

Verify the current mode rather than recalling it. The important property is the edge-to-origin leg:

- A mode that leaves the origin leg unencrypted is a security finding for any non-trivial site.
- Full (strict) requires a valid origin certificate; if the origin uses a self-signed certificate, fix the certificate rather than downgrading the mode.
- Redirect loops often come from an origin that also redirects to HTTPS while the edge speaks HTTP to it.

## Origin exposure checks

1. Resolve every hostname and note which return Cloudflare addresses.
2. Attempt a direct connection to known origin addresses on 80/443 and record the result.
3. Search certificate transparency and historical DNS only as leads, not as proof.
4. Restrict the origin firewall to Cloudflare ranges or use Tunnel.
5. Re-test after the change and record the evidence.

## Change discipline

- Save the current record set before editing.
- Change one record at a time and re-resolve.
- Expect resolver caches to outlive the TTL; "it did not change" within minutes may be cache.
- Never point production traffic at an unverified origin to "see what happens".
