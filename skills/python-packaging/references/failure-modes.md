# Failure modes

## Environment and resolution

| Symptom | Likely cause | Next check |
|---|---|---|
| Resolver picks an old version | `requires-python` excludes newer wheels | Check the interpreter and the package's Python support |
| `uv sync --locked` fails | `pyproject.toml` changed after locking | `uv lock`, review, commit |
| Two lockfiles disagree | Mixed managers | Pick one source of truth |
| Install needs root | Installing into the system interpreter | Create a project venv |
| Package not found | Wrong index, private package, typo | Check index config and the distribution name |
| Version conflict | Overlapping constraints | Read the resolution error; pin or widen deliberately |

## Build and install

| Symptom | Likely cause | Next check |
|---|---|---|
| Import works editable, fails installed | Missing module or package data in the wheel | Inspect the wheel contents; fix discovery |
| `ModuleNotFoundError` for a subpackage | Package not included by the backend | Configure `packages`/`find` |
| Entry point missing | Not declared or not reinstalled after edit | Reinstall; check `*.dist-info/entry_points.txt` |
| Build pulls the wrong backend | `[build-system].requires` too loose | Pin a tested range |
| Wheel tag wrong | Built against a different interpreter/platform | Rebuild with the target interpreter |
| sdist fails but wheel works | Missing files referenced by the backend | Check `MANIFEST.in` or backend include rules |
| Non-reproducible artifact | Timestamps, unpinned backend | Use isolation and pinned versions |

## Safety and supply chain

| Risk | Mitigation |
|---|---|
| Typosquatted package | Verify the exact name and publisher; use a lockfile with hashes |
| Malicious install hook | Prefer wheels; review build requirements; use an index policy |
| Token leak | Trusted publishing; rotate on exposure |
| Unpinned transitive dependency | Commit a lock; use `--require-hashes` |
| Publishing wrong artifact | Check `twine check`, install the exact file first |

## Reporting blocked work

When the index, interpreter or backend is unavailable:

1. state the exact command and its output;
2. state what could not be built or installed;
3. offer the closest check that is possible;
4. mark the result unverified, never complete.
