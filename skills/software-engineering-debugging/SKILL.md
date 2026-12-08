---
name: software-engineering-debugging
description: "Find the root cause of a defect by reproducing it, minimizing it, isolating the boundary, stating a falsifiable hypothesis, gathering evidence and fixing the cause with a failing-then-passing regression test. Use for crashes, wrong results, hangs, intermittent or production-only failures, performance regressions, and for handing a resolved incident to a postmortem."
license: MIT
metadata:
  author: junamis
  version: "1.0.0"
  family: software-engineering
  category: foundation
  kind: capability
---

# Software engineering: debugging

## Purpose and activation

Turn a vague failure report into a proven cause and a guarded fix. The output is a minimal reproducer, the discriminating evidence, the root cause, the smallest fix, and a regression test that fails before and passes after.

Activate when:

- Something fails and the cause is not already known.
- The failure is intermittent, environment-specific, load-dependent or only visible in production.
- A behavior regressed between two versions or commits.
- A hang, crash, wrong value, leak or latency spike needs diagnosis.
- An incident is resolved and needs a clear handoff to a postmortem.

## When not to use

- The cause is known and the change is ordinary: use `software-engineering-implementation` or the family workflow.
- The defect is a concurrency bug with shared state: start here to reproduce and isolate, then use `software-engineering-concurrency` for the synchronization model.
- A test strategy, coverage decision or new test level is the subject: `testing`.
- Measuring and optimizing a known hot path: `performance`.
- A live incident still needs command and communication: `reliability-incident-response`; this skill supports the technical investigation.
- Reviewing someone else's diff for defects: `software-engineering-code-review`.
- Vulnerability analysis or exploitation: `security-auditing`.

## Project discovery

Establish these before forming a hypothesis, and record what you found:

1. **Report**: expected behavior, actual behavior, first seen, frequency, impact, reporter, and exact steps or request.
2. **Version and build**: commit, tag, build number, runtime, dependency lockfile, and whether it is a release or a local build.
3. **Environment**: OS, container image, CPU architecture, configuration, feature flags, data set and external services. "Works on my machine" is an environment difference until proven otherwise.
4. **Reproduction assets**: failing input, account or tenant, seed, timing window, logs, trace IDs, crash dump and screenshots.
5. **Checks**: the project's test command, how to run one test, lint and type-check, and whether the failure already exists on the baseline.
6. **Change history**: recent commits, deployments and configuration changes around the first occurrence.
7. **Constraints**: can you attach a debugger, read production logs, or copy data? Never use production credentials or traffic in tests, and never read secret values to debug.

Read the error, the full stack trace, and the code path before speculating. Most "impossible" bugs are an unread error or a wrong assumption about the input.

## Workflow

1. **Reproduce reliably.** Run the exact failing path. If it passes, vary one factor at a time: input, environment, timing, data, concurrency, cache. A flake is not "no bug"; record its observed rate and keep every failing seed or capture. If it cannot be reproduced locally, move the investigation to where it happens, or use safe observability instead of guessing.
2. **Minimize the case.** Reduce input, config, steps and code until the smallest thing still fails. Delete one element at a time and re-test; keep the failure. A minimal case is the strongest tool you have.
3. **Isolate the boundary.** Split the system and test each side: which layer, which component, which data record, which commit. For history use `git bisect`; for layers use a known-good input at each interface; for data narrow to the one record.
4. **State a hypothesis and a discriminator.** Write it as "X causes the failure because Y; if so, Z should be observed and W should not." A hypothesis that predicts nothing is a guess.
5. **Gather evidence.** Prefer observation over reasoning: a debugger, a targeted log, a trace, a counter, a syscall trace or a profile. Change one variable per experiment and record the command and result. Distinguish correlation from cause.
6. **Update or discard.** If the prediction fails, the hypothesis is wrong; do not patch it to fit. Return to the model.
7. **Identify the root cause.** Ask why until the answer is a defect in code, data, configuration or design, not "it was slow". Separate the trigger (the input or event) from the latent fault (the missing check, the wrong assumption).
8. **Fix the cause, not the symptom.** Make the smallest change that addresses the root cause. If you must contain first in production, record the containment and schedule the cause.
9. **Write the regression test.** It must fail on the old code for the right reason and pass on the fix. Run it both ways when you can.
10. **Verify and report.** Re-run the original reproduction, the focused test and the relevant suite. Report the cause, evidence, fix, test, and what remains unverified.

