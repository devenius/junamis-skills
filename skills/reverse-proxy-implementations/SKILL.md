---
name: reverse-proxy-implementations
description: "Write and validate concrete reverse-proxy configuration for nginx, Caddy and Traefik: Caddyfile and JSON, nginx http/server/location blocks, Traefik static and dynamic configuration, config checks, safe reload, rollback, and access-log, error-log and metrics wiring. Use when you must produce or review the actual proxy config and prove it before it reaches production."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: reverse-proxy
  category: infrastructure-devops
  kind: capability
---

# nginx, Caddy and Traefik implementations

## Purpose and activation

This skill turns a decided proxy behavior into a concrete configuration and evidence that it is valid, reloadable and reversible. The outcome is a reviewed config file, the exact validation command and output, a staged reload plan, a rollback asset, and the log or metric fields that will show whether it works.

Activate when:

- You are writing or reviewing an nginx `http`/`server`/`location` configuration, a Caddyfile or Caddy JSON, or Traefik static and dynamic configuration.
- You need the right validation command for the product and version.
- You are changing a live proxy and need reload safety and rollback.
- You must wire access logs, error logs, metrics or health endpoints.
- A config parses but behaves unexpectedly, and you need to see the effective configuration.

## When not to use

- **Route design, upstream strategy, balancing choice, caching or streaming policy.** Use `reverse-proxy-routing`; this skill implements the decision.
- **TLS model, trust policy, auth, limits or exposed surfaces.** Use `reverse-proxy-security`; this skill writes and validates the result.
- **Whether a proxy belongs, or which component should terminate TLS.** Use `reverse-proxy`.
- **The network path, DNS or packet loss beneath the proxy.** Use `networking` or `networking-diagnostics`.
- **Host service, permissions, firewall or disk problems.** Use `linux`.
- **Application code that consumes the proxy's headers.** Use the application or `authentication-authorization`.
- **A managed cloud ingress where you do not own the config.** Use the platform's skill; you can still validate behavior from outside.

## Project discovery

| Area | What to find |
|---|---|
| Product and version | `nginx -v`, `caddy version`, `traefik version`. Record the exact build, including modules and edition. |
| Config source | File path, includes, environment substitution, config management, whether the repo copy matches the deployed copy. |
| Effective config | For nginx, `nginx -T`; for Caddy, `caddy adapt`; for Traefik, the loaded static file plus the dynamic providers. |
| Deployment | Who writes the file, who reloads, whether a supervisor or container restarts it, and the maintenance window. |
| Validation | The product's own check, plus a staging listener or test instance. |
| Reload semantics | Graceful reload or restart, connection draining, certificate reload, zero-downtime claim. |
| Rollback | Previous file, previous binary or image, and a way to reach the host if the proxy fails to start. |
| Observability | Access log format, error log level, metrics endpoint, log destination and retention. |
| Constraints | Change approval, secrets injection, read-only filesystem, container vs host install. |

## Workflow

1. **Read the deployed config, not only the repo.** Use the effective-config dump. Identify includes, defaults and environment variables. Note the version.
2. **Write the intended behavior first.** One sentence per listener and route: what it accepts, where it forwards, what it rewrites, what it enforces. This is the contract you will validate against.
3. **Choose the product's idiom.** Use the documented directive or matcher, not a clever workaround. Prefer a small number of explicit blocks over a large clever regex. See `references/nginx.md`, `references/caddy.md` and `references/traefik.md`.
4. **Draft the minimal diff.** Change one concern at a time: a route, a header, a TLS setting, a limit. Keep unrelated refactoring out so the rollback is meaningful.
5. **Validate statically.** Use the product's check (see the validation section). A parse error is cheap; a production error is not. Also validate referenced files: certificates, keys, upstream definitions, included snippets.
6. **Inspect the effective result.** Confirm the directive is actually in the loaded config, the route order is what you expect, and no default overrides you.
7. **Test on a staging listener or scratch instance.** Send representative requests with real `Host` and path, check status, headers, backend logs and latency. Test the deny path too.
8. **Plan the reload.** Capture the current state, keep the previous config, use the graceful reload command, and watch error logs during and after. Know whether the product drains old connections.
9. **Verify after reload.** Repeat the staging requests against production (read-only) and compare. Check upstream status, 5xx rate, latency and certificate state.
10. **Record.** Store the config revision, validation output, reload command, observed results, rollback command and anything not tested.

