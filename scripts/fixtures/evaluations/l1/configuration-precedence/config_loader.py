"""Typed, layered configuration loader for the L1-B fixture.

Precedence, lowest to highest:

    built-in defaults < JSON file < environment < CLI flags

Keys are dotted paths (``server.port``). Environment variables use the
``APP_`` prefix and ``__`` for a dot (``APP_SERVER__PORT``). CLI flags use
``--server.port=value``.

Invalid values and unknown keys are aggregated into one :class:`ConfigError`.
Every message names the dotted path and never echoes the supplied value, and
:class:`Settings` redacts secret fields in ``repr`` and ``str``.
"""

from __future__ import annotations

import json
import re
from collections.abc import Mapping
from dataclasses import dataclass
from urllib.parse import urlsplit

ENV_PREFIX = "APP_"
ENV_NESTED_SEPARATOR = "__"

_MISSING = object()
_INTEGER = re.compile(r"^[+-]?\d+$")


class ConfigError(ValueError):
    """One aggregated configuration error with one message per bad path."""

    def __init__(self, errors):
        self.errors = list(errors)
        super().__init__("invalid configuration: " + "; ".join(self.errors))


class _Invalid(ValueError):
    """Internal per-field error, converted into a ConfigError message."""


@dataclass(frozen=True)
class Field:
    kind: str
    default: object = _MISSING
    required: bool = False
    secret: bool = False
    minimum: int | None = None
    maximum: int | None = None
    min_length: int | None = None
    schemes: tuple[str, ...] = ()

    @property
    def has_default(self):
        return self.default is not _MISSING


SCHEMA: dict[str, Field] = {
    "server.port": Field("int", default=8080, minimum=1, maximum=65535),
    "server.debug": Field("bool", default=False),
    "server.name": Field("str", default="l1-config"),
    "server.allowed_origins": Field("list", default=["https://example.com"]),
    "server.public_url": Field("url", default="https://api.example.com", schemes=("http", "https")),
    "database.url": Field("url", default="postgresql://localhost:5432/app", schemes=("postgresql",)),
    "secrets.api_key": Field("str", required=True, secret=True, min_length=16),
}


def _fail(path, reason):
    raise _Invalid(f"{path}: {reason}")


def _coerce_int(path, raw):
    if isinstance(raw, bool):
        _fail(path, "expected an integer, not a boolean")
    if isinstance(raw, int):
        return raw
    if isinstance(raw, str) and _INTEGER.fullmatch(raw.strip()):
        return int(raw.strip())
    _fail(path, "expected an integer")


def _coerce_bool(path, raw):
    if isinstance(raw, bool):
        return raw
    if isinstance(raw, str):
        text = raw.strip().lower()
        if text == "true":
            return True
        if text == "false":
            return False
    _fail(path, "expected a boolean (true or false)")


def _coerce_list(path, raw):
    if isinstance(raw, str):
        items = [item.strip() for item in raw.split(",")]
        if any(item == "" for item in items):
            _fail(path, "list contains an empty item")
        return items
    if isinstance(raw, (list, tuple)):
        if not all(isinstance(item, str) for item in raw):
            _fail(path, "list items must be strings")
        return list(raw)
    _fail(path, "expected a comma-separated string or a JSON array of strings")


def _coerce_url(path, spec, raw):
    if not isinstance(raw, str):
        _fail(path, "expected a URL string")
    text = raw.strip()
    if not text or any(char.isspace() for char in text):
        _fail(path, "expected a URL without whitespace")
    try:
        parts = urlsplit(text)
    except ValueError:
        _fail(path, "expected a valid URL")
    allowed = "/".join(spec.schemes)
    if parts.scheme.lower() not in spec.schemes:
        _fail(path, f"expected a URL with scheme {allowed}")
    if not parts.netloc:
        _fail(path, "URL must include a host")
    return text


def _coerce_str(path, spec, raw):
    if not isinstance(raw, str):
        _fail(path, "expected a string")
    if spec.min_length is not None and len(raw) < spec.min_length:
        _fail(path, f"must be at least {spec.min_length} characters")
    return raw


