# Traefik configuration patterns

Load this when configuring Traefik static entry points, routers, services or middlewares.

Check `traefik version` first. Traefik 3.x uses v3 rule syntax by default; v2 syntax is deprecated.

## Static configuration

```yaml
# traefik.yml
entryPoints:
  web:
    address: ":80"
  websecure:
    address: ":443"
    forwardedHeaders:
      trustedIPs:
        - "10.0.0.0/24"     # only the real upstream proxy/LB
  # forwardedHeaders.insecure: true   # test only; never on a reachable listener

api:
  dashboard: true
  insecure: false

providers:
  file:
    directory: /etc/traefik/dynamic
    watch: true
```

- `forwardedHeaders.trustedIPs` accepts the `X-Forwarded-*` values only from those peers.
- `forwardedHeaders.insecure` trusts them from anyone. The documentation recommends it only for tests.
- Traefik does not process the RFC 7239 `Forwarded` header. If a backend reads it, remove it from untrusted requests with a Headers middleware.
- `api.insecure: true` exposes the API and dashboard on port 8080 without auth. Keep it false and route the dashboard through an authenticated router.

## Dynamic configuration (file provider)

```yaml
# /etc/traefik/dynamic/app.yml
http:
  routers:
    app:
      rule: "Host(`app.example.com`) && PathPrefix(`/api`)"
      entryPoints: [websecure]
      service: app
      middlewares: [secure-headers]
      tls:
        certResolver: le
  services:
    app:
      loadBalancer:
        servers:
          - url: "http://10.0.0.11:8080"
          - url: "http://10.0.0.12:8080"
        healthCheck:
          path: /healthz
          intervalSeconds: 10
          timeoutSeconds: 3
  middlewares:
    secure-headers:
      headers:
        stsSeconds: 31536000
        contentTypeNosniff: true
        frameDeny: true
```

- Rules use AND (`&&`), OR (`||`), parentheses and NOT (`!`).
- Default priority equals the rule string length; set `priority` explicitly when routes overlap.
- Providers namespace objects; a file-provider middleware is referenced by its name, while built-ins use `@internal` (for example `api@internal`).

## Middlewares

```yaml
http:
  middlewares:
    rate-limit:
      rateLimit:
        average: 100
        burst: 50
        period: 1s
    auth:
      basicAuth:
        users:
          - "admin:$apr1$..."   # generate with htpasswd
    strip-api:
      stripPrefix:
        prefixes: ["/api"]
    compress:
      compress: {}
```

Attach them to a router in order. Order matters: strip a prefix before matching a backend path, authenticate before rate limiting an authenticated key if the limit is per user.

Generate the basic-auth hash with `htpasswd` or an equivalent tool; do not invent one. For real user authentication prefer an identity provider and forward auth or OIDC rather than a shared basic-auth password.

## Dashboard behind auth

```yaml
http:
  routers:
    dashboard:
      rule: "Host(`traefik.example.com`) && (PathPrefix(`/api`) || PathPrefix(`/dashboard`))"
      entryPoints: [websecure]
      service: api@internal
      middlewares: [auth]
      tls:
        certResolver: le
```

Keep the API bound to a management network as well; auth is defense in depth, not a substitute for network restriction.

## Validation

There is no official `traefik check` subcommand. Validate in layers:

1. Parse the static file with the matching schema or a YAML/TOML linter.
2. Start a scratch Traefik with the same binary and static file, and read the startup logs for static errors.
3. For dynamic files, watch logs and query the API/dashboard for rejected routers or services. The file provider can often reload without a restart.
4. Confirm `traefik version` matches the version you validated against.

```bash
yamllint traefik.yml
traefik version
traefik healthcheck --ping       # only when ping is enabled
```

Read the logs at DEBUG while bringing up a scratch instance:

```bash
traefik --configFile=traefik.yml --log.level=DEBUG
```

## Reload behavior

- Static configuration changes require a restart.
- File-provider dynamic configuration is watched and reloaded in place in typical setups.
- Docker/Kubernetes providers react to events; a label change does not need a restart.
- A restart drops in-flight connections unless the deployment drains them. Use a rolling deployment where possible.

## Common mistakes

- `forwardedHeaders.insecure` in production.
- Trusting a CIDR that contains clients, not just the load balancer.
- Overlapping rules without explicit priority.
- Mixing v2 and v3 rule syntax after an upgrade.
- Exposing the dashboard or API without auth and network restriction.
- Assuming a `Forwarded` header is sanitized when Traefik passes it through.
- Editing static config and expecting a hot reload.
