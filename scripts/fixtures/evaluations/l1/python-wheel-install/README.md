# l1-wheel-install

Prepared L1 fixture for the `python-packaging` skill: a small src-layout project with full PEP 621 metadata, a console script and package data. The intended manifest builds a wheel with pip, installs it into a fresh virtual environment with `--no-index`, then imports, runs and tests the installed copy from outside the source tree.

## Status: blocked, not wired

The manifest is intentionally absent from `scripts/fixtures/evaluations/l1/` on hosts that cannot build a wheel. As of 2026-12-11 this host has:

- no PEP 517 build backend (`setuptools`, `hatchling`, `flit_core`, `poetry-core` and `pdm-backend` are all absent);
- no `ensurepip`, so `python3 -m venv` cannot bootstrap pip;
- no `packaging` module for `wheel pack`.

Wiring the manifest here would produce a guaranteed failure, not an `unavailable` result, because the runner's `requires` checks command presence only. The fixture is kept as a ready design and will be enabled when a PEP 517 backend and venv support exist. Do not claim it passed.

The downstream half (wheel-content assertion, installed import from `/tmp`, console script, unit tests against the installed copy) was validated during authoring with a hand-assembled wheel and `venv --without-pip`; see the B4 pull request. The real `pip wheel` backend step is unverified.
