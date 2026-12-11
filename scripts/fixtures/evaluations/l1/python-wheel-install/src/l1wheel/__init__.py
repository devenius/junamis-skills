"""Small package used by the L1 wheel-build evaluation fixture."""

from importlib.resources import files

__version__ = "1.2.3"


def greeting() -> str:
    """Return the packaged greeting, proving package data reached the wheel."""
    return (files(__name__) / "data" / "message.txt").read_text(encoding="utf-8").strip()
