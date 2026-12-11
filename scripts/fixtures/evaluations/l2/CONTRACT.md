# L2 task fixture contract (B2a)

This contract defines the layout and minimum content for the twelve task fixtures. B2b adds rubrics, acceptance scripts and calibration; B2a creates the workspaces and the private reference/broken overlays.

## 1. Layout

```
scripts/fixtures/evaluations/l2/
  tasks/<task-id>/            # answerer-visible workspace (copied verbatim)
    TASK.md                   # objective, context, constraints, deliverables
    PROVENANCE.md             # origin, synthetic-data statement, scan record
    setup.sh                  # optional; runs BEFORE the answerer, outside its sandbox
    ... starter project ...
  harness/<task-id>/          # never copied into the answerer workspace
    README.md                 # what the reference proves and what the broken variant breaks
    reference/                # overlay mirroring workspace paths
    broken/                   # overlay applied instead of reference
```

Precedence for a verification run: copy `tasks/<id>` to a disposable directory, then overlay either `harness/<id>/reference/` (reference run) or `harness/<id>/broken/` (broken run). B2b's acceptance scripts consume these overlays.

## 2. Workspace rules

- Synthetic only. Use `example.com`, `example.test`, `tenant-a`/`tenant-b`, `user@example.test`, clearly fake secrets such as `FAKE_NOT_A_SECRET`.
- No private application code, customer data, real credentials, real people, or copied external skill content.
- The starter must be coherent and runnable after its documented setup. It contains the realistic defect the task asks the answerer to fix, not a blank project.
- `TASK.md` states the objective, project context, initial state, technology requirements, constraints, required deliverables, applicable skill IDs and negative activation expectations. It does not reveal private acceptance checks or the reference solution.
- Keep each workspace under 40 files and 2,000 lines where practical. A focused fixture is better than a large fake app.
- No `TODO`, `TBD` or placeholder implementation in the starter. The defect is intentional and documented, not unfinished scaffolding.

## 3. Setup

`setup.sh` is optional. If present it must:

- run from the workspace root;
- use a frozen lockfile and `--ignore-scripts` where dependencies are installed;
- declare its network mode in the first lines (`# network: install-only` or `# network: none`);
- clean temporary state;
- be safe to run twice;
- complete in under 5 minutes on a modest host.

The harness runs setup before the answerer; the answerer runs with `network: none`.

## 4. Reference and broken overlays

- `reference/` contains the files that make the workspace satisfy the task. It may be a full implementation of the changed files.
- `broken/` contains a plausible but wrong implementation: it must build or parse, and must fail at least one meaningful behavioral check that the reference passes. It must not be an empty file, a syntax error, or a deletion of the whole feature.
- `harness/<id>/README.md` names the intended discriminator(s) in one short table: check, reference result, broken result.
- Overlays contain only files under the workspace root; no absolute paths, no symlinks.

## 5. Provenance

`PROVENANCE.md` records:

- task ID and title;
- author role and date;
- source: the planning package task card plus first-party skill IDs consulted (no external skill content);
- generator: how the fixture was produced (authored, scripted, or copied from a committed generator);
- synthetic-data statement;
- toolchain versions used to validate the starter, if any;
- secret scan: the exact command and result (for example `node scripts/check-secrets.mjs` → `secrets: ok`);
- PII statement: no real personal data; synthetic identifiers only;
- known limitations: what the fixture does not exercise.

## 6. Ownership

Each task directory pair (`tasks/<id>` and `harness/<id>`) has exactly one owner during B2a. Shared files (`README.md`, `CONTRACT.md`, `index/manifest.yaml`) are owned by the integration owner. No worker edits another worker's task directory or a shared file.

## 7. Completeness

A B2a fixture is complete when:

1. The workspace, reference overlay and broken overlay exist.
2. `TASK.md` and `PROVENANCE.md` are present.
3. The reference and broken variants differ in the intended way.
4. The secret scan is clean.
5. The manifest entry is valid.
6. The owner reports what was run and what was not.
