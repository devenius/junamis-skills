"""Run one call in a worker thread with a wall-clock deadline and cancellation."""

import itertools
import threading

from .cancellation import CancellationToken
from .errors import CallTimeout, OperationCancelled, ThreadLeakError


class TimeoutRunner:
    """Bounds a blocking call and cancels it instead of abandoning its thread.

    On deadline expiry the token is cancelled (which aborts the in-flight
    socket) and the worker is joined again. A worker still alive after the
    grace period is a leak and raises :class:`ThreadLeakError`.
    """

    def __init__(self, prefix="resilience-call", grace_seconds=2.0):
        self._prefix = prefix
        self._grace = grace_seconds
        self._counter = itertools.count(1)
        self._lock = threading.Lock()
        self._active = 0

    def active_workers(self):
        with self._lock:
            return self._active

    def run(self, fn, timeout, token=None):
        token = token or CancellationToken()
        name = "%s-%d" % (self._prefix, next(self._counter))
        box = {}

        def target():
            try:
                box["value"] = fn(token)
            except BaseException as exc:  # keep the worker outcome for the caller
                box["error"] = exc
            finally:
                with self._lock:
                    self._active -= 1

        with self._lock:
            self._active += 1
        worker = threading.Thread(target=target, name=name, daemon=True)
        worker.start()
        worker.join(timeout)
        if worker.is_alive():
            token.cancel()
            worker.join(self._grace)
        if worker.is_alive():
            raise ThreadLeakError("%s did not stop after cancellation" % name)
        if "error" in box:
            error = box["error"]
            if token.cancelled and isinstance(error, (OSError, OperationCancelled, TimeoutError)):
                raise CallTimeout("deadline expired; %s was cancelled" % name) from error
            raise error
        if token.cancelled:
            raise CallTimeout("deadline expired; %s was cancelled" % name)
        return box["value"]
