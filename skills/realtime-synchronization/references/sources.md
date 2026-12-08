# Sources

Dated register for `realtime-synchronization`. Checked 2026-12-08. The papers are stable; library behavior is not.

| Source | Version / status | URL | Used for | Checked |
|---|---|---|---|---|
| Shapiro, Preguiça, Baquero, Zawirski, Conflict-free Replicated Data Types | INRIA RR-7687 v2, 2011 (18 pp.) | https://inria.hal.science/inria-00609399 | Convergence, commutativity/associativity/idempotence, state vs operation-based CRDTs | 2026-12-08 |
| Ellis and Gibbs, Concurrency control in groupware systems | ACM SIGMOD Record 18(2), 1989 | https://doi.org/10.1145/66926.66963 | Operational transformation, dOPT, precedence vs convergence | 2026-12-08 |
| WHATWG HTML Standard, Server-sent events | Living Standard, last updated 2026-12-08 | https://html.spec.whatwg.org/multipage/server-sent-events.html | Last-Event-ID and resume semantics | 2026-12-08 |
| WHATWG WebSockets Standard | Living Standard, last updated 2026-11-12 | https://websockets.spec.whatwg.org/ | Message delivery and close semantics | 2026-12-08 |
| OWASP, WebSocket Security Cheat Sheet | Living page | https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html | Per-message authorization, session lifecycle | 2026-12-08 |
| OWASP WSTG, Testing WebSockets | Living guide | https://wstg.owasp.org/latest/15-Client-side/09-WebSockets/ | Replaying frames across accounts, authorization checks | 2026-12-08 |

## Caveats

- CRDT and OT are families of algorithms, not products. A library's guarantees depend on its exact data types and version; read its documentation and tests.
- Convergence does not imply that application invariants hold; those need server-side validation or a coordination mechanism.
- Presence and resume semantics are application design choices; the transport specifications only define delivery and the Last-Event-ID header.
- Wall-clock ordering is unsafe across machines; treat any timestamp-based merge as needing a tie-break.
