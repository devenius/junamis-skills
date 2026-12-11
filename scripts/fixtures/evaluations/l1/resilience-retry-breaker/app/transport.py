"""HTTP transport for the fixture: loopback only, cancellable, no hidden retries."""

import http.client
import json
import socket

from .errors import OperationCancelled, PermanentError, RetryableError


class HttpTransport:
    """One POST /charge attempt carrying an idempotency key.

    Retrying is the client's decision, never the transport's. A cancellation
    token aborts a blocked read by shutting the socket down from the
    cancelling thread.
    """

    def __init__(self, host, port, events, socket_timeout=10.0):
        if host != "127.0.0.1":
            raise ValueError("the fixture may only talk to loopback")
        self.host = host
        self.port = port
        self.events = events
        self.socket_timeout = socket_timeout

    def __call__(self, idempotency_key, token):
        token.raise_if_cancelled()
        connection = http.client.HTTPConnection(
            self.host, self.port, timeout=self.socket_timeout
        )
        self.events.append(("send", idempotency_key))

        def abort():
            self.events.append(("cancel", idempotency_key))
            sock = connection.sock
            if sock is not None:
                try:
                    sock.shutdown(socket.SHUT_RDWR)
                except OSError:
                    pass

        token.on_cancel(abort)
        try:
            connection.request(
                "POST",
                "/charge",
                body=b"{}",
                headers={
                    "Idempotency-Key": idempotency_key,
                    "Content-Type": "application/json",
                },
            )
            response = connection.getresponse()
            payload = response.read()
            if response.status >= 500:
                raise RetryableError("dependency returned %d" % response.status)
            if response.status >= 400:
                raise PermanentError("dependency returned %d" % response.status)
            self.events.append(("response", response.status))
            return json.loads(payload)
        except (http.client.HTTPException, OSError) as exc:
            if token.cancelled:
                raise OperationCancelled("request aborted") from exc
            raise RetryableError("transport failure: %s" % exc) from exc
        finally:
            connection.close()
