"""Minimal JSON-over-HTTP server for the tenant-scoped task API."""

import argparse
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

from . import service, validation
from .db import init_db
from .errors import ApiError
from .security import TokenError

MAX_BODY_BYTES = 64 * 1024
JSON_CONTENT_TYPE = "application/json"


class _ThreadingHTTPServer(ThreadingHTTPServer):
    """Thread per connection with a backlog large enough for bursty clients."""

    daemon_threads = True
    request_queue_size = 128


class TaskApiServer:
    """Owns the listening socket, the serving thread and the SQLite file."""

    def __init__(self, db_path, *, secret=None, token_ttl=3600, port=0):
        self.db_path = str(db_path)
        self.secret = os.urandom(32) if secret is None else secret
        self.token_ttl = token_ttl
        self._requested_port = port
        self._httpd = None
        self._thread = None

    def start(self):
        init_db(self.db_path)
        self._httpd = _ThreadingHTTPServer(
            ("127.0.0.1", self._requested_port), _make_handler(self)
        )
        self._thread = threading.Thread(
            target=self._httpd.serve_forever, name="task-api-server", daemon=True
        )
        self._thread.start()
        return self

    @property
    def host(self):
        return self._httpd.server_address[0]

    @property
    def port(self):
        return self._httpd.server_address[1]

    @property
    def base_url(self):
        return f"http://{self.host}:{self.port}"

    def wait(self):
        if self._thread is not None:
            self._thread.join()

    def stop(self):
        """Stop accepting, close the socket and join the server thread."""
        if self._httpd is not None:
            self._httpd.shutdown()
            self._httpd.server_close()
            self._httpd = None
        if self._thread is not None:
            self._thread.join(timeout=5)
            if self._thread.is_alive():
                raise RuntimeError("server thread did not stop")
            self._thread = None

    def __enter__(self):
        return self.start()

    def __exit__(self, *exc_info):
        self.stop()


def _task_id(segment):
    if not segment.isdigit() or int(segment) <= 0:
        # The same answer as a missing task: a bad id must not disclose anything.
        raise ApiError(404, "not_found", "task not found")
    return int(segment)


