"""SQLite connection, transaction and versioned-migration helpers."""

import sqlite3
from contextlib import contextmanager
from pathlib import Path

MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"


def connect(db_path):
    """Open one connection with the pragmas the schema relies on."""
    connection = sqlite3.connect(str(db_path), timeout=15.0, isolation_level=None)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 10000")
    return connection


@contextmanager
def connection(db_path):
    conn = connect(db_path)
    try:
        yield conn
    finally:
        conn.close()


@contextmanager
def write_transaction(conn):
    """One writer at a time: BEGIN IMMEDIATE avoids a deferred lock upgrade."""
    conn.execute("BEGIN IMMEDIATE")
    try:
        yield conn
    except BaseException:
        if conn.in_transaction:
            conn.execute("ROLLBACK")
        raise
    else:
        conn.execute("COMMIT")


def migration_files():
    return sorted(MIGRATIONS_DIR.glob("*.sql"))


def _execute_script(conn, script):
    """Execute complete statements without executescript's implicit COMMIT."""
    statement = ""
    for line in script.splitlines(keepends=True):
        statement += line
        if sqlite3.complete_statement(statement):
            if statement.strip():
                conn.execute(statement)
            statement = ""
    if statement.strip():
        conn.execute(statement)


def migrate(conn, target=None):
    """Apply pending migrations in order and return the versions applied.

    Each file is one transaction that also bumps ``PRAGMA user_version``. The
    foreign-key pragma is switched off around a table rebuild (it is a no-op
    inside a transaction) and restored afterwards. Must be called outside an
    open transaction.
    """
    applied = []
    current = conn.execute("PRAGMA user_version").fetchone()[0]
    for path in migration_files():
        version = int(path.name.split("_", 1)[0])
        if version <= current or (target is not None and version > target):
            continue
        script = path.read_text(encoding="utf-8")
        conn.execute("PRAGMA foreign_keys = OFF")
        try:
            conn.execute("BEGIN IMMEDIATE")
            try:
                _execute_script(conn, script)
                violations = conn.execute("PRAGMA foreign_key_check").fetchall()
                if violations:
                    raise sqlite3.IntegrityError(f"{path.name} left foreign-key violations")
                conn.execute("COMMIT")
            except BaseException:
                if conn.in_transaction:
                    conn.execute("ROLLBACK")
                raise
        finally:
            conn.execute("PRAGMA foreign_keys = ON")
        applied.append(version)
        current = version
    return applied


def init_db(db_path):
    """Create or upgrade the database file used by the API."""
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    with connection(db_path) as conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.execute("PRAGMA synchronous = NORMAL")
        migrate(conn)
