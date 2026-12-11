# l1-wheel-install

Prepared L1 fixture for the `python-packaging` skill: a small src-layout project with full PEP 621 metadata, a console script and package data. The intended manifest builds a wheel with pip, installs it into a fresh virtual environment with `--no-index`, then imports, runs and tests the installed copy from outside the source tree.

## Status: blocked, not wired

There is no manifest in the repository yet. As of 2026-12-11 this host has:

- no PEP 517 build backend (`setuptools`, `hatchling`, `flit_core`, `poetry-core` and `pdm-backend` are all absent);
- no `ensurepip`, so `python3 -m venv` cannot bootstrap pip;
- no `packaging` module for `wheel pack`.

Wiring the manifest here would produce a guaranteed failure, not an `unavailable` result, because the runner's `requires` checks command presence only. The fixture is kept as a ready design and will be enabled when a PEP 517 backend and venv support exist. Do not claim it passed.

No result is claimed from this repository. The real `pip wheel` backend step is unverified, and the downstream install/import tests cannot be reproduced here without a built wheel.
