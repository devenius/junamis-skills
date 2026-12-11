"""Error types shared by the resilience fixture."""


class ResilienceError(Exception):
    """Base class for the fixture's resilience errors."""


class RetryableError(ResilienceError):
    """A transient failure that may be retried safely."""


class PermanentError(ResilienceError):
    """A failure that must not be retried."""


class RetryExhausted(ResilienceError):
    """Every allowed attempt failed."""


class CircuitOpenError(ResilienceError):
    """The circuit breaker rejected the call before it reached the dependency."""


class CallTimeout(ResilienceError):
    """The wall-clock deadline expired and the in-flight call was cancelled."""


class OperationCancelled(ResilienceError):
    """The in-flight operation observed a cancellation token."""


class ThreadLeakError(ResilienceError):
    """A timed-out call did not stop within the cancellation grace period."""
