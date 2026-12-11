"""A flaky, loopback-only charge server used as the dependency under test."""

import json
import socket
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class _ChargeHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        pass

    def handle_one_request(self):
        try:
            super().handle_one_request()
        except (BrokenPipeError, ConnectionResetError):
            # The client aborted; there is nobody left to answer.
            self.close_connection = True

    def _send(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        key = self.headers.get("Idempotency-Key")
        server = self.server
        behavior = server.next_behavior()
        server.record_request(key, behavior)
        if behavior == "fail":
            self._send(503, {"error": "transient"})
            return
        if behavior == "reject":
            self._send(400, {"error": "invalid"})
            return
        if behavior == "stall":
            server.stall_release.wait(5.0)
            try:
                self._send(200, server.commit(key))
            except OSError:
                pass  # the client aborted the connection; nothing left to answer
            return
        result = server.commit(key)
        if behavior == "commit_then_drop":
            # The side effect is durable but the caller never sees the answer.
            self.close_connection = True
            try:
                self.connection.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            self.connection.close()
            return
        self._send(200, result)


class FlakyChargeServer(ThreadingHTTPServer):
    """Threaded HTTP server bound to 127.0.0.1 only.

    Scripted behaviors are consumed one per request: ``fail`` (503, no side
    effect), ``commit_then_drop`` (commit, then close without a response),
    ``stall`` (block until released) or ``ok`` (commit once per key and
    return the stored result).
    """

    daemon_threads = False  # server_close() joins handler threads
    allow_reuse_address = False

    def __init__(self):
        super().__init__(("127.0.0.1", 0), _ChargeHandler)
        assert self.server_address[0] == "127.0.0.1"
        self._lock = threading.Lock()
        self._script = []
        self._requests = []
        self._effects = {}
        self._next_charge = 1
        self.stall_release = threading.Event()
        self._thread = None

    @property
    def port(self):
        return self.server_address[1]

    @property
    def requests(self):
        with self._lock:
            return list(self._requests)

    def script(self, behaviors):
        with self._lock:
            self._script.extend(behaviors)

    def next_behavior(self):
        with self._lock:
            return self._script.pop(0) if self._script else "ok"

    def record_request(self, key, behavior):
        with self._lock:
            self._requests.append((key, behavior))

    def commit(self, key):
        """Apply the side effect at most once per idempotency key."""
        with self._lock:
            if key not in self._effects:
                self._effects[key] = {"charge_id": self._next_charge}
                self._next_charge += 1
            return dict(self._effects[key])

    def effect_count(self):
        with self._lock:
            return len(self._effects)

    def start(self):
        self._thread = threading.Thread(
            target=self.serve_forever, name="charge-server", daemon=True
        )
        self._thread.start()
        return self

    def stop(self):
        self.stall_release.set()
        self.shutdown()
        self.server_close()
        if self._thread is not None:
            self._thread.join(5.0)
            if self._thread.is_alive():
                raise RuntimeError("charge server thread did not stop")
