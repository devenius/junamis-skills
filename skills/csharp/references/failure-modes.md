# Failure modes

Symptoms that cross the family boundary, with the likely owner and a safe first move.

## Build and version

| Symptom | Likely cause | First move |
|---|---|---|
| `CS8xxx` errors for a feature that should exist | `LangVersion` or TFM is older than the feature | Check the TFM-to-language table; decide whether to raise the TFM |
| A package restores locally but not in CI | Private feed, credential or lock-file drift | Compare `NuGet.config` and `packages.lock.json`; remove machine-local sources |
| Two SDKs produce different output | `global.json` missing or `rollForward` too loose | Pin the SDK; rebuild with the pinned one |
| Build succeeds, publish fails | Trim or AOT analyzer found a dynamic dependency | Read the IL2xxx/IL3xxx warnings; fix or annotate the member |
| Warnings disappear after `<NoWarn>` | Suppression hid a real contract problem | Review each suppressed code; fix locally instead |

## Runtime and hosting

| Symptom | Likely cause | First move |
|---|---|---|
| `dotnet run` works, deployed app fails | Missing runtime, RID mismatch, trimmed member or missing content | Check `runtimeconfig.json`, base image and publish warnings |
| Startup exception resolving a service | Lifetime mismatch or missing registration | Enable scope validation; inspect the constructor graph |
| Configuration value ignored | Provider ordering or environment name | Print the provider order, not the secret value |
| Memory grows without a leak in code | Large-object-heap churn or unbounded cache | Measure with counters and a dump before changing code |
| Thread-pool starvation | Blocking on async work | Find `.Result`/`.Wait()`; make the path async |

## Language

| Symptom | Likely cause | First move |
|---|---|---|
| Null dereference despite nullable enabled | `!`, default structs, arrays of references, or an unannotated dependency | Trace the null-state; fix the contract or add a check |
| LINQ query executes more than expected | Deferred execution and multiple enumeration | Materialise once or restructure the pipeline |
| `async void` exception crashes the process | Fire-and-forget method | Return `Task`; only event handlers should be `async void` |
| `ValueTask` awaited twice | Consumed more than once | Convert with `AsTask()` or redesign the API |
| Captured loop variable | Closure over a loop variable in older code | Copy the value or use a newer language version |

## Performance

| Symptom | Likely cause | First move |
|---|---|---|
| High allocation rate | Boxing, string concatenation, closures, LINQ in a hot path | Take an allocation profile before editing |
| Long GC pauses | Large object heap, server GC on many processes, excessive promotion | Check GC mode and allocation profile together |
| Benchmark shows a win that does not reproduce | No warm-up, Debug build, noise, dead-code elimination | Use a release build, a proper harness and repeated runs |

## Reporting

When a failure cannot be reproduced or a tool is unavailable, report: the exact command attempted, the environment recorded, the observed output, and what was not verified. Never present a guess as a diagnosed cause, and never claim a build, test, publish or benchmark passed if it was not run.