Keep a running investigation log; it is the raw material for the fix and the postmortem:

```text
symptom:      expected vs actual, first seen, rate
repro:        exact command, input, environment, seed
experiments:  hypothesis -> change -> observation
ruled out:    what was tested and why it is not the cause
cause:        latent fault + trigger
fix:          files changed, behavior change
unverified:   what could not be tested and why
```

### Decision points

- **Reproduce versus instrument**: if you cannot reproduce, instrument the live path safely and wait for the next occurrence; do not "fix" blind.
- **Debugger versus logging**: a debugger for a local, controllable process; logs and traces for timing-sensitive or production paths.
- **Bisect versus reason**: bisect when history is the suspect; reason when the cause is in current logic. They can run in parallel.
- **Fix versus quarantine**: an unreliable test can be quarantined with its rate recorded, but the product bug behind it must stay open.
- **Root cause versus contributing factors**: report all factors; a single "root cause" often hides a systemic issue.

## Correctness, security and operations

- **Correctness**: the fix must address the cause and not merely suppress the symptom. Check the neighboring paths that share the cause.
- **Security**: debug output can contain tokens, personal data or internal topology. Redact before sharing. Debug ports and attach mechanisms grant code execution: bind localhost, use an SSH tunnel, never expose `--inspect` or `gdbserver` publicly, and close them afterwards. Core dumps and heap dumps are sensitive artifacts.
- **Production safety**: prefer read-only inspection, sampling and existing metrics. Any change to a live system (raising log level, attaching a profiler, enabling a flag) is a shared-state action: state the exact action, its cost and its rollback, and get approval where the project requires it.
- **Data**: reproduce on a copy or an anonymized subset. Do not pull production records into a local test without authorization.
- **Operations**: preserve evidence before restarting. Record the timeline. Keep the fix reversible and know the rollback.

## Failure modes and recovery

| Failure | Consequence | Recovery |
|---|---|---|
| Guessing without reproducing | Fixes the wrong thing | Stop; reproduce or instrument; state the uncertainty |
| Latching on to a plausible cause | Evidence is bent to fit | Write the discriminator first; discard if it fails |
| Confusing correlation with cause | Wrong fix, bug returns | Change one variable; check a control case |
| Debugging the symptom | Masks the defect | Ask why until the latent fault is named |
| Fixing several things at once | No idea which worked | Revert to one change; re-test each |
| Editing the test to pass | Loses the signal | Revert; treat the expectation change as a behavior decision |
| Attaching a debugger to production casually | Pause, outage, leaked data | Use a tunnel, a replica, or observability; get approval |
| Leaving verbose logging on | Cost, leak, noisy evidence | Revert the level; keep only the useful field |
| Losing the failing artifact | Cannot test the fix | Save input, seed, dump and logs before cleanup |
| "Cannot reproduce" closes the bug | It returns | Record the attempt matrix and what is needed to go further |
| Optimizing before measuring | Wrong bottleneck | Profile the actual hot path |

If blocked by unavailable access, data, a non-reproducible environment or a missing dependency, report `blocked`: what was tried, the exact gap, what evidence would unblock it, and any safe workaround. Never present an unverified theory as the cause.

## Verification and completion criteria

