# Family selection

Load this when a request is broad, mixed, or ambiguous about which C++ concern it belongs to.

## Selection rules

1. **Discover first.** Standard, compiler, standard library, build system and target decide which advice is even possible.
2. **Load one child unless the evidence spans two.** The family exists to route, not to require everything.
3. **A shared symptom is not a shared cause.** "Crashes in release" can be memory (UB), performance (timing), or tooling (wrong flags or ABI).
4. **Name the owner of anything out of scope** instead of silently doing adjacent work.
5. **No transitive loading.** `cpp-memory` does not pull in `cpp-performance` merely because both are C++.

## Routing table

| Request signals | Primary skill | Why |
|---|---|---|
| Leak, double free, dangling reference, use-after-free, RAII design, smart-pointer choice, move-semantics bug, allocator, ASan/UBSan report, aliasing, overflow | `cpp-memory` | Owns object lifetime, ownership and undefined behaviour. |
| Slow build of the program itself is not the issue, but the running code is slow: hot profile, cache misses, poor layout, algorithmic choice, benchmark design, contention, false sharing, ABI cost | `cpp-performance` | Owns measurement and optimization of runtime behaviour. |
| CMake/Bazel/Meson structure, compiler or linker flags, missing symbol, ODR across targets, ABI flags, sanitizer wiring, clang-tidy/formatting, packaging, reproducible builds, slow compile time | `cpp-tooling` | Owns the build and analysis path from source to artifact. |
| Data race, deadlock, missed wakeup, broken memory ordering | `cpp-performance` for the C++ tuning; `software-engineering-concurrency` for general discipline | The C++ skill covers tools and atomics; the general skill covers reasoning. |
| Test design, fixture strategy, coverage shape, flaky integration topology | `testing`, `testing-unit`, `testing-integration` | Test strategy is a cross-domain concern. |
| CI pipeline, container image, deployment, rollout | `devops-*`, `docker`, `kubernetes` | Delivery, not language behaviour. |
| General refactor, code review, architecture decision that is not C++-specific | `software-engineering`, `software-engineering-code-review`, `software-architecture` | Hand off; do not invent a C++ cause. |
| Threat model, secrets, dependency provenance | `security`, `security-secrets`, `security-supply-chain` | Security is its own domain. |
| Production incident, rollback | `reliability-*` | Stabilise first. |

## Two-concern examples

- **"ASan reports a heap-use-after-free; the fix also makes the hot path slower."** Start with `cpp-memory` to establish the lifetime bug and a regression test, then `cpp-performance` to measure the cost of the fix. Do not optimize before the bug is fixed.
- **"The library links in debug but not release, and the CI image has a different Clang."** This is `cpp-tooling` (ABI, flags, toolchain). Only after the build is consistent does `cpp-performance` make sense.
- **"Templates compile slowly and the binary is large."** `cpp-tooling` for compile-time measurement and flags; `cpp-performance` for runtime trade-offs of any proposed erasure.

## Deactivation

Once the evidence resolves to one class, stop using the family and load the child. State the selected skill and the evidence that selected it.
