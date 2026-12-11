"""A cooperative cancellation token with synchronous callbacks."""

import threading

from .errors import OperationCancelled


class CancellationToken:
    """Lets one thread ask another to stop and run cleanup callbacks.

    Callbacks run in the thread that calls :meth:`cancel`, once. A callback
    registered after cancellation runs immediately.
    """

    def __init__(self):
        self._event = threading.Event()
        self._lock = threading.Lock()
        self._callbacks = []

    @property
    def cancelled(self):
        return self._event.is_set()

    def on_cancel(self, callback):
        with self._lock:
            run_now = self._event.is_set()
            if not run_now:
                self._callbacks.append(callback)
        if run_now:
            callback()

    def cancel(self):
        with self._lock:
            if self._event.is_set():
                return
            self._event.set()
            callbacks, self._callbacks = self._callbacks, []
        for callback in callbacks:
            try:
                callback()
            except Exception:
                # A cleanup callback must not break the cancelling thread.
                pass

    def raise_if_cancelled(self):
        if self.cancelled:
            raise OperationCancelled("operation cancelled")
