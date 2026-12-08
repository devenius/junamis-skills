# Reverse-proxy failure modes

Load this when a proxy tier is misbehaving and you need a diagnostic order rather than a guess.

## Triage order

Work from the outside in. Each step should produce evidence before you change anything.

1. **Is the listener up?** `ss -lntup` on the host, or the product's own status. A process that is running may not be listening on the expected address.
2. **Does a TLS handshake succeed?** `openssl s_client -connect host:443 -servername name`. Check certificate, chain, protocol and SNI.
3. **Does the proxy answer locally?** Request the listener directly with the expected `Host` header, bypassing DNS and the CDN.
4. **Does the route match?** Check the effective config and the product's debug or access log for which route was selected.
5. **Is the upstream reachable from the proxy host?** `curl` the upstream address from the same host and namespace. Distinguish DNS, connect, TLS and response errors.
6. **Does the upstream answer correctly?** Check its logs and health endpoint. A 502 from the proxy is usually an upstream problem, not a proxy problem.
7. **Is the response transformed incorrectly?** Check rewrites, redirects, compression, buffering and header manipulation.

## Common failures

| Symptom | Likely cause | Evidence to collect | Fix |
|---|---|---|---|
| 502 Bad Gateway | Upstream refused, DNS failed, TLS to upstream failed, wrong port | Proxy error log, upstream address, `curl` from proxy host | Correct the upstream address or start the service; do not "fix" it by disabling timeouts. |
| 504 Gateway Timeout | Upstream slow or blocked; proxy timeout shorter than the work | Upstream latency, proxy read timeout, backend logs | Fix the backend or raise the timeout knowingly; a longer timeout hides the problem if the backend is stuck. |
| 404 from proxy | Host or path rule did not match; wrong server block | Access log route, effective config, `Host` header sent | Correct the matcher; test with the exact host and path. |
| Redirect loop | Two hops both redirect to HTTPS or to the same path | `curl -I` at each hop, `Location` values | Remove the duplicate redirect; make one hop authoritative. |
| Wrong client IP in app | Forwarding header not set, or trusted from the wrong peer | App log, header seen at origin, proxy realip config | Set at the edge, trust only the real peer, verify with a request from a known address. |
| Scheme says http behind TLS | `X-Forwarded-Proto` missing or overwritten | Header at origin, proxy config | Set it at the terminating hop; ensure later hops preserve it. |
| WebSocket fails | Upgrade headers dropped, timeout too short, buffering | 101 vs 400/502, proxy logs | Pass `Upgrade` and `Connection`, disable response buffering for the tunnel, raise idle timeout. |
| Streaming stalls | Response buffering, compression, short read timeout | First-byte vs full-response timing | Disable buffering for the stream, tune flush interval, align timeouts. |
| Large upload fails | Body limit or buffer too small | 413, proxy log | Raise the limit deliberately, or stream to the upstream; check the origin limit too. |
| Config reload has no effect | Included file changed, wrong instance, old workers, syntax accepted elsewhere | Running config dump, process start time, reload log | Verify the effective config, reload the right instance, restart only with a rollback plan. |
| Intermittent 400/502 under load | Upstream exhaustion, connection reuse mismatch, smuggling disagreement | Error log, upstream connection state, versions | Align keepalive and framing settings, increase capacity, reject ambiguous requests. |
| Certificate expired | Renewal failed silently | `openssl x509 -dates`, ACME logs | Renew, install, add expiry alerting. |
| Proxy works, origin sees wrong host | `proxy_set_header Host` changed or missing | Origin request log | Decide the origin's expected host and set it explicitly. |

## Anti-patterns

- Restarting the proxy before capturing logs and the effective config.
- Disabling TLS verification, timeouts or auth to make an error disappear.
- Adding a second proxy to fix a problem caused by the first.
- Trusting a header because "only our LB can reach this port" without checking the network.
- Editing production config with no validation and no rollback.
- Reading only the access log; the error log explains why the upstream was not used.

## When you cannot verify

If you lack access to the host, the origin, or a test environment, say exactly which check could not be run and what it would prove. Offer the closest safe alternative: a config validation, a local reproduction, a log excerpt the user can collect. Do not report the proxy as fixed on the basis of a config file alone.
