import os
import random
import socket
import sys
import threading
import time
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.backoff import Backoff
from app.breaker import BreakerState, CircuitBreaker
from app.client import ResilientClient
from app.errors import (
    CallTimeout,
    CircuitOpenError,
    PermanentError,
    RetryExhausted,
)
from app.server import FlakyChargeServer
from app.timeout import TimeoutRunner
from app.transport import HttpTransport


class FakeClock:
    """Injected clock: virtual time, no sleeping."""

    def __init__(self, start=100.0):
        self.now = start

    def __call__(self):
        return self.now

    def advance(self, seconds):
        self.now += seconds


class BackoffTest(unittest.TestCase):
    def test_delay_is_bounded_by_exponential_floor_and_cap(self):
        backoff = Backoff(base=0.1, cap=0.5, jitter_ratio=0.5, rng=random.Random(11))
        for retry_index in range(3):
            observed = {backoff.delay(retry_index) for _ in range(100)}
            for delay in observed:
                self.assertGreaterEqual(delay, 0.1 * 2 ** retry_index)
                self.assertLessEqual(delay, 0.5)
            self.assertGreater(len(observed), 1, "jitter must vary the delay")
        for _ in range(10):
            self.assertEqual(backoff.delay(3), 0.5)

    def test_jitter_is_seeded(self):
        first = Backoff(base=0.1, cap=0.5, rng=random.Random(5))
        second = Backoff(base=0.1, cap=0.5, rng=random.Random(5))
        self.assertEqual(
            [first.delay(n) for n in range(4)],
            [second.delay(n) for n in range(4)],
        )


class CircuitBreakerTest(unittest.TestCase):
    def test_closed_open_half_open_closed(self):
        clock = FakeClock()
        breaker = CircuitBreaker(
            failure_threshold=2, open_duration=5.0,
            half_open_max_probes=1, clock=clock,
        )
        self.assertEqual(breaker.state, BreakerState.CLOSED)
        breaker.record_failure()
        self.assertEqual(breaker.state, BreakerState.CLOSED, "one failure must not open")
        breaker.record_failure()
        self.assertEqual(breaker.state, BreakerState.OPEN)
        self.assertFalse(breaker.allow())
        clock.advance(4.9)
        self.assertFalse(breaker.allow(), "still inside the cool-down")
        clock.advance(0.2)
        self.assertTrue(breaker.allow())
        self.assertEqual(breaker.state, BreakerState.HALF_OPEN)
        self.assertFalse(breaker.allow(), "half-open allows only one probe")
        breaker.record_success()
        self.assertEqual(breaker.state, BreakerState.CLOSED)
        self.assertEqual(
            breaker.state_history, ["closed", "open", "half_open", "closed"]
        )

    def test_failed_half_open_probe_reopens(self):
        clock = FakeClock()
        breaker = CircuitBreaker(failure_threshold=2, open_duration=5.0, clock=clock)
        breaker.record_failure()
        breaker.record_failure()
        clock.advance(5.0)
        self.assertTrue(breaker.allow())
        self.assertEqual(breaker.state, BreakerState.HALF_OPEN)
        breaker.record_failure()
        self.assertEqual(breaker.state, BreakerState.OPEN)
        self.assertFalse(breaker.allow())


