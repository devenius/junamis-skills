"""Connection factory.

One place decides the pragmas, because foreign keys and the busy timeout are
per connection, not properties of the database file.
"""

import sqlite3
from pathlib import Path

SCHEMA_PATH = Path(__file__).resolve().parent.parent / "schema.sql"

BUSY_TIMEOUT_MS = 5000


def connect(path):
    """Open one connection with the pragmas this application depends on."""
    conn = sqlite3.connect(
        str(path),
        timeout=BUSY_TIMEOUT_MS / 1000,
        isolation_level=None,  # autocommit: transactions are explicit
    )
    conn.row_factory = sqlite3.Row
    # Foreign keys are per connection and off by default.
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = %d" % BUSY_TIMEOUT_MS)
    # WAL lets a reader keep its snapshot while a writer is active.
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("PRAGMA synchronous = NORMAL")
    return conn


def initialize(conn):
    """Create the schema on a fresh database."""
    conn.executescript(SCHEMA_PATH.read_text(encoding="utf-8"))
