# Protocol failure modes

## When to load this reference

Load this when a protocol-level symptom is ambiguous, when two clients disagree, or when a "fix" may have removed the evidence rather than the cause.

## 1. Silent negotiation fallbacks

- ALPN mismatch falls back to HTTP/1.1 instead of failing.
- HTTP/3 blocked falls back to HTTP/2 or 1.1 over TCP.
- Missing AAAA falls back to A.
- IPv6 without working path can make clients prefer a broken family and appear to hang; happy-eyeballs mitigates it.

Symptom: performance or behaviour differs from expectation with no error. Check negotiated parameters explicitly (`curl -v`, server logs, `openssl s_client -alpn`).

## 2. Name and identity confusion

- SNI selects the virtual host but does not validate the certificate name; a client can connect to the wrong host and still complete a handshake.
- The certificate SAN may cover the name while the served application is a different virtual host.
- Wildcards cover one label only.
- Split horizon means the same name maps to different services on different networks.

Check the name the client used, the SNI sent, the SAN received and the application actually served, as four separate facts.

## 3. Cache and TTL traps

- Positive cache, negative cache, application cache and connection pools each hold old state.
- Lowering a TTL does not purge caches that already hold a record.
- Some resolvers clamp minimum TTLs.

Recovery: query authoritative directly, test from a fresh client, record the TTL you observed rather than the one configured.

## 4. Version mismatch matrix

| Symptom | Likely mismatch |
|---|---|
| TLS 1.3 client fails against an old server | Server maximum version or cipher policy |
| Old client fails against a hardened server | Server minimum version too high for the client |
| HTTP/2 not used despite support | ALPN not offered or proxy strips it |
| WebSocket fails only through the proxy | Proxy lacks upgrade/tunnel support |
| DNS works with `dig @8.8.8.8` only | Local resolver or search domain |
| Large response hangs | MTU / TLS record size / proxy buffer |

## 5. Unsafe shortcuts

- `curl -k`, disabling verification, or pinning no certificate "to make it connect".
- Setting `tls_insecure_skip_verify` or equivalent in production.
- Lowering MTU globally without confirming the path issue.
- Turning off compression, HTTP/2 or IPv6 as a first move instead of measuring.
- Trusting a `Host` or forwarded header from an untrusted hop.

Each shortcut removes a signal. Replace it with a scoped test and record the deviation.

## 6. Reporting unverified protocol claims

State:

1. What was observed (command output, negotiated parameters).
2. What was inferred and from which specification.
3. What could not be checked (client version, server config, middlebox).
4. What would confirm or refute it.

Never present "should work" as "works". Never claim a browser or client behaviour you did not observe.

## 7. Handoff

- Need packets or reachability evidence: `networking-diagnostics`.
- Need addressing/routing context: `networking-topology`.
- Need proxy configuration: `reverse-proxy-*`.
- Need host resolver/socket/firewall changes: `linux-networking`.
- Need certificate issuance or key handling: `security-secrets`.
