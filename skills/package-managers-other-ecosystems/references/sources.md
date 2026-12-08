# Sources and evidence

Opened on **2026-12-08**. Versions are the latest stable release reported at that time; the reader's installation may differ and must be checked.

## Version record

| Tool | Version at check | Release date | URL |
|---|---|---|---|
| pip | 26.3 | 2026-11-02 | https://pypi.org/project/pip/ |
| uv | 0.13.13 | 2026-12-04 | https://github.com/astral-sh/uv/blob/main/CHANGELOG.md |
| Poetry | 2.5.2 | 2026-11-21 | https://pypi.org/project/poetry/ |
| Bundler / RubyGems | 4.1.1 | 2026-11-25 | https://rubygems.org/gems/bundler |
| Rust | 1.100.1 | 2026-11-27 | https://blog.rust-lang.org/ |
| Cargo | 0.101.0 | 2026-11 | https://crates.io/crates/cargo |
| Go | 1.27.5 | 2026-12-04 | https://go.dev/doc/devel/release |
| Composer | 2.11.3 | 2026-11-24 | https://getcomposer.org/download |
| Apache Maven | 3.10.2 (4.0.0-rc-7 preview) | 2026-11-18 | https://maven.apache.org/docs/history.html |
| Gradle | 9.9.3 (8.14.8 maintenance) | 2026-11-27 | https://gradle.org/releases |
| NuGet (NuGet.CommandLine) | 8.0.0 | 2026-11-10 | https://www.nuget.org/profiles/nuget |

## Primary sources

| Source | Used for | URL |
|---|---|---|
| Python Packaging User Guide | requirements, hashes, resolution | https://packaging.python.org/ |
| pip docs | install options, `--require-hashes` | https://pip.pypa.io/ |
| uv docs | lockfile, sync, workspaces, overrides | https://docs.astral.sh/uv/ |
| Poetry docs | lockfile, groups, markers | https://python-poetry.org/docs/ |
| Bundler docs | Gemfile.lock, frozen/deployment, checksums | https://bundler.io/ |
| The Cargo Book | dependency spec, workspaces, `[patch]`, `--locked` | https://doc.rust-lang.org/cargo/ |
| Go Modules Reference | MVS, `go.sum`, `GOPROXY`/`GOSUMDB`/`GOPRIVATE`, `/vN` | https://go.dev/ref/mod |
| Composer docs | install vs update, platform config, audit | https://getcomposer.org/doc/ |
| Maven, *Introduction to the Dependency Mechanism* | nearest-wins, `dependencyManagement` | https://maven.apache.org/guides/introduction/introduction-to-dependency-mechanism.html |
| Gradle user manual | dependency resolution, locking, verification | https://docs.gradle.org/current/userguide/ |
| NuGet docs | PackageReference, lock files, central package management | https://learn.microsoft.com/nuget/ |

## Version caveats

- Python resolvers (pip, uv, Poetry) change behavior across majors; the lock format is tied to the tool.
- Bundler and RubyGems share a release train from 4.x; the Bundler version that wrote a lock is recorded at its end.
- Cargo versions track Rust releases but use a separate crate version.
- Go has no lockfile; `go.sum` does not pin a tree, and MVS means the resolved set can differ from what `go.mod` seems to say.
- Maven 4 is still a release candidate; Maven 3.10 behavior is assumed unless the project uses 4.
- Gradle 8 is maintenance-only; Gradle 9 is current. Build-script syntax and defaults can differ across majors.
- NuGet ships inside the .NET SDK; the standalone `nuget.exe` and the SDK's NuGet can differ.

## Verification record

```
date:
tool and version:
language/SDK version:
command:
lockfile (name, hash):
result:
not checked:
```
