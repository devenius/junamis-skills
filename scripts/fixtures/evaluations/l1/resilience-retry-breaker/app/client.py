"""A bounded retry client: idempotency key, deadline, backoff and breaker."""

import time

from .backoff import Backoff
from .cancellation import CancellationToken
from .errors import (
    CallTimeout,
    CircuitOpenError,
    PermanentError,
    RetryableError,
    RetryExhausted,
)
from .timeout import TimeoutRunner


class ResilientClient:
    """Retries one keyed write within an attempt, time and breaker budget.

    Every attempt reuses the same idempotency key, so a retry after an
    ambiguous outcome (committed write, lost response) is safe. Retries only
    happen for transient failures and timeouts; a permanent error surfaces
    immediately and does not count against the breaker.
    """

    def __init__(self, transport, max_attempts=4, backoff=None, breaker=None,
                 timeout=1.0, sleep=time.sleep, runner=None):
        if max_attempts < 1:
            raise ValueError("max_attempts must be >= 1")
        if timeout <= 0:
            raise ValueError("timeout must be positive")
        self.transport = transport
        self.max_attempts = max_attempts
        self.backoff = backoff or Backoff(base=0.05, cap=0.5)
        self.breaker = breaker
        self.timeout = timeout
        self.sleep = sleep
        self.runner = runner or TimeoutRunner()
        self.attempts = 0
        self.sleeps = []

    def request(self, idempotency_key):
        if not idempotency_key:
            raise ValueError("an idempotency key is required for a retried write")
        self.attempts = 0
        self.sleeps = []
        last_error = None
        for attempt in range(1, self.max_attempts + 1):
            if self.breaker is not None and not self.breaker.allow():
                raise CircuitOpenError("circuit breaker is not accepting calls")
            self.attempts += 1
            token = CancellationToken()
            try:
                result = self.runner.run(
                    lambda tok: self.transport(idempotency_key, tok),
                    self.timeout,
                    token,
                )
            except (RetryableError, CallTimeout) as exc:
                last_error = exc
                if self.breaker is not None:
                    self.breaker.record_failure()
                if attempt == self.max_attempts:
                    break
                delay = self.backoff.delay(attempt - 1)
                self.sleeps.append(delay)
                self.sleep(delay)
            except PermanentError:
                raise
            else:
                if self.breaker is not None:
                    self.breaker.record_success()
                return result
        raise RetryExhausted(
            "attempts exhausted after %d attempt(s)" % self.attempts
        ) from last_error
