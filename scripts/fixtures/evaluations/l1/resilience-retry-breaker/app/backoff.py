"""Capped exponential backoff with bounded additive jitter."""

import random


class Backoff:
    """delay(n) = min(cap, base * 2**n + U(0, jitter_ratio * base * 2**n)).

    ``n`` is the retry index: 0 for the first retry after attempt 1. The
    jitter only ever adds delay, never subtracts it, so every delay stays in
    ``[base * 2**n, cap]`` while ``base * 2**n <= cap``. Once the exponential
    value reaches the cap the delay is exactly the cap.
    """

    def __init__(self, base, cap, jitter_ratio=0.5, rng=None):
        if base <= 0:
            raise ValueError("base must be positive")
        if cap < base:
            raise ValueError("cap must be >= base")
        if not 0 <= jitter_ratio < 1:
            raise ValueError("jitter_ratio must be in [0, 1)")
        self.base = float(base)
        self.cap = float(cap)
        self.jitter_ratio = float(jitter_ratio)
        self._rng = rng or random.Random()

    def nominal(self, retry_index):
        return min(self.cap, self.base * (2 ** retry_index))

    def delay(self, retry_index):
        exponential = self.base * (2 ** retry_index)
        if exponential >= self.cap:
            return self.cap
        jitter = self._rng.uniform(0.0, self.jitter_ratio * exponential)
        return min(self.cap, exponential + jitter)
