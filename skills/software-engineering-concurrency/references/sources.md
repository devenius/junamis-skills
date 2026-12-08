# Sources

All sources were opened and checked on 2026-12-08. Documentation is living text: record the version you actually tested against, and re-check before relying on a specific API.

| Source | Version / date | Covers | URL |
|---|---|---|---|
| The Go Memory Model | Version of June 6, 2022 | Happens-before, data races, DRF-SC, synchronization rules | https://go.dev/ref/mem |
| Go Concurrency Patterns: Pipelines and cancellation | 13 March 2014 | Bounded work, explicit cancellation, goroutine leaks | https://go.dev/blog/pipelines |
| Data Race Detector | Current page, opened 2026-12-08 | `-race` usage, typical races, runtime overhead | https://go.dev/doc/articles/race_detector |
| Coroutines and tasks (Python) | Python 3.15.3 documentation | Cancellation, `TaskGroup`, `asyncio.timeout`, shielding | https://docs.python.org/3/library/asyncio-task.html |
| Backpressuring in Streams (Node.js) | Node.js Learn, current page, opened 2026-12-08 | `write()` return value, `drain`, bounded buffering, `pipeline` | https://nodejs.org/learn/modules/backpressuring-in-streams |
| Package java.util.concurrent | Java SE 21 & JDK 21 API | Executors, blocking queues, synchronizers, happens-before guarantees | https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html |
| Jepsen Analyses | Index current through ParticleDB 1.1.4 (2026-10-31), opened 2026-12-08 | Generative testing under network faults, model checking of histories | https://jepsen.io/analyses |

## Version caveats

- Go: memory-model guarantees are stable, but specific package APIs change between releases. Confirm the toolchain version from `go.mod` or the CI image.
- Python: `TaskGroup` and `asyncio.timeout` are 3.11+; `TaskGroup.cancel()` is 3.15; cancellation-count behavior changed in 3.13. Confirm the project's Python version.
- Node.js: stream internals and the iterable-stream APIs differ across major versions. Confirm the runtime from the manifest or CI image.
- Java: `StructuredTaskScope` is preview in Java 21; do not present preview APIs as stable. Confirm the JDK version.
- Jepsen analyses test specific systems and versions; a finding is evidence about that version, not a general law.

## Not used as sources

Marketing pages, benchmark claims without a method, and AI-generated summaries were not treated as evidence. External skill content is never bundled; no external skill was used for this document.
