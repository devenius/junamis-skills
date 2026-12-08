# Debugging failure modes and recovery

Use this reference when an investigation is stuck, has produced a misleading conclusion, or must be closed safely.

## Stuck investigations

| Sign | What it usually means | Next move |
|---|---|---|
| Cannot reproduce | Missing environment, data, timing or build | Build the reproduction matrix; instrument where it occurs |
| Reproduces only sometimes | Race, timing, cache, external dependency | Record the rate; fix a seed; add delays; run under a detector |
| Reproduces locally, not in production (or the reverse) | Environment or data difference | Compare versions, config, data, limits, timeouts |
| Debugger changes the result | Timing-sensitive (heisenbug) | Switch to logs, traces, counters or a stress harness |
| Every hypothesis fails | The model of the system is wrong | Re-read the code path; question the assumed input and version |
| Fix works but you cannot explain it | Coincidence or multiple changes | Revert, isolate, re-apply one change at a time |
| Evidence is contradictory | Stale build, wrong log source, clock skew | Verify the artifact hash, the log source and the timestamps |

## Reasoning traps

- **Latching on**: keeping a favorite cause after its prediction failed. Discard it explicitly.
- **Confirmation**: only running the test that would prove you right. Design the discriminator first.
- **Correlation as cause**: two signals moved together because a third thing changed.
- **Recent-change bias**: the last deploy is a good suspect, not a certain one.
- **Single root cause**: real incidents often have a trigger, a latent fault and a contributing process gap.
- **Symptom fix**: adding a null check where the real bug is a wrong state transition.
- **Survivorship**: looking only at the failing requests and not at similar ones that succeeded.
- **Narrative over data**: a plausible story outrunning the evidence.

## Misleading evidence

- Logs from a different version or instance; check build ID and host.
- Clock skew across machines; use monotonic timestamps for durations.
- Cached or sampled data that hides the failing request.
- Aggregated metrics that average away the tail; check percentiles and the distribution.
- A test that passes because it asserts too little, or fails because it shares state with another test.
- A debugger that serializes threads and hides the race.

## Security mistakes during debugging

- Exposing a debug port (`--inspect`, JDWP, `gdbserver`) on a public interface grants remote code execution. Bind localhost and tunnel.
- Attaching to a production process can pause it, change timing, or leak memory; get approval and know the rollback.
- Logs, heap dumps and core dumps can contain credentials, tokens and personal data. Redact, restrict access, and delete when done.
- Do not use production credentials or live traffic in a local test.
- Do not enable verbose logging of request bodies or headers without a redaction policy.

## Recovery after a bad investigation

If you changed a shared system or left it in an unknown state:

1. Stop making changes.
2. Record what was changed, when, where and why.
3. Restore the prior configuration or state; verify it.
4. Preserve the evidence you still need.
5. Tell the owner, and note the impact honestly.
6. Re-plan from a known state.

## Closing honestly

A debugging task can end in four states:

- **Fixed**: cause proven, fix in place, regression test fails before and passes after.
- **Mitigated**: impact contained, cause still open. Say so, and keep the bug.
- **Blocked**: cannot proceed without access, data, a decision or a dependency. Name the exact unblocker.
- **Inconclusive**: evidence gathered but no cause proven. Report what was ruled out and what to do on the next occurrence (what to capture, where).

Never close a bug as fixed because it stopped happening, because a retry passed, or because the fix "seems to work". A disappearance without an explanation is a new observation, not a resolution.

## Postmortem handoff checklist

- [ ] Timeline in one timezone, with source for each event.
- [ ] Impact: users, data, duration, SLO, financial or compliance if relevant.
- [ ] Trigger, latent fault, contributing factors.
- [ ] Evidence links: logs, traces, dumps, failing input, bisect result.
- [ ] Detection: how it was found, and how long that took.
- [ ] Response: what was tried, what worked, what made it worse.
- [ ] Fix and regression test, with command and result.
- [ ] Follow-ups with owner and priority: code, test, observability, process.
- [ ] What remains unknown.
- [ ] Blameless wording: system conditions, not individuals.
