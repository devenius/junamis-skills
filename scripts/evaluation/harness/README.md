# L2 acceptance harness

Deterministic, model-free execution of the L2 task acceptance checks. It copies a task workspace to a disposable directory, applies a private overlay, runs the task's check module and reports each check ID as `pass`, `fail`, `unavailable`, `timeout` or `infrastructure-error`.

## Usage

```bash
node scripts/evaluation/harness/l2-harness.mjs --list
node scripts/evaluation/harness/l2-harness.mjs --task EQ-T12 --variant reference --expect pass
node scripts/evaluation/harness/l2-harness.mjs --task EQ-T12 --variant broken --expect fail
node scripts/evaluation/harness/l2-harness.mjs --task EQ-T02 --check T02-IDEMP --variant reference --json
```

Options: `--task` (repeatable), `--check` (repeatable), `--variant NAME`, `--expect pass|fail`, `--no-setup`, `--keep`, `--json`, `--list`. Any named overlay under `harness/<task>/` can be selected; the corpus ships `reference`, `broken` and `starter`, and qualification records add further variants.

Exit codes: `0` success, `1` the `--expect` outcome was not met, `2` an infrastructure problem (setup failure, timeout, unimplemented check, thrown error).

Results and logs are written outside the repository under `$TMPDIR/junamis-l2-harness-runs/<timestamp>/<task>/` (`TMPDIR` defaults to `/tmp`; override the base with `JUNAMIS_L2_RUNS`). The disposable project is removed unless `--keep` is used. Run directories are retained as evidence; prune them when they are no longer needed, or point `JUNAMIS_L2_RUNS` at a filesystem with enough space. A full `/tmp` during check execution surfaces as an `infrastructure-error`, never as a pass. A failure before the run directory or workspace copy exists aborts the invocation with a non-zero exit.

## Check module API

Each `checks/EQ-Txx.mjs` exports a `checks` object keyed by the exact check ID from the task rubric:

```js
import { fail, pass, unavailable } from '../lib.mjs';

export const checks = {
  'T12-SYNTAX': {
    requires: ['bash'],
    timeoutMs: 60000,
    async run(ctx) {
      const result = await ctx.exec('bash', ['-n', 'scripts/diagnose.sh', 'scripts/remediate.sh']);
      return result.code === 0 ? pass('scripts parse') : fail(result.stderr);
    }
  }
};
```

A check returns `pass(detail)`, `fail(detail)` or `unavailable(detail)`. Throwing produces `infrastructure-error`; exceeding the timeout produces `timeout`. A missing `requires` command produces `unavailable`. `postgresql` and `redis` requirements resolve to Docker availability because the fixtures provide those services through containers.

## Context

`ctx` provides: `exec(command, args, options)`, `sh(script, options)`, `docker(args, options)`, `compose(args, options)`, `onCleanup(fn)`, `read(rel)`, `exists(rel)`, `hash(rel)`, `dir`, `logDir`, `projectName`, `env`, `timeoutMs`.

- `compose` prefixes a unique `-p` project name. Register `ctx.onCleanup(() => ctx.compose(['down', '-v', '--remove-orphans']))` whenever a check starts services.
- `exec`/`sh`/`compose` run in their own process group with a hard timeout and are killed on expiry.
- The environment is an allowlist (`PATH`, `LANG`, `LC_ALL`, `CI`, private `HOME`/`TMPDIR`). Host credentials are not inherited.

## Rules

- No model or network calls. Docker is used only where a task requires it.
- A check must be meaningful: it fails the broken overlay and passes the reference twice.
- A check that cannot run on the host returns `unavailable` with the exact reason; it never returns `pass`.
- Checks never modify the repository, the planning package or another task's directory.
- Each task check module has exactly one owner.
- Acceptance IDs and severities come from `scripts/fixtures/evaluations/l2/rubrics/EQ-Txx.yaml`.