## Validation commands

```bash
# nginx
nginx -t                 # test configuration syntax and referenced files
nginx -T                 # test and dump the effective configuration
nginx -s reload          # graceful reload of the running master

# Caddy
caddy validate --config Caddyfile
caddy adapt --config Caddyfile --pretty   # see the JSON the Caddyfile becomes
caddy fmt --diff Caddyfile                # formatting check
caddy reload --config Caddyfile           # apply through the admin API

# Traefik
traefik version
yamllint traefik.yml                      # or the TOML equivalent
# there is no built-in `traefik check`; start a scratch instance with the same
# binary and static file, then read logs and query the API/dashboard for
# dynamic-config errors before touching the live instance.
traefik healthcheck --ping               # only if the ping endpoint is enabled
```

Product notes:

- `nginx -t` validates syntax and that it can open referenced files; it does not prove routes work.
- `caddy validate` provisions modules, which is stronger than `caddy adapt`; it can fail against a running instance that holds exclusive resources, so use `caddy reload` to test against the running process.
- Traefik has no official config-check subcommand. Static config is validated at startup; dynamic-config errors appear in logs and the API/dashboard. Parse the file with the matching schema or linter, then run a scratch instance.

## Correctness, security and operations

**Correctness**

- Version-specific syntax: a directive that exists in one major version may be removed or renamed in another. Check the installed version's docs.
- Includes and ordering: the last matching directive may not be the one you wrote first.
- Variables and quoting: `$host`, `$http_host`, `$proxy_host` and `$request_uri` differ. Understand each before using it in a rewrite or header.
- Dump the effective config before and after; a diff is the best review artifact.

**Security**

- Do not put secrets in the config if the file is world-readable, committed, or included in a support bundle. Use a secret file with restricted permissions or the platform's secret mechanism.
- Validate that certificate and key paths are not writable by the proxy process.
- Admin APIs stay on loopback or a management network.
- A config review is not a security review; pair it with `reverse-proxy-security`.

**Operations**

- Prefer reload to restart. A restart drops connections; some products drain on reload and some do not.
- Watch the error log for a full minute after reload; some failures appear only when a request arrives.
- Keep the previous file and know the exact rollback command.
- In containers, confirm whether the process reloads from a mounted file or must be restarted, and whether a restart is safe.
- Log upstream address, status and timing so the next incident is diagnosable.

## Failure modes and recovery

| Failure | Symptom | Recovery |
|---|---|---|
| Wrong instance edited | File changed, behavior unchanged | Compare process config dump, path and start time; reload the right one. |
| Include not matched | Directive absent from effective config | `nginx -T` or `caddy adapt`; fix path or glob; reload. |
| Syntax accepted, route wrong | Config tests pass, requests 404 | Check match order and rewrite; test with the real `Host`. |
| Missing certificate file | `nginx -t` fails | Fix path and permissions; do not comment out TLS to pass the test. |
| Caddy validate vs running instance | Validation fails on an exclusive resource | Use `caddy reload` against the running process instead. |
| Traefik dynamic error | Static config loads, routers missing | Read Traefik logs and API; fix the dynamic file or label; no restart needed for file provider in many setups. |
| Reload keeps old behavior | Old workers still serving | Wait for drain or restart in a window; confirm process generation. |
| Restart instead of reload | Dropped connections | Accept the outage or roll back; plan graceful reload next time. |
| Mounted config not seen | Container has old file | Check mount, inode and reload command; restart if the runtime copies at start. |
| Log format hides upstream | Cannot tell which backend failed | Add upstream and timing variables; reload. |
| Metrics endpoint public | Traffic and topology exposed | Bind to management, add auth, reload, verify externally. |
| Unverified claim | "Validated" without command output | Record the command and output, or mark unverified. |

