# Failure modes

Record the tool versions, the lockfile used and the exact command before changing anything.

## Python

| Symptom | Likely cause | Recovery |
|---|---|---|
| Package installed but not importable | wrong interpreter/virtualenv | activate the project env; check `which python` |
| Resolver picks an old version | backtracking on a conflict | pin the conflicting direct dependency; inspect with `uv tree`/`poetry show --tree` |
| `ResolutionImpossible` | incompatible markers or ranges | relax or pin; check Python version markers |
| Wheel fails to build | missing system library or no wheel for platform | install the build deps or use a supported Python/platform |
| `pip install` changed the env | no lock enforcement | use `uv sync --locked` or `--require-hashes` |

## Ruby

| Symptom | Likely cause | Recovery |
|---|---|---|
| `Gemfile.lock` changed | loose ranges or different Bundler | install with `--frozen`; pin Bundler |
| Native extension fails | missing compiler/headers | install build tools in the image |
| Wrong platform gem | lock lacks the platform | `bundle lock --add-platform <platform>` |

## Rust

| Symptom | Likely cause | Recovery |
|---|---|---|
| `cargo build` updates lock | not using `--locked` | commit the lock; use `--locked` in CI |
| Many crates updated | `cargo update` without `-p` | revert; `cargo update -p <crate>` |
| Two versions of a crate | incompatible majors | `cargo tree -d`; unify or accept intentionally |
| `[patch]` has no effect | wrong source key or version | check `[patch.crates-io]` and the resolved version |

## Go

| Symptom | Likely cause | Recovery |
|---|---|---|
| Build wants to edit `go.mod` | missing requirement | `go mod tidy` on the branch; commit both files |
| `checksum mismatch` | proxy/cache corruption | clear module cache; check `GOSUMDB`; investigate before `GONOSUMCHECK` |
| `module not found` | proxy/private module | set `GOPROXY`/`GOPRIVATE`; check auth |
| Unexpected transitive upgrade | MVS | `go mod graph`; pin explicitly if needed |

## PHP

| Symptom | Likely cause | Recovery |
|---|---|---|
| `composer install` resolves new versions | no lock or `update` used | commit `composer.lock`; use `install` |
| Platform requirement error | PHP/ext mismatch | fix the runtime or `config.platform` deliberately |
| Autoload class missing | `dump-autoload` not run after a path change | `composer dump-autoload` |

## JVM

| Symptom | Likely cause | Recovery |
|---|---|---|
| Unexpected transitive version | Maven nearest-wins / Gradle highest | `dependencyManagement`/platform/constraint; inspect the tree |
| Duplicate classes on classpath | conflicting artifacts | exclude or align; use `dependency:tree -Dverbose` |
| Plugin executes untrusted code | build script or plugin | pin and review plugin versions |
| Build not reproducible | timestamps, plugins, dynamic versions | pin versions; configure reproducible archives |

## .NET

| Symptom | Likely cause | Recovery |
|---|---|---|
| Restore changes versions | floating range or no lock | enable `packages.lock.json`; `--locked-mode` |
| Transitive vulnerability | indirect dependency | direct pin or central package management; check `--include-transitive` |
| Wrong source | `NuGet.config` order | scope sources; clear local cache |

## Reporting blocked work

State the tool and version, the exact command, the full error, the lock state, what you tried and reverted, and the smallest safe next step. Never present a warm-cache install as reproducible or an audit you did not run as clean.
