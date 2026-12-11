"""Command line interface for the L1 wheel fixture."""

import sys

from . import __version__, greeting


def main(argv=None) -> int:
    """Entry point used by the ``l1wheel`` console script."""
    args = list(sys.argv[1:] if argv is None else argv)
    if args == ["--version"]:
        print(__version__)
        return 0
    if args == ["greet"]:
        print(greeting())
        return 0
    print(f"l1wheel {__version__}: {greeting()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
