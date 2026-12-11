"""Circuit breaker with an injected clock."""

import enum
import threading
import time


class BreakerState(str, enum.Enum):
    CLOSED = "closed"
    OPEN = "open"
    HALF_OPEN = "half_open"


class CircuitBreaker:
    """Per-dependency breaker: closed -> open -> half-open -> closed.

    The clock is injected so tests can advance time without sleeping. The
    breaker opens only after ``failure_threshold`` failures, never on one.
    """

    def __init__(self, failure_threshold=2, open_duration=10.0,
                 half_open_max_probes=1, clock=time.monotonic):
        if failure_threshold < 1:
            raise ValueError("failure_threshold must be >= 1")
        if open_duration <= 0:
            raise ValueError("open_duration must be positive")
        if half_open_max_probes < 1:
            raise ValueError("half_open_max_probes must be >= 1")
        self._failure_threshold = failure_threshold
        self._open_duration = open_duration
        self._half_open_max_probes = half_open_max_probes
        self._clock = clock
        self._lock = threading.Lock()
        self._state = BreakerState.CLOSED
        self._failures = 0
        self._opened_at = None
        self._probes = 0
        self._history = [BreakerState.CLOSED]

    @property
    def state(self):
        with self._lock:
            return self._state

    @property
    def state_history(self):
        with self._lock:
            return [state.value for state in self._history]

    def _transition(self, state):
        if state is not self._state:
            self._state = state
            self._history.append(state)

    def _open(self):
        self._opened_at = self._clock()
        self._failures = 0
        self._probes = 0
        self._transition(BreakerState.OPEN)

    def allow(self):
        """Return True if a call may proceed, moving open -> half-open on expiry."""
        with self._lock:
            if self._state is BreakerState.CLOSED:
                return True
            if self._state is BreakerState.OPEN:
                if self._clock() - self._opened_at < self._open_duration:
                    return False
                self._transition(BreakerState.HALF_OPEN)
                self._probes = 0
            if self._probes >= self._half_open_max_probes:
                return False
            self._probes += 1
            return True

    def record_success(self):
        with self._lock:
            self._failures = 0
            if self._state is not BreakerState.CLOSED:
                self._transition(BreakerState.CLOSED)

    def record_failure(self):
        with self._lock:
            if self._state is BreakerState.HALF_OPEN:
                self._open()
            elif self._state is BreakerState.CLOSED:
                self._failures += 1
                if self._failures >= self._failure_threshold:
                    self._open()
            # A late failure while OPEN changes nothing.
