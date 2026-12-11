"""Behavioural tests for the transactional inventory workflow.

Each behaviour prints PASS or FAIL. unittest still records the failure and the
process exits non-zero, so a FAIL can never be reported as a green run.
"""

import os
import shutil
import sqlite3
import tempfile
import unittest

if sqlite3.sqlite_version_info < (3, 37, 0):
    raise RuntimeError("SQLite 3.37+ is required for STRICT tables; a skip would look like a pass")

from inventory.db import connect, initialize
from inventory.errors import InsufficientStock, InvalidQuantity, UnknownProduct
from inventory.repository import ORDER_LINES_SQL
from inventory.service import record_sale
from support import behavior, prepare_shared_database, seed_product


class InventoryTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Command 2 of the manifest runs sqlite3 against this database.
        prepare_shared_database()

    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="l1-inventory-")
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.conn = connect(os.path.join(self.tmp, "inventory.db"))
        self.addCleanup(self.conn.close)
        initialize(self.conn)
        seed_product(self.conn)

    def stock(self, conn=None, product_id=1):
        conn = conn or self.conn
        row = conn.execute(
            "SELECT stock FROM products WHERE id = ?", (product_id,)
        ).fetchone()
        return row["stock"]

    def count(self, table):
        # Table names are literals in this file; no external input reaches them.
        return self.conn.execute("SELECT count(*) FROM " + table).fetchone()[0]

    def test_successful_sale_updates_stock_and_inserts_order(self):
        with behavior("a successful sale decrements stock and records the order line"):
            order_id = record_sale(self.conn, product_id=1, qty=3)
            self.assertEqual(7, self.stock())
            self.assertEqual(1, self.count("orders"))
            self.assertEqual(1, self.count("order_items"))
            lines = self.conn.execute(
                "SELECT order_id, product_id, qty, unit_price_cents "
                "FROM order_items WHERE order_id = ?",
                (order_id,),
            ).fetchall()
            self.assertEqual(1, len(lines))
            self.assertEqual(1, lines[0]["product_id"])
            self.assertEqual(3, lines[0]["qty"])
            # The price comes from products, not from the caller.
            self.assertEqual(500, lines[0]["unit_price_cents"])

    def test_oversell_raises_and_rolls_back_stock_and_order(self):
        self.conn.execute("UPDATE products SET stock = 2 WHERE id = 1")
        with behavior("an oversell raises and rolls back both the order and the stock"):
            with self.assertRaises(InsufficientStock):
                record_sale(self.conn, product_id=1, qty=5)
            self.assertEqual(2, self.stock())
            self.assertEqual(0, self.count("orders"))
            self.assertEqual(0, self.count("order_items"))

    def test_unknown_product_raises_and_rolls_back(self):
        with behavior("selling an unknown product raises and leaves no order"):
            with self.assertRaises(UnknownProduct):
                record_sale(self.conn, product_id=999, qty=1)
            self.assertEqual(0, self.count("orders"))

    def test_non_positive_sale_quantity_rejected_before_writing(self):
        with behavior("the use case rejects a non-positive quantity before any write"):
            for bad_qty in (0, -1):
                with self.assertRaises(InvalidQuantity):
                    record_sale(self.conn, product_id=1, qty=bad_qty)
            self.assertEqual(10, self.stock())
            self.assertEqual(0, self.count("orders"))

    def test_duplicate_order_line_rejected_by_unique_constraint(self):
        with behavior("a duplicate (order, product) line is rejected by UNIQUE"):
            order_id = record_sale(self.conn, product_id=1, qty=1)
            with self.assertRaises(sqlite3.IntegrityError):
                self.conn.execute(
                    "INSERT INTO order_items (order_id, product_id, qty, unit_price_cents) "
                    "VALUES (?, 1, 1, 500)",
                    (order_id,),
                )

    def test_non_positive_quantity_rejected_by_check_constraint(self):
        with behavior("a zero or negative quantity is rejected by CHECK (qty > 0)"):
            order_id = self.conn.execute("INSERT INTO orders DEFAULT VALUES").lastrowid
            for bad_qty in (0, -1):
                with self.assertRaises(sqlite3.IntegrityError):
                    self.conn.execute(
                        "INSERT INTO order_items (order_id, product_id, qty, unit_price_cents) "
                        "VALUES (?, 1, ?, 500)",
                        (order_id, bad_qty),
                    )

    def test_negative_stock_rejected_by_check_constraint(self):
        with behavior("stock can never go negative (CHECK stock >= 0)"):
            with self.assertRaises(sqlite3.IntegrityError):
                self.conn.execute("UPDATE products SET stock = -1 WHERE id = 1")
            self.assertEqual(10, self.stock())

    def test_order_item_foreign_keys_are_enforced(self):
        with behavior("order_items rejects an unknown product and an unknown order"):
            order_id = self.conn.execute("INSERT INTO orders DEFAULT VALUES").lastrowid
            with self.assertRaises(sqlite3.IntegrityError):
                self.conn.execute(
                    "INSERT INTO order_items (order_id, product_id, qty, unit_price_cents) "
                    "VALUES (?, 999, 1, 500)",
                    (order_id,),
                )
            with self.assertRaises(sqlite3.IntegrityError):
                self.conn.execute(
                    "INSERT INTO order_items (order_id, product_id, qty, unit_price_cents) "
                    "VALUES (999, 1, 1, 500)"
                )

    def test_order_query_uses_composite_index(self):
        with behavior("the order-lines query uses idx_order_items_order_product"):
            order_id = record_sale(self.conn, product_id=1, qty=1)
            plan = [
                row["detail"]
                for row in self.conn.execute(
                    "EXPLAIN QUERY PLAN " + ORDER_LINES_SQL, (order_id,)
                )
            ]
            self.assertTrue(
                any("idx_order_items_order_product" in line for line in plan),
                "index not used, plan: %r" % (plan,),
            )

    def test_two_connections_see_only_committed_state(self):
        other = connect(os.path.join(self.tmp, "inventory.db"))
        self.addCleanup(other.close)
        with behavior("every connection uses WAL and a 5000 ms busy timeout"):
            for conn in (self.conn, other):
                self.assertEqual("wal", conn.execute("PRAGMA journal_mode").fetchone()[0])
                self.assertEqual(
                    5000, conn.execute("PRAGMA busy_timeout").fetchone()[0]
                )
        with behavior("a second connection sees only committed writes"):
            self.conn.execute("BEGIN IMMEDIATE")
            self.conn.execute("UPDATE products SET stock = stock - 1 WHERE id = 1")
            self.conn.execute("INSERT INTO orders DEFAULT VALUES")
            self.assertEqual(10, self.stock(other))
            self.assertEqual(
                0, other.execute("SELECT count(*) FROM orders").fetchone()[0]
            )
            self.conn.execute("COMMIT")
            self.assertEqual(9, self.stock(other))
            self.assertEqual(
                1, other.execute("SELECT count(*) FROM orders").fetchone()[0]
            )
        with behavior("a second writer waits for busy_timeout and then reports the lock"):
            other.execute("PRAGMA busy_timeout = 100")
            self.conn.execute("BEGIN IMMEDIATE")
            try:
                with self.assertRaises(sqlite3.OperationalError):
                    other.execute("BEGIN IMMEDIATE")
            finally:
                self.conn.execute("ROLLBACK")

    def test_integrity_check_is_ok(self):
        with behavior("PRAGMA integrity_check and foreign_key_check are clean after a sale"):
            record_sale(self.conn, product_id=1, qty=2)
            self.assertEqual(
                "ok", self.conn.execute("PRAGMA integrity_check").fetchone()[0]
            )
            self.assertEqual(
                [], self.conn.execute("PRAGMA foreign_key_check").fetchall()
            )


if __name__ == "__main__":
    unittest.main()
