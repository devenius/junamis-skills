---
title: Agent communication (CACC)
status: active
owner: maintainer
updated: 2026-12-06
---

# Agent communication (CACC)

## Purpose

Operate the local agent coordination channel: initialize it, run a feature group, deliver targeted messages, record decisions, and close an assignment without waking agents unnecessarily.

The contract is `docs/specs/cacc.md`. The CLI is `junamis-comm`.

## Trigger

- The orchestrator dispatches more than one agent against a shared feature.
- An agent must warn peers about a contract, schema, or resource change.
- The owner needs a decision, blocker, or milestone reported.

## Preconditions

- `junamis-comm` is installed, or run `npx --yes --package @devenius/junamis-skills junamis-comm ...`.
- The project has a writable `<main-checkout>/.junamis/` or `JUN_COMM_ROOT` is set.
- The orchestrator holds the project's orchestrator credential; agents hold instance credentials created by `agent dispatch`.

## Steps

1. **Initialize once per project.**

   ```bash
   junamis-comm init
   ```

   This creates `project.json`, the database, the orchestrator credential, `owner.md`, and `handoff.md`. It never overwrites owner content.

2. **Create a group with only the agents that are needed.**

   ```bash
   junamis-comm group create --name checkout --members backend-01,frontend-01,testing-01
   ```

   Creation activates nobody.

3. **Dispatch an assignment before expecting live notification.**

   ```bash
   junamis-comm agent dispatch --agent frontend-01 --assignment T-001 --group checkout
   ```

   The output names the instance and its credential file. Set `JUN_COMM_INSTANCE` for the sub-agent session.

4. **Send targeted messages.**

   ```bash
   junamis-comm send --group checkout --to frontend-01,testing-01 \
     --type warning --priority high \
     --message "The checkout response contract is changing."
   ```

   The orchestrator copy is automatic. An offline recipient keeps a durable deferred delivery and gets no marker.

5. **Check the agent inbox at checkpoints.**

   ```bash
   junamis-comm inbox --json
   junamis-comm ack <message-id>
   ```

   Acknowledgment is not a reply. Reply with `junamis-comm reply`.

6. **Propose and approve a material decision.**

   ```bash
   junamis-comm propose --group checkout --subject "Adopt contract revision 2" --responders frontend-01
   junamis-comm approve --decision <id> --revision 1
   ```

7. **Claim shared resources before disruptive work.**

   ```bash
   junamis-comm claim --resource src/api/checkout --mode exclusive --purpose "contract change"
   junamis-comm release --claim <id>
   ```

8. **Read owner requests and publish the handoff.**

   ```bash
   junamis-comm owner check --ingest
   junamis-comm handoff publish
   ```

   `owner.md` is never rewritten by the orchestrator. Outcomes are recorded in the database and published to `handoff.md`.

9. **Finish an assignment.**

   ```bash
   junamis-comm agent finish --assignment T-001 --outcome completed --json
   ```

   When nothing else is active, the instance goes offline and its markers are removed.

## Verification

```bash
node --test test/comm-*.test.js
junamis-comm status --json
```

A targeted working agent has exactly one marker; an offline recipient has a deferred delivery and no marker; the journal has one line per message.

## Rollback

The communication root is disposable coordination data, outside Git.

1. Stop dispatching agents.
2. Remove the communication root (`<comm-root>`), or set `JUN_COMM_ROOT` to a fresh directory.
3. Re-run `junamis-comm init`.

Message history is not part of the repository and is not needed to build or test the project. If owner text matters, copy `owner.md` before removal.

## Notes and limitations

- Claims are advisory unless the write layer enforces them.
- Non-sandbox agents under one OS identity can read each other's files; file modes are not a security boundary there.
- Live notification does not interrupt a running model call and never starts one.
- Provider-native real-time hooks are not simulated; messages become available at the next explicit CLI or bootstrap checkpoint.