class LoopbackServerTest(unittest.TestCase):
    def setUp(self):
        self.server = FlakyChargeServer().start()
        self.events = []
        self.transport = HttpTransport(
            "127.0.0.1", self.server.port, self.events, socket_timeout=10.0
        )
        self.runner = TimeoutRunner()
        self.sleeps = []

    def tearDown(self):
        self.server.stop()
        self.assertEqual(self.runner.active_workers(), 0)
        leaked = [
            thread for thread in threading.enumerate()
            if thread.name.startswith("resilience-call") and thread.is_alive()
        ]
        self.assertEqual(leaked, [])

    def make_client(self, **overrides):
        options = dict(
            max_attempts=4,
            backoff=Backoff(
                base=0.1, cap=0.5, jitter_ratio=0.5, rng=random.Random(3)
            ),
            timeout=1.0,
            sleep=self.sleeps.append,
            runner=self.runner,
        )
        options.update(overrides)
        return ResilientClient(self.transport, **options)

    def assert_sleep_bounds(self, sleeps, base=0.1, cap=0.5):
        for retry_index, slept in enumerate(sleeps):
            self.assertGreaterEqual(slept, base * 2 ** retry_index)
            self.assertLessEqual(slept, cap)

    def test_retries_transient_failures_then_succeeds(self):
        self.server.script(["fail", "fail"])
        client = self.make_client()
        result = client.request("op-flaky")
        self.assertEqual(result, {"charge_id": 1})
        self.assertEqual(client.attempts, 3)
        self.assertLessEqual(client.attempts, client.max_attempts)
        self.assertEqual(self.server.effect_count(), 1)
        self.assertEqual(
            [key for key, _ in self.server.requests], ["op-flaky"] * 3
        )
        self.assertEqual(len(client.sleeps), 2)
        self.assert_sleep_bounds(client.sleeps)

    def test_committed_side_effect_is_not_duplicated_when_response_drops(self):
        self.server.script(["commit_then_drop"])
        client = self.make_client()
        result = client.request("op-drop")
        self.assertEqual(result, {"charge_id": 1})
        self.assertEqual(self.server.effect_count(), 1)
        self.assertEqual(
            [key for key, _ in self.server.requests], ["op-drop", "op-drop"]
        )
        self.assertEqual(client.attempts, 2)

    def test_attempts_are_bounded_when_dependency_keeps_failing(self):
        self.server.script(["fail"] * 10)
        client = self.make_client(max_attempts=4)
        with self.assertRaises(RetryExhausted):
            client.request("op-down")
        self.assertEqual(client.attempts, 4)
        self.assertEqual(len(self.server.requests), 4)
        self.assertEqual(len(client.sleeps), 3)
        self.assert_sleep_bounds(client.sleeps)

    def test_permanent_error_is_not_retried(self):
        self.server.script(["reject"])
        client = self.make_client()
        with self.assertRaises(PermanentError):
            client.request("op-bad")
        self.assertEqual(client.attempts, 1)
        self.assertEqual(client.sleeps, [])
        self.assertEqual(len(self.server.requests), 1)

    def test_open_breaker_rejects_without_calling_dependency(self):
        clock = FakeClock()
        breaker = CircuitBreaker(
            failure_threshold=2, open_duration=30.0, clock=clock
        )
        client = self.make_client(breaker=breaker, max_attempts=5)
        self.server.script(["fail", "fail"])
        with self.assertRaises(CircuitOpenError):
            client.request("op-breaker")
        self.assertEqual(client.attempts, 2)
        request_count = len(self.server.requests)
        self.assertEqual(request_count, 2)
        with self.assertRaises(CircuitOpenError):
            client.request("op-breaker-2")
        self.assertEqual(len(self.server.requests), request_count)
        clock.advance(30.0)
        result = client.request("op-breaker-3")
        self.assertEqual(result, {"charge_id": 1})
        self.assertEqual(breaker.state, BreakerState.CLOSED)

    def test_timeout_cancels_in_flight_call_and_leaves_no_thread(self):
        self.server.script(["stall"])
        client = self.make_client(max_attempts=1, timeout=0.15)
        started = time.monotonic()
        with self.assertRaises(RetryExhausted) as caught:
            client.request("op-timeout")
        elapsed = time.monotonic() - started
        self.assertIsInstance(caught.exception.__cause__, CallTimeout)
        self.assertLess(elapsed, 5.0)
        self.assertGreaterEqual(elapsed, 0.1)
        self.assertIn(("cancel", "op-timeout"), self.events)
        self.assertEqual(self.runner.active_workers(), 0)


if __name__ == "__main__":
    unittest.main()