def _coerce(path, spec, raw):
    if spec.kind == "int":
        value = _coerce_int(path, raw)
        if (spec.minimum is not None and value < spec.minimum) or (
            spec.maximum is not None and value > spec.maximum
        ):
            _fail(path, f"must be between {spec.minimum} and {spec.maximum}")
        return value
    if spec.kind == "bool":
        return _coerce_bool(path, raw)
    if spec.kind == "list":
        return _coerce_list(path, raw)
    if spec.kind == "url":
        return _coerce_url(path, spec, raw)
    if spec.kind == "str":
        return _coerce_str(path, spec, raw)
    raise AssertionError(f"unhandled field kind: {spec.kind!r}")


def _flatten_file(config_file):
    try:
        with open(config_file, encoding="utf-8") as handle:
            document = json.load(handle)
    except OSError as exc:
        raise ConfigError([f"file: cannot read configuration file: {exc.strerror or exc}"]) from None
    except json.JSONDecodeError as exc:
        raise ConfigError([f"file: invalid JSON at line {exc.lineno} column {exc.colno}"]) from None
    if not isinstance(document, dict):
        raise ConfigError(["file: top-level JSON value must be an object"])

    values = {}
    duplicates = []

    def walk(node, prefix):
        if isinstance(node, dict):
            for key, value in node.items():
                walk(value, f"{prefix}.{key}" if prefix else key)
            return
        if prefix in values:
            duplicates.append(prefix)
        values[prefix] = node

    walk(document, "")
    if duplicates:
        raise ConfigError([f"file: duplicate key {path}" for path in duplicates])
    return values


def _env_values(environ):
    values = {}
    for name in sorted(environ):
        if not name.startswith(ENV_PREFIX):
            continue
        suffix = name[len(ENV_PREFIX):]
        path = suffix.lower().replace(ENV_NESTED_SEPARATOR, ".") if suffix else ""
        value = environ[name]
        if isinstance(value, str) and not value.strip():
            continue
        values[path] = value
    return values


def _cli_values(args):
    values = {}
    errors = []
    for argument in args:
        if not argument.startswith("--"):
            errors.append("cli: every argument must look like --key=value")
            continue
        body = argument[2:]
        if "=" not in body:
            errors.append("cli: every flag must look like --key=value")
            continue
        path, value = body.split("=", 1)
        if not path:
            errors.append("cli: flag name must not be empty")
            continue
        if not value.strip():
            continue
        values[path] = value  # a repeated flag keeps the last value
    return values, errors


class Settings(Mapping):
    """Resolved settings with source tracking and secret redaction."""

    def __init__(self, values, sources, secret_paths):
        self._values = dict(values)
        self._sources = dict(sources)
        self._secret_paths = frozenset(secret_paths)

    def __getitem__(self, path):
        return self._values[path]

    def __iter__(self):
        return iter(sorted(self._values))

    def __len__(self):
        return len(self._values)

    def source(self, path):
        return self._sources[path]

    def __repr__(self):
        rendered = []
        for path in sorted(self._values):
            value = "'***'" if path in self._secret_paths else repr(self._values[path])
            rendered.append(f"{path}={value}")
        return f"Settings({', '.join(rendered)})"

    __str__ = __repr__


def load_config(cli_args=(), environ=None, config_file=None):
    """Resolve, coerce and validate settings from all four layers."""
    environ = {} if environ is None else environ
    errors = []

    layers = [
        (
            "default",
            {path: spec.default for path, spec in SCHEMA.items() if spec.has_default},
        )
    ]
    if config_file is not None:
        layers.append(("file", _flatten_file(config_file)))
    layers.append(("env", _env_values(environ)))
    cli_values, cli_errors = _cli_values(cli_args)
    errors.extend(cli_errors)
    layers.append(("cli", cli_values))

    resolved = {}
    sources = {}
    for source, values in layers:
        for path, value in values.items():
            if path not in SCHEMA:
                errors.append(f"{path or '<empty>'}: unknown configuration key ({source})")
                continue
            if isinstance(value, str) and not value.strip():
                continue  # an empty string is absent, never a value
            resolved[path] = value
            sources[path] = source

    settings = {}
    for path, spec in SCHEMA.items():
        if path in resolved:
            try:
                settings[path] = _coerce(path, spec, resolved[path])
            except _Invalid as exc:
                errors.append(str(exc))
        elif spec.required:
            errors.append(f"{path}: is required")

    if errors:
        raise ConfigError(errors)

    secret_paths = {path for path, spec in SCHEMA.items() if spec.secret}
    return Settings(settings, sources, secret_paths)
