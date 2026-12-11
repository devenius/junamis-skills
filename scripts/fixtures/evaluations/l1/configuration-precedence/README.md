# Configuration precedence and redaction (L1-B)

A Python 3 standard-library configuration loader that exercises
`backend-configuration` and `backend-validation`:

- precedence: defaults < JSON file < environment < CLI flags;
- typed coercion for int, bool, list and URL with port range and URL scheme checks;
- unknown keys rejected and the required secret enforced;
- aggregated errors with dotted paths, one message per bad path;
- the secret never appears in an error, `repr` or `str`.

Environment variables use the `APP_` prefix and `__` for a dot
(`APP_SERVER__PORT`); CLI flags use `--server.port=value`.

Run from this directory:

    python3 -m unittest discover -s tests -v
