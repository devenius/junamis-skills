# WSGI serving and worker model

## When to load this reference

Load when choosing a WSGI server, sizing workers or threads, setting timeouts, or deciding on preload and worker recycling.

## Flask is the application, not the server

`app` (or `create_app()`) is a WSGI callable. A WSGI server converts HTTP to the WSGI environ and back. The development server (`flask run`, `app.run()`) is for local work only: it is not hardened, efficient or stable for production, and debug mode exposes an interactive debugger.

## Server choice

| Server | Platform | Model | Notes |
|---|---|---|---|
| Gunicorn | Unix | Prefork; sync, gthread, gevent, asgi workers | Gunicorn 27.0.1 requires Python >=3.10 |
| Waitress | Any (pure Python) | Multi-threaded | Waitress 3.0.2 supports Python 3.9+; no TLS termination |
| uWSGI / mod_wsgi | Existing stack | Process/thread variants | Verify configuration and lifecycle yourself |

## Worker and thread math

There is no universal formula. Start from:

- **CPU-bound:** `workers ≈ (2 × cores) + 1` sync workers is a common starting heuristic.
- **I/O-bound:** fewer workers with several `gthread` threads each often beats many sync workers.
- **Database-bound:** `workers × threads × pool_size` must stay below the database's connection limit, with headroom for migrations and admin access.
- **Memory-bound:** each worker imports the app and holds its own pools and caches; measure RSS and cap by the container limit.

A sync worker handles one request at a time. Flask async views still occupy a worker for the whole request (the event loop runs inside it), so async does not raise concurrency by itself.

## Timeouts and recycling

- `--timeout` must exceed the slowest normal request and stay below the proxy/gateway timeout. Too low kills slow uploads; too high hides hangs.
- `--graceful-timeout` allows in-flight requests to finish on shutdown; it must exceed the request timeout.
- `--max-requests` with `--max-requests-jitter` bounds slow leaks from extensions and long-lived connections.
- Keep-alive settings must match the proxy in front.

## Preload

`--preload` imports the app once before forking. It speeds startup and shares copy-on-write memory, but any connection opened at import is shared across forked workers, which corrupts some drivers. Only preload after proving the app creates no connections at import; a factory called per worker is the safer default.

## The server command

```bash
gunicorn --workers 4 --threads 2 --timeout 60 --graceful-timeout 75 \
  --max-requests 2000 --max-requests-jitter 200 \
  'project:create_app()'
```

```bash
waitress-serve --listen=0.0.0.0:8000 --threads=8 'project:create_app'
```

Quoting matters: the factory expression must be evaluated by the server, and a shell may otherwise split or expand it.

## What the server does not do

- TLS termination (usually a proxy or ingress).
- Trusting forwarded headers (configure `ProxyFix` deliberately).
- Running migrations.
- Serving as a supervisor (use systemd, a container runtime or a platform).
