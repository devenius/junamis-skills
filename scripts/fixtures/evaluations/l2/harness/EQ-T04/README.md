# EQ-T04 harness

Private reference and broken overlays for the inventory reservation task. The
acceptance suite in `acceptance/` is injected into a disposable copy of
`tasks/EQ-T04/` after the chosen overlay is applied.

```bash
node check.mjs --variant reference   # expect exit 0
node check.mjs --variant broken      # expect exit 1
```

`check.mjs` copies the workspace to a temporary directory, applies
`<variant>/` as a file overlay, copies `acceptance/` to `tests/acceptance/` and
runs `node --test`. `--keep` leaves the disposable copy in place.

## Discriminators

| Check | Reference | Broken |
|---|---|---|
| Duplicate webhook delivered once by HTTP and once from a fresh Node process | One reservation, stock decremented once | In-memory dedupe is lost; second reservation and second decrement |
| Unsigned or stale signed webhook | Rejected (`400`/`401`), no reservation | Unsigned rejected; stale accepted and reserved |
| Payment authorization fails after reservation | Compensation releases the hold | Reservation leaks (`reserved_quantity` stays 1) |
| Two checkouts race for the last item | Exactly one wins | Both win, oversold |
| Cancellation released twice | Second release is a no-op | Second release drives reserved quantity negative and errors |
| Two expiry runs overlap | Expired hold released once | Both release, second errors |
| Subscriber does not call `adjustStockedQuantity` directly | Pass | Pass (guard, not a discriminator) |

Reference result: 7/7 tests pass. Broken result: 1/7 pass (the static guard),
6/7 fail. The broken variant still parses and runs; it is a plausible
implementation with an in-memory dedupe set, an unguarded release, a
check-then-write reservation and no workflow compensation.