def _make_handler(app):
    class Handler(BaseHTTPRequestHandler):
        server_version = "TenantTaskApi/1.0"
        sys_version = ""

        def log_request(self, code="-", size="-"):
            # Value-free request line: no headers, query values or bodies.
            sys.stderr.write(f"{self.command} {urlsplit(self.path).path} -> {code}\n")

        def log_error(self, format, *args):
            pass

        def do_GET(self):
            self._dispatch("GET")

        def do_POST(self):
            self._dispatch("POST")

        def do_PATCH(self):
            self._dispatch("PATCH")

        def do_DELETE(self):
            self._dispatch("DELETE")

        def do_PUT(self):
            self._dispatch("PUT")

        def _dispatch(self, method):
            try:
                self._route(method)
            except ApiError as exc:
                headers = {}
                if exc.status == 401:
                    headers["WWW-Authenticate"] = "Bearer"
                if exc.status == 405:
                    headers["Allow"] = "GET, POST, PATCH, DELETE"
                self._send(exc.status, exc.as_body(), headers)
            except Exception as exc:  # noqa: BLE001 - never leak internals to a client
                sys.stderr.write(
                    f"internal error on {method} {urlsplit(self.path).path}: {type(exc).__name__}\n"
                )
                self._send(
                    500,
                    {"error": {"code": "internal_error", "message": "internal server error"}},
                )

        def _route(self, method):
            parts = [part for part in urlsplit(self.path).path.split("/") if part]

            if parts == ["auth", "register"]:
                if method != "POST":
                    raise _method_not_allowed()
                fields = validation.register_payload(self._read_json())
                return self._send(201, service.register(app.db_path, **fields))

            if parts == ["auth", "login"]:
                if method != "POST":
                    raise _method_not_allowed()
                fields = validation.login_payload(self._read_json())
                result = service.login(
                    app.db_path, app.secret, ttl_seconds=app.token_ttl, **fields
                )
                return self._send(200, result)

            if parts and parts[0] == "tasks":
                principal = self._principal()
                if len(parts) == 1:
                    if method == "GET":
                        status = validation.list_query(urlsplit(self.path).query)
                        items = service.list_tasks(app.db_path, principal, status=status)
                        return self._send(200, {"items": items, "count": len(items)})
                    if method == "POST":
                        fields = validation.task_create_payload(self._read_json())
                        task = service.create_task(app.db_path, principal, **fields)
                        return self._send(201, task, {"Location": f"/tasks/{task['id']}"})
                elif len(parts) == 2:
                    task_id = _task_id(parts[1])
                    if method == "GET":
                        task = service.get_task(app.db_path, principal, task_id)
                        return self._send(200, task)
                    if method == "PATCH":
                        changes = validation.task_patch_payload(self._read_json())
                        task = service.update_task(app.db_path, principal, task_id, changes)
                        return self._send(200, task)
                    if method == "DELETE":
                        service.delete_task(app.db_path, principal, task_id)
                        return self._send(204)
                raise _method_not_allowed()

            raise ApiError(404, "not_found", "resource not found")

        def _principal(self):
            scheme, _, token = self.headers.get("Authorization", "").partition(" ")
            token = token.strip()
            if scheme.lower() != "bearer" or not token:
                raise ApiError(401, "unauthorized", "missing bearer token")
            try:
                return service.authenticate(app.db_path, app.secret, token)
            except TokenError:
                raise ApiError(401, "unauthorized", "invalid or expired token") from None

        def _read_json(self):
            length_header = self.headers.get("Content-Length")
            if length_header is None:
                raise ApiError(400, "invalid_request", "Content-Length is required")
            try:
                length = int(length_header)
            except ValueError:
                raise ApiError(400, "invalid_request", "Content-Length must be an integer") from None
            if length <= 0:
                raise ApiError(400, "invalid_request", "request body is required")
            if length > MAX_BODY_BYTES:
                raise ApiError(413, "payload_too_large", "request body is too large")
            media_type = self.headers.get("Content-Type", "").split(";", 1)[0].strip().lower()
            if media_type != JSON_CONTENT_TYPE:
                raise ApiError(415, "unsupported_media_type", "Content-Type must be application/json")
            raw = self.rfile.read(length)
            try:
                return json.loads(raw.decode("utf-8"))
            except (UnicodeDecodeError, json.JSONDecodeError):
                raise ApiError(400, "invalid_json", "request body must be valid JSON") from None

        def _send(self, status, payload=None, headers=None):
            body = b"" if payload is None else json.dumps(payload, sort_keys=True).encode("utf-8")
            self.send_response(status)
            if payload is not None:
                self.send_header("Content-Type", "application/json; charset=utf-8")
            if status != 204:
                self.send_header("Content-Length", str(len(body)))
            self.send_header("X-Content-Type-Options", "nosniff")
            for name, value in (headers or {}).items():
                self.send_header(name, value)
            self.end_headers()
            if body:
                self.wfile.write(body)

    return Handler


def _method_not_allowed():
    return ApiError(405, "method_not_allowed", "method not allowed")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Run the tenant-scoped task API on 127.0.0.1.")
    parser.add_argument("--db", default=os.environ.get("TENANT_TASK_API_DB", "app.db"))
    parser.add_argument("--port", type=int, default=0, help="0 selects an ephemeral port")
    args = parser.parse_args(argv)
    server = TaskApiServer(args.db, port=args.port).start()
    print(f"listening on {server.base_url}", flush=True)
    try:
        server.wait()
    except KeyboardInterrupt:
        pass
    finally:
        server.stop()


if __name__ == "__main__":
    main()
