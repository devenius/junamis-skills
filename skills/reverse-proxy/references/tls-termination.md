# TLS termination models

Load this when you must choose where TLS ends and explain what the choice exposes.

## Models

### Terminate at the proxy

The client-to-proxy leg is encrypted; the proxy-to-origin leg is whatever you configure.

```
client --TLS--> proxy --HTTP--> app
```

Use when the origin network is trusted and simple, or when the app cannot manage certificates. Risks: credentials and personal data travel in plaintext inside the network; anyone on that segment can read or modify them. Mitigate with a private segment, network policy, or re-encryption.

### Terminate and re-encrypt

```
client --TLS--> proxy --TLS--> app
```

The proxy terminates the client connection and opens a new TLS connection to the origin. You need a trust decision for the origin certificate: verify it, pin it, or explicitly accept an internal CA. Never disable verification "to make it work" without recording the risk.

### TLS passthrough

The proxy forwards the encrypted stream by SNI or port without seeing plaintext.

```
client --TLS--> proxy --TLS--> app
```

Pros: end-to-end encryption, origin controls its key. Cons: the proxy cannot route on path or headers, cannot inject identity headers, and cannot serve a friendly error page for a broken origin certificate. Certificate lifecycle moves to the origin.

### TLS bridging with client identity

The proxy terminates the client TLS, optionally verifies a client certificate (mTLS), and re-originates TLS to the origin with its own client certificate. This is common for zero-trust ingress. It requires certificate lifecycle for three things: the public server cert, the client CA used to verify callers, and the origin client cert.

### Edge mTLS

Mutual TLS at the edge authenticates clients. It is a strong control but operationally heavy: distribution, rotation, revocation and CA choice all need owners. It does not replace application authorization; a valid certificate says who connected, not what they may do.

## Comparison

| Model | Proxy sees plaintext | Origin cert owner | Path/header routing | Complexity |
|---|---|---|---|---|
| Terminate | Yes | Proxy | Yes | Low |
| Terminate + re-encrypt | Yes | Proxy and origin | Yes | Medium |
| Passthrough | No | Origin | No (SNI/port only) | Low at proxy, higher at origin |
| Bridge + mTLS | Yes | Proxy and origin | Yes | High |
| Edge mTLS | Yes | Proxy | Yes | High |

## Certificate handling

- Prefer automated issuance and renewal (ACME) with a real staging test of the challenge path. An HTTP-01 challenge needs port 80 reachable through every hop; DNS-01 avoids that but needs DNS API credentials.
- Keep private keys out of world-readable files and out of logs and version control. Use a secret store or a restricted directory owned by the proxy user.
- Monitor expiry independently of the renewal process. Renewal that silently fails is the common outage.
- Chain order matters: leaf first, then intermediates. A missing intermediate works in some clients and fails in others.
- OCSP stapling needs a resolver and a valid chain; verify it rather than assuming it.
- Session ticket keys are secrets too. Rotate them deliberately if you share them across instances.

## Protocol choices

- Set a minimum TLS version you can defend; TLS 1.2 and 1.3 are the common floor. Disable obsolete versions and ciphers explicitly, then verify with a client.
- HTTP/2 and HTTP/3 change connection behavior and header handling; a proxy may negotiate a different version with the client than with the origin. Test both legs.
- HSTS is a long-lived commitment. Start with a short `max-age`, confirm every subdomain can serve HTTPS, then extend. Preload is hard to undo.
- Redirect HTTP to HTTPS at the edge, but avoid loops when another hop also redirects.

## Discovery commands

Use these read-only checks on the host and from a client:

```bash
# What is listening and with which certificate
ss -lntp
openssl s_client -connect host:443 -servername example.com -showcerts

# Certificate dates and chain
openssl x509 -noout -dates -subject -issuer -in cert.pem

# Negotiated protocol and cipher
curl -sSI https://example.com | head
```

Record the command, host, time and output. A local curl is not proof for a remote client with a different trust store or protocol support.

## Checklist

- The model is named and the internal leg's exposure is recorded.
- Origin certificate verification is on, or the exception is written down with an owner.
- The key's owner and permissions are known.
- Renewal is automated and has been tested, and expiry alerting exists separately.
- Protocol minimum and cipher policy are explicit and verified with a real client.
- Redirect behavior is tested for HTTP and HTTPS entry.
- mTLS, if used, has a CA owner, rotation plan and revocation story.
