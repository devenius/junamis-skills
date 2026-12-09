# Forwarded headers and trusted proxies

Load this when the application's view of the client might be forged, or when you are configuring a CDN, load balancer or mesh in front of the proxy.

## Threat

Headers such as `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Real-IP` and `Forwarded` are ordinary request headers. Unless the first trusted hop overwrites them, a client can set them to anything.

Consequences:

- IP allowlists and rate limits keyed on a spoofed address are bypassed or weaponized.
- Password-reset links and absolute URLs generated from a spoofed host point at an attacker.
- Logs and audit trails attribute actions to the wrong source.
- An identity header such as `X-Auth-User` becomes an authentication bypass.
- Cache poisoning when the host or a forwarded header is part of the key.

## The sanitize-then-set pattern

At the edge, for every forwarding header:

1. Remove any value supplied by the client.
2. Set the value from the connection the proxy actually accepted.
3. Append only at later trusted hops, never at the edge.

Then configure consumers to trust the header only from the proxy's address.

## Product behavior (verify in the installed version)

### nginx

`ngx_http_realip_module` changes the client address used by nginx:

```
set_real_ip_from 10.0.0.0/8;
real_ip_header X-Forwarded-For;
real_ip_recursive on;
```

- `set_real_ip_from` lists peers whose header assertions are trusted. Keep it narrow.
- `real_ip_header` default is `X-Real-IP`; `X-Forwarded-For`, `Forwarded`, or `proxy_protocol` may be selected depending on version.
- `real_ip_recursive on` walks the header from the right and stops at the first untrusted address; `off` takes the last address in the header.
- The module is not built by default; it requires `--with-http_realip_module`.
- `$remote_addr` becomes the replacement address; `$realip_remote_addr` keeps the original peer.

When proxying, set the headers explicitly:

```
proxy_set_header Host              $host;
proxy_set_header X-Real-IP         $remote_addr;
proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
```

`$proxy_add_x_forwarded_for` appends `$remote_addr` to the incoming header. That is only safe if the incoming header was already sanitized. At the public edge, prefer overwriting with `$remote_addr` rather than appending.

### Caddy

Caddy passes incoming headers to the backend but, by default, ignores incoming `X-Forwarded-*` values and sets its own `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host`, which prevents spoofing. When Caddy is behind a CDN or LB, configure `trusted_proxies` with that peer's CIDRs; the global `servers > trusted_proxies` option is recommended so client-IP parsing applies everywhere. Do not list broad ranges that include clients.

### Traefik

Entry points have `forwardedHeaders.trustedIPs` for peers whose `X-Forwarded-*` values are accepted. `forwardedHeaders.insecure` trusts them from anyone and the documentation recommends it only for tests, never production. Traefik does not process the RFC 7239 `Forwarded` header: it passes it through unchanged, so remove it from untrusted requests with a Headers middleware if the backend reads it.

### Generic

If the product has no trust list, put the proxy behind a network you control, or overwrite the headers unconditionally and never rely on client values.

## Chain walking

With several proxies, the header is a list. Two safe algorithms:

- **Recursive from the right:** discard the rightmost addresses that are trusted peers, then take the first untrusted address as the client.
- **Overwrite at the edge:** the edge writes exactly one value; every later hop appends. The app reads the value the edge wrote, not the leftmost.

Document which algorithm each component uses. Mixed semantics (edge appends, app reads leftmost) is the classic bypass.

## Access logs and ban engines

CrowdSec, Fail2ban and similar engines are another consumer of the client address, and they usually read the proxy's access log rather than the request itself. The log must record the same address the trust policy resolved.

- If nginx logs `$remote_addr` while `realip` is not configured, or trusts a range that includes clients, the engine bans the CDN or the proxy. That either blocks many innocent users or blocks nothing.
- Log the resolved client and, separately, the direct peer (`$realip_remote_addr`) so a bad trust configuration is visible. Do not log an unbounded client-supplied `X-Forwarded-For`.
- CrowdSec (1.8.3, 2026-12-07) parses logs through a collection that must match the log format. A custom `log_format` without a matching parser shows up as unparsed lines in `cscli metrics`; test a line with `cscli explain`.
- Fail2ban (1.1.1, 2026-08-15) filters are regexes over the log line. Test the filter against a real sample with `fail2ban-regex <logfile> <filter>` and confirm it captures the client address, not the proxy.
- Allowlist management and monitoring ranges in the engine before enabling bans, and keep the proxy/CDN ranges out of bans unless that outage is intended.

Verification: from an untrusted address send a forged header, then confirm the log shows the real peer and that a resulting decision names the attacker address, not the proxy. See `security-intrusion-prevention` for ban policy and `linux-security` for chain placement.

## Host header

- Define the allowed hostnames at the edge and reject everything else with a default server block.
- Do not use the request `Host` to build password-reset or payment URLs; use a configured canonical origin.
- If the host is part of a cache key, make that explicit.

## Identity headers from an auth layer

If an auth proxy sets `X-Auth-User`, `X-Auth-Email` or a JWT header:

- The origin must be unreachable except through that proxy.
- The proxy must strip the header from incoming client requests.
- Prefer a signed token the origin verifies over a bare header.
- Rotate any shared secret used to sign it.

## Verification

From an untrusted address, send a request with a forged header and observe the origin:

```bash
curl -sS https://example.com/ -H 'X-Forwarded-For: 203.0.113.9' -H 'X-Forwarded-Proto: https'
```

The origin should log the real peer (or the trusted chain), not `203.0.113.9`. Repeat for `Forwarded`, `X-Real-IP`, `X-Forwarded-Host` and any identity header.

## Checklist

- Trusted peer list is narrow, written down and reviewed on topology change.
- Edge overwrites rather than appends unsanitized values.
- App parsing matches proxy semantics.
- Allowed hosts are explicit; unknown hosts rejected.
- Identity headers cannot be client-supplied.
- A forged-header test was run and recorded.
