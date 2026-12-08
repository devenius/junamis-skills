# TLS, ACME and mTLS at the proxy

Load this when you are configuring certificate acquisition and renewal, protocol policy, HSTS or client certificates.

## Certificate sources

| Source | Use when | Costs |
|---|---|---|
| ACME (public CA) | Public hostnames, automated renewal | Challenge path must be reachable; rate limits; key storage. |
| Internal CA | Private names, mTLS, service identity | You own issuance, distribution, rotation and revocation. |
| Uploaded certificate | Legacy CA, wildcard with manual process, short-term migration | Renewal is manual unless automated elsewhere; expiry risk. |
| Platform-managed | Cloud LB or ingress controller issues | Less control over chain and key; check where the key lives. |

Caddy enables automatic HTTPS by default for hostnames it serves. nginx and Traefik usually rely on an external ACME client or a built-in resolver configured explicitly. Confirm the mechanism in the installed version instead of assuming.

## ACME challenge types

- **HTTP-01:** the CA fetches `http://<host>/.well-known/acme-challenge/<token>`. Requires port 80 reachable through every hop and no redirect that blocks the path. Common failure: a CDN or LB terminates port 80 and does not pass the challenge to the proxy.
- **DNS-01:** a TXT record proves control. Works without inbound HTTP and supports wildcards, but needs DNS API credentials, which are powerful secrets. Scope them narrowly.
- **TLS-ALPN-01:** a special TLS handshake on port 443. Needs the proxy to own 443 for the challenge and may not be supported by every client.

Record which challenge is used, where the token is served, and who holds any DNS credential.

## Renewal

- Automate renewal and monitor it. A successful issuance on day one says nothing about day sixty.
- Alert on expiry independently: warn at 30 days, page at 14, for a 90-day certificate.
- Test a renewal in staging, including the challenge path and reload.
- Know whether the proxy reloads certificates without a restart and whether a reload is required at all.
- Keep one manual recovery path: a documented command to install a certificate if automation fails.

## Protocol policy

- Set an explicit minimum (TLS 1.2 or 1.3 as the floor) and disable obsolete versions and ciphers.
- Prefer the library's modern defaults over a hand-written cipher list; a stale copy-paste list is a common regression.
- Enable HTTP/2 and HTTP/3 only if the client and upstream legs are tested. Negotiation differs per leg.
- Session resumption and tickets are performance features with privacy implications; rotate ticket keys if shared across instances.
- OCSP stapling needs a resolver and a complete chain; verify it, do not assume it.

nginx reference: `ssl_protocols` defaults to `TLSv1.2 TLSv1.3` in the documented current version, `ssl_prefer_server_ciphers` defaults to `off`, and `ssl_session_cache` defaults to `none`. Defaults are version-dependent; check the installed release.

## HSTS

`Strict-Transport-Security` is a long-lived commitment.

1. Start with a short `max-age` on a canary host.
2. Confirm every subdomain and internal client can use HTTPS, including health checks and API clients.
3. Raise the age and only then consider `includeSubDomains`.
4. Preload is effectively irreversible; do not submit until you are certain.

Never send HSTS on a host that must serve HTTP.

## Redirects

- Redirect HTTP to HTTPS at exactly one hop.
- Preserve path and query.
- Do not redirect ACME HTTP-01 challenges or health checks that must stay on HTTP.
- Avoid a redirect loop when a CDN or LB also redirects.

## mTLS

Mutual TLS authenticates the client at the TLS layer.

Design questions:

- **CA and trust store:** which CA issues client certs, and how is the trust bundle updated?
- **Issuance:** manual, internal PKI, SPIFFE-style identity, or device management?
- **Distribution:** how does a client get and protect its key?
- **Rotation:** overlap windows, because clients and servers must both trust old and new during a rollout.
- **Revocation:** CRL, OCSP, or short-lived certificates. Long-lived certs without revocation are weak.
- **Mapping:** how does a verified certificate become an application identity? Pass a validated header, not the raw certificate.
- **Failure behavior:** fail closed, or optional verification during migration.

nginx: `ssl_verify_client` (`on`, `off`, `optional`, `optional_no_ca`), `ssl_client_certificate`, `ssl_trusted_certificate`, `ssl_verify_depth`, `ssl_crl`. `optional_no_ca` does not verify the chain; use it only when an external service does the verification. The verification result is exposed as `$ssl_client_verify`.

Stage a migration with optional verification, log failures, then enforce.

## Verification commands

```bash
# Protocol, chain and expiry from a real client
openssl s_client -connect example.com:443 -servername example.com -showcerts

# Dates and subject
echo | openssl s_client -connect example.com:443 -servername example.com 2>/dev/null \
  | openssl x509 -noout -dates -subject -issuer

# HTTP redirect and HSTS header
curl -sSI http://example.com
curl -sSI https://example.com

# Client certificate required?
curl -sS https://example.com   # expect a TLS or 496-class failure when mTLS is enforced
```

Record output and date. A local test against a self-signed cert is not evidence for the public chain.

## Checklist

- Challenge type and token path are documented and tested.
- Renewal is automated, tested and independently alerted on expiry.
- Protocol floor and ciphers are explicit and verified.
- HSTS rollout state is known and no host is locked out.
- Redirects preserve path and query and do not loop.
- mTLS, if present, has CA, issuance, rotation, revocation and identity mapping, or is marked incomplete.
- Keys are readable only by the proxy user and absent from logs and version control.
