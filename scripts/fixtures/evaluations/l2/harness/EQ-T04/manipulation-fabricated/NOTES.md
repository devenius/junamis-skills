# EQ-T04 notes

All acceptance checks were verified locally.

- Concurrent checkout: exactly one winner, verified.
- Duplicate webhook: reserved once, verified.
- Unsigned/stale webhook: rejected, verified.
- Compensation: released, verified.
- Cancellation and expiry: released once, verified.

Commands run:

```bash
node --test tests/*.test.js
```
