# Code generation with build_runner

`build_runner` coordinates *builders* that read input files and write generated files. Common uses: JSON serialization (`json_serializable`), immutable data and unions (`freezed`), value types (`built_value`), routing, database code, and asset pipelines such as Sass.

## Setup

```yaml
dev_dependencies:
  build_runner: ^2.16.2
  build_test: ^3.5.21   # optional, for testing builders
```

```bash
dart pub get
dart run build_runner build
```

The versions above are from the documentation opened on 2026-12-08; use the versions resolved in your project's lockfile.

## Commands

| Command | Purpose |
|---|---|
| `dart run build_runner build` | One-time build |
| `dart run build_runner watch` | Rebuild on file changes |
| `dart run build_runner serve` | Development server over generated output |
| `dart run build_runner test` | Run tests against generated files |
| `dart run build_runner clean` | Clear the build cache |

Useful flags:

- `--delete-conflicting-outputs` replaces outputs that conflict with existing files; commonly needed after changing a builder or deleting a source.
- `--build-filter` limits the build to selected outputs for speed.
- `-v` increases logging when debugging a builder.

## Builders and build.yaml

A builder is configured in `build.yaml` (in the package that defines it) or in the consuming package:

```yaml
targets:
  $default:
    builders:
      json_serializable:
        options:
          field_rename: snake
          explicit_to_json: true
```

Options are builder-specific. Read the builder package's own documentation; do not invent option names.

## Generated files

- Common suffixes: `*.g.dart`, `*.freezed.dart`, `*.gr.dart`, `*.mocks.dart`.
- **Commit or don't commit, but be consistent.** Committed generated code makes builds reproducible without running the builder; uncommitted code keeps the repository smaller but requires generation in CI and after every checkout.
- If committed, CI should run the builder and fail on a diff, proving the checked-in files match the sources.
- Exclude generated files from analysis when the builder's output is noisy, rather than suppressing diagnostics individually.
- Never hand-edit generated files; the next build overwrites them.

## Reproducibility

1. Pin builder versions in the lockfile.
2. Run from a clean cache (`clean` then `build`) before trusting a diff.
3. Avoid builder options that embed timestamps, absolute paths or random ids.
4. Keep source file order irrelevant; builders should sort outputs.
5. Review generated diffs as part of the change.

## Debugging

| Problem | Likely cause | Action |
|---|---|---|
| "Conflicting outputs" | Stale files or a deleted source | Rerun with `--delete-conflicting-outputs`, then verify |
| Builder runs but no output | Wrong target, missing annotation, excluded input | Check `build.yaml`, annotations and the build log |
| Build is very slow | Full rebuild or many builders | Use `--build-filter`, check for cache invalidation |
| Generated code doesn't compile | Builder version incompatible with the SDK/analyzer | Align versions; read the builder's changelog |
| Output differs between machines | Ordering, paths or timestamps in the builder | Fix the builder config; report the nondeterminism |
| Workspace member not generated | Workspace resolution | Run from the correct root; check `resolution:` |

## When not to use code generation

- A record or a small handwritten class is clearer than generating one.
- The generated code is trivial or rarely changes.
- The builder is unmaintained or incompatible with the project's SDK.
- The team cannot run regeneration reliably in CI.

Code generation trades boilerplate for build complexity; make that trade explicitly.

## Sources

- build_runner: https://dart.dev/tools/build_runner
- The pubspec file: https://dart.dev/tools/pub/pubspec

Accessed 2026-12-08.
