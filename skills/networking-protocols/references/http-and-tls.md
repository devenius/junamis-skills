# HTTP versions and the TLS handshake

## When to load this reference

Load this when you need to explain why a client and server chose a particular HTTP version, or why a TLS handshake succeeds for one client and fails for another.

## 1. HTTP version model

| Version | Transport | Negotiation | Framing |
|---|---|---|---|
| HTTP/1.1 (RFC 9112) | TCP (+ TLS) | Default; `Upgrade` for other protocols | Text headers, chunked or length-delimited body |
| HTTP/2 (RFC 9113) | TCP (+ TLS) | ALPN `h2`; prior knowledge for cleartext | Binary frames, multiplexed streams, HPACK |
| HTTP/3 (RFC 9114) | QUIC over UDP | ALPN `h3`; discovery by Alt-Svc or HTTPS record | Binary frames over QUIC streams, QPACK |

Semantics are shared (RFC 9110): methods, status codes and most header fields mean the same thing. The version changes transport behavior, not application meaning.

Practical consequences:

- HTTP/2 multiplexes over one TCP connection, so a single lost TCP segment blocks every stream (transport head-of-line blocking).
- HTTP/3 removes that by running streams over QUIC, but depends on UDP being permitted.
- A server may speak HTTP/2 to the client and HTTP/1.1 to the origin; inspect each segment.
- `Alt-Svc: h3=":443"` and `HTTPS` DNS records are advertisements, not guarantees.

## 2. Reading negotiation with curl

```bash
curl -v https://example.com/        # shows ALPN offer, TLS version, HTTP version
curl --http2 https://example.com/   # force a version to compare
curl --http1.1 https://example.com/
curl --http3-only https://example.com/   # only if this build has HTTP/3
curl -V                            # list features and protocols in this build
```

`curl -V` is authoritative for what the installed build supports. HTTP/3 support depends on build options and the QUIC library, so do not assume it from a version number.

## 3. TLS handshake

TLS 1.3 (RFC 9846, July 2026, obsoletes RFC 8446 and RFC 5246):

```text
Client                                          Server
ClientHello
  legacy_version, supported_versions (1.3)
  key_share, supported_groups
  server_name (SNI), ALPN, signature_algorithms
                         ──────────────▶
                                          ServerHello
                                            selected version, cipher
                                          EncryptedExtensions (ALPN)
                                          Certificate + CertificateVerify
                                          Finished
                         ◀──────────────
Finished
        [ application data from here ]
```

Key points:

- One round trip for a full handshake; the server's certificate is encrypted in TLS 1.3.
- SNI tells the server which virtual host and certificate to select. It is sent in the clear unless Encrypted Client Hello is used.
- ALPN selects the application protocol. If the lists do not intersect, the server may choose nothing or abort.
- The client validates the chain to a trusted root, the SANs against the hostname, the validity period, key usage and its revocation policy.

TLS 1.2 (RFC 5246, obsoleted by RFC 9846) uses a different message sequence with a separate key-exchange step. It remains common on old clients. TLS 1.0/1.1 are deprecated (RFC 8996).

## 4. Inspecting a handshake

```bash
openssl s_client -connect example.com:443 -servername example.com -alpn h2
openssl s_client -connect example.com:443 -servername example.com -showcerts
openssl s_client -connect example.com:443 -servername example.com -tls1_2
openssl x509 -in chain.pem -noout -subject -issuer -dates -ext subjectAltName
```

Read: negotiated protocol and cipher, the chain as served (leaf first), the names in the leaf certificate, and the dates. A missing intermediate often works in browsers (which fetch or cache it) and fails in strict clients.

## 5. Certificate chain checks

- Leaf SAN must include the name the client used, not just the CN.
- Intermediates must be served; the root normally is not sent.
- Validity must cover "now" on the client; a skewed clock fails verification.
- The chain must terminate at a root the client trusts. Private CAs require distribution to clients.
- Wildcards cover one label (`*.example.com` covers `a.example.com`, not `a.b.example.com`).
- CAA records can restrict who may issue, but do not affect the handshake.

## 6. Version-dependent notes

- TLS 1.3 text moved from RFC 8446 to RFC 9846 in July 2026. Cite the current document; implementations may still describe themselves as "TLS 1.3".
- ALPN and SNI behaviour is stable, but middleboxes and old servers can still break them.
- HTTP/3 support in servers and clients is uneven; check each product's documentation and version.

## 7. Trust boundaries

- TLS authenticates the server for a name; it does not authorize requests.
- A proxy that terminates TLS sees plaintext and must be trusted with it; `X-Forwarded-*` headers from it are only as trustworthy as the proxy.
- Client certificates authenticate the client if the server requests and verifies them; that is distinct from user authorization.
- Never disable verification in production to make an error disappear.
