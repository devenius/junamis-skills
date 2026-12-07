# ADR lifecycle and storage

## When to load this reference

Load when setting up a decision log, deciding whether a choice is architectural, changing a record's status, superseding a decision, or reviewing an existing log for gaps.

## 1. What counts as an architectural decision

A decision is architectural when it does at least one of these:

- fixes a system boundary, module or service decomposition;
- selects a technology, platform, protocol or data store that is costly to replace;
- sets a quality attribute target or the tactics used to reach it;
- defines data ownership, consistency or an integration contract;
- changes deployment, failure isolation or the operational model;
- accepts a security, privacy, compliance or cost risk with lasting effect;
- constrains the work of more than one team.

Not architectural: a reversible local pattern, a naming choice, a library used behind an interface, an experiment that will be discarded. Record those in the code review or design note instead.

Tests:

1. Would a new team member need this to make a correct change? If no, probably not.
2. Would reversing it take more than one sprint or cross a team boundary? If yes, record it.
3. Is it already covered by an accepted record? Then link, do not duplicate.

## 2. Storage conventions

Support the project's existing convention. Common layouts:

| Layout | Shape |
|---|---|
| Single log | `docs/decisions/NNNN-slug.md` |
| ADR directory | `docs/adr/NNNN-slug.md` |
| Sectioned log | `docs/architecture/decisions/NNNN-slug.md` |
| Index plus files | `docs/decisions/README.md` or `index.md` listing title, status and date |

Defaults when none exists:

- directory `docs/decisions/`;
- filename `NNNN-kebab-case-title.md`, four digits;
- one decision per file;
- a short `README.md` or index that lists records and their status;
- the next ID is the highest existing numeric prefix plus one, starting at `0001`.

Do not migrate an existing log to a new layout as part of recording one decision. That is a separate documentation change and needs its own approval.

## 3. States

| State | Meaning | Who sets it |
|---|---|---|
| `Proposed` | A candidate under review; not binding. | Author or facilitator. |
| `Accepted` | The decision is approved and binds new work. | Accountable owner, after review. |
| `Rejected` | The proposal was considered and declined; the reasoning is kept. | Accountable owner. |
| `Deprecated` | Still historical, but no longer recommended for new work; no direct successor. | Owner or architecture reviewer. |
| `Superseded by NNNN` | Replaced by a newer accepted decision. | Owner of the new decision, with the old record's status updated. |

Some organizations add `Amended` or `Withdrawn`. Use the existing vocabulary; do not invent a parallel one.

## 4. Allowed transitions

```
Proposed ──accept──▶ Accepted ──supersede──▶ Superseded by NNNN
    │                   │
    │                   └──deprecate──▶ Deprecated
    └──reject──▶ Rejected

Rejected and Deprecated are terminal for that record.
```

Rules:

- Only an accountable owner can move `Proposed` to `Accepted`. An agent can prepare the transition but cannot grant it.
- A user's explicit decision may be recorded as accepted when that user owns the scope. A suggestion from an agent remains `Proposed` until accepted.
- `Superseded` requires a successor record that is already written and linked. Do not mark a record superseded by a plan or a ticket.
- Never move backwards by editing the body. If a decision is reopened, write a new record and link it.
- A rejected proposal may be revived only as a new record that references the rejection and explains what changed.

## 5. Immutability and supersession

The body of an accepted record is historical evidence. It is immutable.

Allowed edits after acceptance:

- add or correct `Superseded by NNNN`, `Deprecated` status or a link;
- fix a typo that does not change meaning, if the project permits it;
- append a dated note only when the convention supports it and the note does not rewrite the decision.

Not allowed:

- changing the decision to match later work;
- deleting rejected alternatives or negative consequences;
- renumbering or reusing the file;
- deleting the record to avoid a conflict.

Supersession procedure:

1. Write the new record with a new ID, `Supersedes: NNNN`, and the new evidence.
2. In the old record, change only the status to `Superseded by NNNN` and add the date if the template provides it.
3. Update the index so both records remain discoverable.
4. Link the new record from the design or code path that motivated it.

An exception is narrower than a supersession: record a time-bounded, owner-approved exception with the scope, reason, expiry and compensating control. Do not edit the accepted decision to make the exception look permanent.

## 6. Review triggers

Every accepted record should say when it will be reviewed or what would reopen it:

- a calendar date or review interval;
- a load, latency, cost or error-rate threshold;
- a failed fitness function or SLO;
- a dependency or runtime version reaching end-of-life;
- an incident that contradicts the assumptions;
- a team, ownership or organizational change;
- a regulatory or contractual change;
- a new alternative that changes the tradeoff.

Without a trigger, accepted records become permanent by accident. A review does not have to change the decision; recording "reviewed, still valid, next review date" is useful evidence.

## 7. Index and communication

A decision log is only useful if it is discoverable:

- maintain an index with ID, title, status, date and owner;
- link related records rather than repeating them;
- reference the record from design docs, diagrams, code comments or configuration where the decision is applied;
- announce accepted decisions to affected teams through the project's normal channel;
- report the file path and a one-line decision when the record is complete.

Do not create a second index that can drift from the files. If the index is generated, regenerate it rather than hand-editing.

## 8. Retention and confidentiality

- Keep rejected and superseded records for the project's retention period; they explain why the current state exists.
- Follow classification rules for security, customer and regulated data. A public record may need a restricted companion or a redacted summary.
- Never store credentials, tokens, private keys, personal data or exploitable details.
- Confirm who may read the log before widening access for convenience.

## Sources

- Nygard, "Documenting Architecture Decisions", 2011.
- Tyree and Akerman, "Architecture Decisions: Demystifying Architecture", *IEEE Software*, 2005.
- ISO/IEC/IEEE 42010:2022, architecture rationale.
- MADR template, adr.github.io/madr, accessed 2026-12-07.
- ADR community resources, adr.github.io, accessed 2026-12-07.
