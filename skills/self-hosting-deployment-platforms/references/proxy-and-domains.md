# Proxy and domains

## Target picture

```
operator -> DNS -> TLS terminator (panel proxy or external proxy)
         -> panel dashboard (loopback or private interface)
         -> deployed applications
```

The panel port should not be the public entry point. The public entry point should be a proxy that has a valid certificate, knows the panel's real hostname, and applies authentication and rate limits.

## DNS

- Create an A/AAAA record for the panel hostname pointing at the proxy, not at a random container.
- Decide whether the record is public. A private record (split DNS or VPN-only resolver) plus a private listener is stronger than a public record with an IP allowlist.
- Keep the TTL short during migration, then raise it.
- Record every application domain and who owns it; wildcard records hide mistakes.

## TLS options

| Option | Where it runs | Notes |
|---|---|---|
| Panel-managed Traefik + ACME | Dokploy's Traefik | Ports 80/443 must be reachable for HTTP-01; DNS-01 avoids that |
| External reverse proxy | Your proxy | Terminate TLS there and forward to the panel over a private network |
| Cloudflare proxied | Cloudflare edge | Origin must be hidden and firewalled to Cloudflare ranges; forwarding headers must be handled |
| Cloudflare Tunnel | Outbound connector | No inbound port; the panel sees tunnel traffic and client-address handling matters |
| Internal CA / self-signed | Any | Only for lab use; browsers and clients will complain, and it trains people to click through warnings |

For any ACME method, confirm the challenge path and that renewal works before closing alternate ports. An expired certificate plus a closed panel port is a lockout.

## Traefik specifics

Dokploy manages its own Traefik. Coolify may use its built-in proxy or an external one.

- Traefik reads container labels to build routes. A label typo produces a 404, not an error.
- Entry points define ports; routers match hosts and paths; services point at container ports.
- `forwardedHeaders.trustedIPs` gates which peers may set forwarding headers. `forwardedHeaders.insecure` trusts everyone and should not be used on an internet-facing entry point.
- Traefik does not process RFC 7239 `Forwarded`; it uses `X-Forwarded-*` behavior governed by its entrypoint settings.
- Traefik is updated separately from Dokploy. Read its release notes before jumping versions; configuration structure has changed across majors.

## Panel hostname and headers

The panel must know the URL it is served from. A mismatch between the browser URL, the configured `APP_URL`/domain, and the proxy's `Host`/`X-Forwarded-Proto` causes:

- login redirect loops;
- cookies that are not `Secure` or not sent;
- CSRF failures because `Origin` does not match `Host`;
- asset or websocket failures.

Fix the chain, do not disable CSRF:

1. Browser → proxy uses HTTPS for the real hostname.
2. Proxy preserves the original `Host` (do not rewrite to the upstream IP) and sets `X-Forwarded-Proto: https`.
3. Proxy overwrites, not appends, client-supplied forwarding headers.
4. Panel is configured with the same public URL.
5. Only the proxy's address is trusted to set those headers.

Realtime (6001) and terminal (6002) services on Coolify also need proxy support, including websocket upgrade headers.

## Closing the direct port

After HTTPS works through the proxy:

- **Dokploy:** Web Server → Server → Disable Port 3000. Keep the printed recovery command. Manual equivalent: `docker service update --publish-rm "published=3000,target=3000,mode=host" dokploy`.
- **Coolify:** override the published ports to loopback with `ports: !override`, for example `127.0.0.1:8000:8080`. Validate with `docker compose config` and confirm every published port has `host_ip: 127.0.0.1`.

Verify from an external host: `curl -k https://<panel>/` should work through the proxy, and a connection to the panel port directly should fail or be refused.

## Cloudflare and tunnels

If you front the panel with Cloudflare:

- Firewall the origin to Cloudflare ranges or use a tunnel; otherwise the origin is directly reachable and the proxy protection is cosmetic.
- Decide whether Cloudflare terminates TLS and what `X-Forwarded-Proto`/client IP the origin receives.
- Do not treat Cloudflare Access as a substitute for panel MFA; it is an additional layer with its own bypass paths.
- If a tunnel is the only path, the panel's own port should be closed and the tunnel connector should be the sole ingress.

## Verification

- `dig`/`getent hosts` for the panel name from an external network.
- Certificate chain, expiry and hostname via `openssl s_client` or a browser.
- HTTP → HTTPS redirect.
- Login succeeds through the proxy.
- Direct panel port refused externally.
- Websocket/realtime works if the panel uses it.
- A deploy preview or application domain routes to the right container.
- Renewal path tested or explicitly marked unverified.
