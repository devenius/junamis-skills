# Caddy configuration patterns

Load this when writing a Caddyfile or Caddy JSON and you need directive order, proxy options or automatic HTTPS behavior.

Check `caddy version` first. The 2.11 line is current at the time of writing; options are versioned.

## Minimal site

```caddyfile
app.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

For a public hostname, Caddy obtains and renews a certificate automatically over HTTPS. That default is a major difference from nginx and Traefik, which usually need explicit ACME configuration. Keep the data directory (`$XDG_DATA_HOME/caddy` or the service's configured path) backed up, because it holds certificates and keys.

## Global options

```caddyfile
{
    email admin@example.com
    admin off
    servers {
        trusted_proxies static 10.0.0.0/24
    }
}
```

- `admin off` disables the admin API. Use it when you do not need `caddy reload` through the API; otherwise keep the API on loopback.
- `servers > trusted_proxies` is the recommended place to tell Caddy which peers may supply `X-Forwarded-*` values. Without it, Caddy ignores incoming values and sets its own.
- Do not list `private_ranges` behind a public listener unless the entire private path to the listener is trusted.

## Reverse proxy options

```caddyfile
app.example.com {
    reverse_proxy node1:8080 node2:8080 {
        lb_policy least_conn
        health_uri /healthz
        health_interval 10s
        health_timeout 3s
        fail_duration 30s
        max_fails 3
        header_up Host       {host}
        header_up X-Real-IP  {remote_host}
        flush_interval -1
    }
}
```

- Default `lb_policy` is `random`. Others include `round_robin`, `weighted_round_robin`, `least_conn`, `ip_hash`, `client_ip_hash`, `uri_hash`, `cookie` and `header`.
- Active health checks require `health_uri` or `health_port`; passive checks require `fail_duration`.
- `header_up` can set, add (`+`), delete (`-`) or regex-replace a request header. Caddy already sets `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host` safely by default.
- `flush_interval -1` is low-latency streaming: flush immediately, disable response buffering.
- `stream_timeout` and `stream_close_delay` control long-lived connections and what happens on reload. Without a close delay, WebSocket connections are closed when the config reloads.

## Path handling

```caddyfile
app.example.com {
    handle_path /api/* {
        reverse_proxy api:8080
    }
    handle {
        reverse_proxy web:8080
    }
}
```

`handle_path` strips the matched prefix. Use `handle` to keep the path. `handle_path` is a shortcut that includes a rewrite; verify the backend's observed path.

## Compression and logging

```caddyfile
app.example.com {
    encode gzip zstd
    log {
        output file /var/log/caddy/access.log
        format json
    }
    reverse_proxy app:8080
}
```

Do not `encode` a streaming route: compression buffers and defeats SSE. Omit it in that site block or route.

## Directive order

Caddyfile directives are evaluated in a fixed order defined by the adapter, not in the order written. If order matters, use `route` (strict order) or `handle` blocks. Inspect the result:

```bash
caddy adapt --config Caddyfile --pretty
```

## Validation and reload

```bash
caddy validate --config Caddyfile    # strongest offline check; provisions modules
caddy adapt --config Caddyfile       # JSON view and warnings
caddy fmt --diff Caddyfile           # formatting
caddy reload --config Caddyfile      # apply to the running instance via the API
```

`caddy validate` can fail against a running instance if a module holds an exclusive resource. In that case `caddy reload` is the right check: it provisions in the running process, keeps the old config on failure, and applies on success. Do not stop the server to change config unless you accept downtime.

## JSON config

The Caddyfile is adapted to JSON. For complex or generated config, write JSON directly and validate it with `caddy validate --config caddy.json`; JSON is Caddy's native format, so no adapter is needed. Keep the JSON in version control and the Caddyfile as the human-readable source where both exist.

## Common mistakes

- Assuming Caddy trusts incoming `X-Forwarded-*`; by default it does not, and it sets its own.
- Listing broad private ranges as trusted proxies.
- Exposing the admin API on a public interface; it can rewrite the whole config.
- Compression on streaming routes.
- Expecting directives to run in written order.
- Reloading by stopping the process instead of `caddy reload`.
- Losing the data directory and re-issuing certificates unnecessarily.
