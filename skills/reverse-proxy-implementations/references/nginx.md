# nginx configuration patterns

Load this when writing or reviewing nginx `http`, `server`, `location` or `upstream` blocks.

Check `nginx -v` first. Directives and defaults differ by branch; the notes below call out known version-dependent items.

## Minimal reverse proxy

```nginx
server {
    listen 80;
    server_name app.example.com;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $remote_addr;   # overwrite at the edge
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Use `$remote_addr` (overwrite) at the public edge, not `$proxy_add_x_forwarded_for` (append). Append only at a later trusted hop whose incoming header was already sanitized.

`proxy_pass` with a URI replaces the matched `location` prefix; without a URI the full request URI is passed. Test both trailing-slash cases.

## Upstream pool

```nginx
upstream app {
    least_conn;
    server 10.0.0.11:8080 max_fails=3 fail_timeout=10s;
    server 10.0.0.12:8080 max_fails=3 fail_timeout=10s;
    server 10.0.0.13:8080 backup;
    keepalive 32;
}
```

- Default balancing is weighted round robin. `least_conn`, `ip_hash`, `hash` and `random` are alternatives.
- `max_fails`/`fail_timeout` are passive health marking. Periodic active `health_check` is documented as a commercial-subscription feature in nginx OSS.
- If a group has a single server, `max_fails`, `fail_timeout` and `slow_start` are ignored.
- `keepalive` needs an HTTP/1.1 upstream. Since 1.29.7 `proxy_http_version` defaults to 1.1 and upstream keepalive is on by default; earlier versions need `proxy_http_version 1.1;` and `proxy_set_header Connection "";`.

## TLS server

```nginx
server {
    listen 443 ssl;
    http2 on;                       # newer releases; older used `listen 443 ssl http2;`
    server_name app.example.com;

    ssl_certificate     /etc/nginx/tls/app.crt;
    ssl_certificate_key /etc/nginx/tls/app.key;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_session_cache   shared:SSL:10m;
    ssl_session_timeout 10m;

    add_header Strict-Transport-Security "max-age=31536000" always;

    location / {
        proxy_pass http://app;
    }
}
```

`ssl_protocols` currently defaults to `TLSv1.2 TLSv1.3`; older releases had different defaults. `add_header` is inherited only if the child level has no `add_header` of its own, a classic reason a security header disappears inside a `location`.

## Redirect HTTP to HTTPS

```nginx
server {
    listen 80;
    server_name app.example.com;
    location /.well-known/acme-challenge/ { root /var/www/acme; }
    location / { return 301 https://$host$request_uri; }
}
```

Keep the ACME challenge path out of the redirect.

## Client address behind a load balancer

```nginx
set_real_ip_from 10.0.0.0/24;      # only the LB
real_ip_header   X-Forwarded-For;
real_ip_recursive on;

limit_req_zone $binary_remote_addr zone=perip:10m rate=10r/s;
```

`ngx_http_realip_module` is not built by default. Trust only the actual peer ranges.

## Rate limit and status

```nginx
limit_req_zone $binary_remote_addr zone=login:10m rate=5r/m;

location /login/ {
    limit_req zone=login burst=5 nodelay;
    limit_req_status 429;
    proxy_pass http://app;
}

server {
    listen 127.0.0.1:8081;
    location = /basic_status { stub_status; allow 127.0.0.1; deny all; }
}
```

`stub_status` requires `--with-http_stub_status_module`. Default rate-limit rejection status is 503.

## WebSocket

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

location /ws/ {
    proxy_pass http://app;
    proxy_http_version 1.1;
    proxy_set_header Upgrade    $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
    proxy_set_header Host       $host;
    proxy_read_timeout 3600s;
    proxy_buffering off;
}
```

## Caching

```nginx
proxy_cache_path /var/cache/nginx/app levels=1:2 keys_zone=app_cache:20m
                 max_size=2g inactive=60m use_temp_path=off;

location /assets/ {
    proxy_cache app_cache;
    proxy_cache_key "$scheme$host$request_uri";
    proxy_cache_valid 200 10m;
    proxy_cache_use_stale error timeout updating;
    proxy_cache_background_update on;
    proxy_cache_lock on;
    add_header X-Cache-Status $upstream_cache_status;
    proxy_pass http://app;
}
```

Do not cache authenticated or `Set-Cookie` responses without a key and bypass policy that account for them.

## Validation

```bash
nginx -t          # syntax and referenced files
nginx -T          # effective config dump; diff before/after
nginx -s reload   # graceful
```

`nginx -t` does not prove routing works. Keep the previous config and know the rollback command.

## Common mistakes

- `add_header` in a `location` silently drops inherited headers.
- `proxy_pass` trailing slash changes the backend path.
- Appending `X-Forwarded-For` from the public edge.
- Trusting a private range that also contains clients.
- Status endpoint on a public listener.
- `proxy_buffering on` for WebSocket or SSE.
- Assuming an active health check exists in OSS.
- Reloading the wrong config file or the wrong instance.
