# L2 task fixtures

Disposable, synthetic engineering workspaces for comparative model experiments. They are not production code and are never shipped to consumers.

## Layout

```
l2/
  CONTRACT.md          # mandatory rules for a task fixture
  manifest.yaml        # machine-readable index of the twelve tasks
  tasks/<task-id>/     # answerer-visible workspace
  harness/<task-id>/   # private reference and broken overlays
```

The answerer receives a copy of `tasks/<task-id>/` only. `harness/` contains the reference implementation and a deliberately broken variant used by the acceptance harness; it must never be copied into an answerer workspace.

## Running a task

B2b provides the rubrics and acceptance scripts. A verification run copies the workspace to a disposable directory and applies one overlay:

1. Copy `tasks/<id>/` to a temporary directory.
2. Run `setup.sh` there, outside the answerer sandbox, if present (install-only network).
3. Overlay `harness/<id>/reference/` for the reference run, or `harness/<id>/broken/` for the broken run.
4. Run the acceptance checks from the private harness with `network: none`.
5. Tear down containers, volumes and temporary directories.

## Rules

- Synthetic data only: `example.com`, `example.test`, `tenant-a`/`tenant-b`, clearly fake secrets.
- No private application code, customer data, real credentials or external skill content.
- Every fixture records its provenance and secret-scan result in `PROVENANCE.md`.
- Overlays contain only relative workspace paths.
- Fixtures are reviewed like code: a broken variant must be plausible and fail a meaningful check, not just be empty.

See `docs/evaluation.md` for the L0/L1/L2 separation and `docs/authoring.md` for skill authoring.