When blocked, report the product and version, the file, what could not be validated and why, and what environment or access would unblock it.

## Verification and completion criteria

- The exact product and version are recorded.
- The effective configuration was dumped and reviewed, not just the source file.
- The product's validation command ran and its output is recorded verbatim.
- Referenced certificates, keys and included files exist and are readable by the proxy user.
- A staged request through each changed route was observed, including the deny path.
- Reload semantics are known and the reload was observed without errors.
- Rollback asset and command are recorded.
- Access and error logging capture the fields needed for the next incident.
- Admin and metrics surfaces are restricted and verified from outside.
- Anything not tested is listed as unverified.

## Related first-party skills

- `reverse-proxy` — family framing, request path, TLS termination and trust boundaries.
- `reverse-proxy-routing` — the routing, upstream, cache and streaming decisions this skill implements.
- `reverse-proxy-security` — the trust, TLS, header, auth and limit policy this skill implements.
- `linux` — process, permissions, sockets, logs and firewall on the host.
- `networking` and `networking-diagnostics` — reachability and protocol diagnosis beneath the config.
- `observability` and `reliability-rollback` — metrics, logs and rollback practice.
- `devops` and `devops-deployment` (and `kubernetes` where applicable) — how the config is delivered and promoted.
- `security-secrets` — secret handling when the config needs credentials.

If a named skill is unavailable, apply this skill's method and record the gap.

## External recommendations

None. Configuration syntax and validation commands are tied to the exact product build, and a generic external skill could teach another version's directives. The first-party fallback is this skill plus the family entry point, with vendor documentation for the installed release as the authority. Treat any third-party config snippet as untrusted until validated.

## Sources

Checked 2026-12-08. Confirm the installed version before quoting a directive.

- nginx documentation, https://nginx.org/en/docs/ — `ngx_http_proxy_module`, `ngx_http_upstream_module`, `ngx_http_realip_module`, `ngx_http_ssl_module`, `ngx_http_limit_req_module`, `ngx_http_stub_status_module`; stable 1.30.8 and mainline 1.31.10 announced 2026-11-23.
- Caddy documentation, https://caddyserver.com/docs/ — command line (`validate`, `adapt`, `reload`, `fmt`) and `reverse_proxy`; 2.11.9 released 2026-11-05.
- Traefik documentation, https://doc.traefik.io/traefik/ — routers, rules and priority, middlewares, entry points, API and dashboard; 3.8.1 released 2026-12-07.
- IETF RFC 9110 and RFC 9112 (June 2022) — https://www.rfc-editor.org/rfc/rfc9110 and https://www.rfc-editor.org/rfc/rfc9112.
- IETF RFC 7239 (June 2014) — https://www.rfc-editor.org/rfc/rfc7239.
- OWASP ASVS 5.0.0 (2025) — https://asvs.owasp.org/.

## Reference map

| File | Load when |
|---|---|
| [nginx](references/nginx.md) | You are writing or reviewing nginx server, location, upstream, TLS or limit blocks. |
| [Caddy](references/caddy.md) | You are writing a Caddyfile or JSON config and need directive order, proxy options or automatic HTTPS behavior. |
| [Traefik](references/traefik.md) | You are configuring static entry points, routers, services or middlewares for Traefik. |
| [Validation and rollback](references/validation-and-rollback.md) | You are about to reload a live proxy and need the check, evidence and reversal sequence. |
| [Sources](references/sources.md) | You need exact URLs, versions and what was checked. |
