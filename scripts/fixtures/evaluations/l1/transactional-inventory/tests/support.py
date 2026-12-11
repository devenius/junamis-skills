"""Shared helpers for the inventory tests."""

import os
import sys
import tempfile
from contextlib import contextmanager
from pathlib import Path

from inventory.db import connect, initialize
from inventory.service import record_sale

# The second manifest command inspects this database with the sqlite3 CLI:
#   sqlite3 "$TMPDIR/l1-transactional-inventory/app.db" 'PRAGMA integrity_check;'
# TMPDIR is private and disposable for each L1 run, so this one database is
# removed together with the rest of the run directory. Every other database
# the tests create goes through tempfile.mkdtemp and is deleted in cleanup.
SHARED_DIR = Path(os.environ.get("TMPDIR") or tempfile.gettempdir()) / "l1-transactional-inventory"
if SHARED_DIR.is_symlink() or (SHARED_DIR.exists() and SHARED_DIR.stat().st_uid != os.getuid()):
    raise RuntimeError(f"refusing to use shared temp path: {SHARED_DIR}")
SHARED_DIR.mkdir(mode=0o700, exist_ok=True)
SHARED_DIR.chmod(0o700)
SHARED_DB = SHARED_DIR / "app.db"


@contextmanager
def behavior(name):
    """Print PASS/FAIL for one behaviour and still fail the test on error."""
    try:
        yield
    except BaseException:
        print("FAIL: %s" % name, file=sys.stderr)
        raise
    else:
        print("PASS: %s" % name)


def seed_product(conn, product_id=1, stock=10):
    conn.execute(
        "INSERT INTO products (id, sku, name, price_cents, stock) VALUES (?, ?, ?, ?, ?)",
        (product_id, "SKU-%d" % product_id, "Product %d" % product_id, 500, stock),
    )


def prepare_shared_database():
    """(Re)create the database the integrity command inspects and leave it."""
    SHARED_DB.unlink(missing_ok=True)
    conn = connect(SHARED_DB)
    try:
        initialize(conn)
        seed_product(conn)
        record_sale(conn, product_id=1, qty=2)
    finally:
        conn.close()
    return SHARED_DB