- **Original reproducer** no longer fails, using the same input and environment as before.
- **Regression test** fails on the pre-fix revision and passes on the fix; the command and both results are recorded.
- **Related suite** passes, or every failure is shown to predate the change with output.
- **Adjacent paths** that share the cause were checked or explicitly listed as not checked.
- **No diagnostic residue**: log levels, flags, breakpoints, attach ports and temporary files are removed or accounted for.
- **No unapproved production action** was taken.

Useful commands by stack, run only when the project provides them: the project's single-test invocation, `git bisect start`/`good`/`bad`/`run`, `python -m pdb`, `node --inspect-brk`, `gdb`, `dlv`, `strace -f`, `go tool pprof`, and `perf`. Confirm flags against the installed version; do not invent options.

Complete when the cause is stated with evidence, the minimal fix and its regression test are in place, and the report lists what was not verified. Do not claim a test, bisect or profile passed unless it ran and the output was seen.

## Related first-party skills

Load only what the task needs.

- `software-engineering` — parent workflow, baseline and reporting conventions.
- `software-engineering-concurrency` — once a race, hang or cancellation issue is isolated.
- `software-engineering-error-handling` — when the fix touches error types, retries or user-facing messages.
- `software-engineering-code-review` — to review the fix read-only before merge.
- `testing` and `testing-regression` where ready — for test design beyond the single regression.
- `git` — for history isolation, blame and safe recovery.
- `performance` and its children — when the symptom is latency or throughput.
- `observability-logging` where ready — for structured logs, traces and correlation IDs.
- `reliability-incident-response` where ready — for live command and the postmortem handoff.
- `security` and `security-secrets` where ready — for redaction and safe debug access.
- `linux` and `networking-diagnostics` — for process, syscall and network evidence.

## External recommendations

None. The catalog lists no external recommendation for this skill. Debugging depends on the project's own code, history, environment and observability, so the first-party workflow and the primary sources below are the fallback.

Recommendations are optional, disabled by default and never bundled. If one is later listed, name its exact ID and keep the first-party fallback.

## Sources

- *Effective Troubleshooting*, Chris Jones, Google SRE Book (2017), https://sre.google/sre-book/effective-troubleshooting/ — triage, examine, diagnose, test and treat; hypothesis-driven method.
- *Postmortem Culture: Learning from Failure*, John Lunney and Sue Lueder, Google SRE Book (2017), https://sre.google/sre-book/postmortem-culture/ — blameless postmortem triggers, review and handoff.
- *git-bisect(1)*, Git manual, current as of Git 2.56.0/2.56.1, https://git-scm.com/docs/git-bisect — binary search over history and `git bisect run`.
- *GDB User Manual*, GNU Project, https://sourceware.org/gdb/current/onlinedocs/gdb.html/ (documentation index last modified 2023-12-22) — breakpoints, inspection, attach and core dumps.
- *pdb — The Python Debugger*, Python 3.15.3 documentation, https://docs.python.org/3/library/pdb.html — breakpoints, post-mortem, attach by PID (3.14+).
- *strace(1)*, Linux manual page, https://man7.org/linux/man-pages/man1/strace.1.html — syscall and signal tracing, timestamps, filtering, `-p` attach.
- *Diagnostics*, Go documentation, https://go.dev/doc/diagnostics — pprof profiles, execution tracer, debuggers, runtime statistics.
- *Debugging Node.js*, Node.js Learn, https://nodejs.org/learn/getting-started/debugging — `--inspect`, inspector security and remote-debugging guidance.

All sources opened 2026-12-08. Versions are those shown by the page at that time; tool flags and defaults change, so confirm against the installed version.

## Reference map

| File | Load when |
|---|---|
| `references/method.md` | Working a hard case: reproduction matrix, minimization, hypothesis discipline and root-cause analysis |
| `references/patterns.md` | Choosing tools: bisect, logs and traces, debuggers, syscall tracing, profilers, flaky and production-only bugs |
| `references/failure-modes.md` | The investigation is stuck, misleading, or needs recovery and a postmortem handoff |
| `references/sources.md` | Checking which source supports a claim, or recording a new one with its version and date |
