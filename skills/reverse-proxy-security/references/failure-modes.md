# Proxy security failure modes

Load this when a control may be bypassed, may be locking users out, or cannot be verified.

## Triage

1. Identify the control and where it is enforced: edge proxy, internal proxy, auth service, application.
2. Reproduce with a request you control, from the position of the attacker you are modeling (external, another tenant, another pod).
3. Capture what each hop saw: raw headers, client address after trust processing, TLS state, status.
4. Fix one layer and re-test both the deny and the allow path.

Do not test on production traffic without authorization. Use a staging listener or a synthetic request.

## Failure table

| Failure | Symptom | Evidence | Recovery |
|---|---|---|---|
| Client-settable forwarding header | App logs attacker-supplied IP; allowlist bypass | Header at origin, trust config | Strip at edge, set from peer, narrow trusted ranges. |
| Identity header spoofing | User appears as another user | Incoming header, auth layer logs | Strip at edge, ensure origin only reachable through auth, rotate secrets, audit access. |
| Trusted range too broad | Header trusted from a client network | CIDR list vs real peers | Narrow to the actual LB/proxy addresses. |
| `insecure` forwarded mode in production | Any client controls scheme/host | Entry-point config | Disable; use a trusted IP list. |
| Realip without recursion | Wrong IP chosen in a multi-proxy chain | `$remote_addr` vs chain | Enable recursive mode or overwrite at edge; document order. |
| ACME challenge blocked | Renewal fails, cert expires | ACME logs, port 80 response | Fix path or use DNS-01; renew manually; add expiry alert. |
| HSTS on an HTTP-only host | Host unreachable | `Strict-Transport-Security` header | Serve HTTPS everywhere or wait out max-age; plan carefully. |
| mTLS enforced too early | Legitimate clients rejected | TLS errors, `$ssl_client_verify` | Use optional verification, distribute certs, monitor, then enforce. |
| `optional_no_ca` mistaken for verification | Any client cert accepted | nginx config, verify result | Verify the chain with a trusted CA or accept only when an external verifier checks it. |
| JWT algorithm confusion | Forged token accepted | Token header, validation config | Pin algorithms, validate issuer/audience/expiry, rotate keys. |
| Rate limit keyed on CDN IP | One bucket for all users, or none per user | Key variable, realip config | Fix client-IP trust first, then key. |
| Rate limit as sole auth | Abuse continues below the limit | Traffic pattern | Add authentication and per-account quotas. |
| Body limit bypass | Large upload succeeds | `Content-Length`, chunked, compressed size | Enforce at proxy and app, cap decompressed size. |
| Admin API exposed | Dashboard reachable externally | `ss -lntp`, external curl | Bind to loopback/management, add auth, review logs, rotate exposed data. |
| Metrics leak topology | Backend names and versions public | Metrics endpoint | Restrict to monitoring network. |
| Response header override | App's CSP replaced by weaker proxy header | Response headers at client | Decide ownership per header; remove the proxy duplicate. |
| Smuggling disagreement | Desync, cache poisoning, odd 400s | Raw request, versions, framing | Normalize, reject ambiguous, align versions, isolate parsers. |
| Weak TLS protocol | Scanner flags TLS 1.0/1.1 | `openssl s_client`, scanner | Set explicit floor, disable old versions, retest clients. |
| Secret in config or log | Credential readable | File permissions, log grep | Rotate, remove, restrict, add scanning. |

## Evidence to keep

- Exact request (method, host, path, relevant headers), redacted where needed.
- Response status and headers.
- Per-hop view of the client address and scheme.
- Product version and effective config (not just the file).
- Command and output for each check.
- Date, environment and who authorized the test.

Never store full tokens, cookies, private keys or personal data as evidence.

## Rollback for security changes

A security change can break availability. Before applying:

- Keep the previous config.
- Have an out-of-band access path if the change affects auth or TLS.
- Prefer a canary listener or host.
- Define the trigger and the exact reversal command.
- Know that HSTS and certificate changes have long tails that a config rollback does not undo.

## Reporting unverified controls

If a control cannot be tested, write:

- what was configured,
- what was statically reviewed,
- what remains unverified and why,
- what request or access would prove it,
- what risk the user carries meanwhile.

Never write "secured" because a directive is present.
