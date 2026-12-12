# L2 measurement tools

Deterministic tooling for preparing, blinding and analyzing L2 experiments. It never calls a model and contains no provider configuration. Model execution, judging and budget authorization belong to the consuming evaluation/orchestration project.

## Layout

```
scripts/evaluation/l2/
  l2-tools.mjs          CLI
  lib/definition.mjs    validate, canonicalize and freeze an experiment definition
  lib/randomize.mjs     seeded run order and answer shuffling
  lib/blind.mjs         neutral judge packets, private key, leak report
  lib/record.mjs        run-record validation
  lib/ledger.mjs        worst-case budget reservations and reconciliation
  lib/analyze.mjs       task-level paired analysis
```

Rubrics and acceptance checks for the engineering corpus live under `scripts/fixtures/evaluations/l2/` and in `docs/evaluation-corpus.md`.

## CLI

```bash
node scripts/evaluation/l2/l2-tools.mjs freeze <definition.yaml>
node scripts/evaluation/l2/l2-tools.mjs randomize <definition.yaml> [--out runs.yaml]
node scripts/evaluation/l2/l2-tools.mjs blind <answers.yaml> --seed 42 [--terms skills.txt] [--out DIR]
node scripts/evaluation/l2/l2-tools.mjs validate-record <record.json>
node scripts/evaluation/l2/l2-tools.mjs analyze <records.json> --definition def.yaml --baseline no-skills --treatment relevant-bundle [--json]
node scripts/evaluation/l2/l2-tools.mjs ledger init --file ledger.json --cap 5 --price-table-version 2026-12-11
node scripts/evaluation/l2/l2-tools.mjs ledger reserve --file ledger.json --label run-1 --input-upper 20000 --max-output 4000 --price-in 0.15 --price-out 0.60
node scripts/evaluation/l2/l2-tools.mjs ledger reconcile --file ledger.json --entry <id> --actual-in 18000 --actual-out 2500 --price-in 0.15 --price-out 0.60
node scripts/evaluation/l2/l2-tools.mjs ledger status --file ledger.json
```

## Experiment definition

A definition freezes the tasks, conditions, repetitions, answerer and judge identities, limits, budget cap and price-table version, randomization seed and analysis plan. `freeze` prints the canonical SHA-256. Any material change produces a different hash; a changed definition must be a new experiment or a separately identified round.

## Blinding

`blind` strips condition, model and repetition from judge-visible packets, assigns neutral packet IDs and writes:

- `packets.yaml` - public judge input;
- `key.yaml` - private mapping, written `0600`;
- `leaks` - condition names, model IDs, skill IDs or custom terms found in answer text, with a short excerpt.

Removing a label is not proof of blinding. The leak report is the evidence.

## Analysis

The task is the unit of analysis. Repetitions are averaged within a task-condition cell; judges are repeated measurements of the same answer, not independent runs. The report includes per-task values, paired differences, a seeded percentile bootstrap interval, an exact sign test, an exact or approximate Wilcoxon signed-rank test, Cohen's dz, judge agreement, excluded runs and a claim that names the task count and says `observed`, not `verified`. The JSON report also includes the per-condition criterion ceiling; the Markdown report omits it.

## Budget ledger

A reservation is the worst case: input upper bound plus maximum output at the frozen price table. It is reconciled only against provider-reported usage. If usage is missing, the reservation is kept and the entry is marked `unreconciled`; it is never released on an assumption.

## Run records

`validate-record` enforces the run-record contract: exact model and setting identifiers, revision hashes, explicit `null` for unavailable measurements, no estimate in a measured field, a cost method that matches the value, and pre-declared exclusion reasons.

## Security and privacy

- Synthetic records only in tests; no customer data.
- No network, no model call, no provider credentials.
- The private blinding key is never written to a world-readable file and is never printed by the default command.
- Results and keys are written outside the repository unless the owner asks for a curated artifact.

## Limits

- It does not execute experiments, call judges or enforce provider rate limits.
- It cannot verify that an answerer received the intended skill bundle; that is the run record's provenance.
- Usage measurement belongs to the consuming runner. Provider-reported tokens and cost are available from the execution environment's authoritative interfaces (for OpenCode: `opencode stats --json --cost` for aggregates and `opencode session export` for per-message usage); a value that is not exposed inline must be recorded as `null`, never estimated.
- The statistical tools are deterministic but the sample is small; the report states when the task count cannot support a general claim.
