"""Schema-migration tests: v1 data must survive the move to tenant scope."""

import sqlite3
import tempfile
import unittest
from pathlib import Path

from app import db

if sqlite3.sqlite_version_info < (3, 37, 0):
    raise RuntimeError("SQLite 3.37+ is required; a skip would look like a pass")


class MigrationTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory(prefix="tenant-task-api-migration-")
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "legacy.db"
        self.conn = db.connect(self.path)
        self.addCleanup(self.conn.close)

    def seed_v1(self):
        """Create a v1 database with two tasks and return the owning user id."""
        self.assertEqual([1], db.migrate(self.conn, target=1))
        self.assertEqual(1, self.conn.execute("PRAGMA user_version").fetchone()[0])
        self.conn.execute(
            "INSERT INTO users (email, password_hash, created_at) "
            "VALUES ('legacy@example.test', 'stored-hash', '2026-01-01T00:00:00Z')"
        )
        user_id = self.conn.execute("SELECT id FROM users").fetchone()[0]
        self.conn.executemany(
            "INSERT INTO tasks (title, description, status, created_by, created_at, updated_at) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            [
                ("first", "kept", "open", user_id, "2026-01-01T00:00:00Z", "2026-01-01T00:00:00Z"),
                ("second", "", "done", user_id, "2026-01-02T00:00:00Z", "2026-01-02T00:00:00Z"),
            ],
        )
        return user_id

    def test_migration_preserves_rows_and_adds_tenant_scope(self):
        user_id = self.seed_v1()
        before = [
            tuple(row)
            for row in self.conn.execute(
                "SELECT id, title, description, status, created_by FROM tasks ORDER BY id"
            )
        ]

        self.assertEqual([2], db.migrate(self.conn))

        self.assertEqual(2, self.conn.execute("PRAGMA user_version").fetchone()[0])
        after = [
            tuple(row)
            for row in self.conn.execute(
                "SELECT id, title, description, status, created_by, tenant_id "
                "FROM tasks ORDER BY id"
            )
        ]
        self.assertEqual(before, [row[:5] for row in after])
        legacy_tenant = self.conn.execute("SELECT id FROM tenants WHERE slug = 'legacy'").fetchone()[0]
        self.assertTrue(all(row[5] == legacy_tenant for row in after))
        membership = self.conn.execute(
            "SELECT role FROM memberships WHERE user_id = ? AND tenant_id = ?",
            (user_id, legacy_tenant),
        ).fetchone()
        self.assertEqual("owner", membership[0])
        indexes = {row[1] for row in self.conn.execute("PRAGMA index_list(tasks)")}
        self.assertIn("idx_tasks_tenant_status", indexes)
        self.assertEqual([], self.conn.execute("PRAGMA foreign_key_check").fetchall())
        self.assertEqual("ok", self.conn.execute("PRAGMA integrity_check").fetchone()[0])

    def test_migration_is_idempotent(self):
        self.seed_v1()
        self.assertEqual([2], db.migrate(self.conn))
        tasks = self.conn.execute("SELECT count(*) FROM tasks").fetchone()[0]
        self.assertEqual([], db.migrate(self.conn))
        self.assertEqual(tasks, self.conn.execute("SELECT count(*) FROM tasks").fetchone()[0])
        self.assertEqual(1, self.conn.execute("SELECT count(*) FROM tenants").fetchone()[0])

    def test_composite_index_serves_tenant_status_query(self):
        self.seed_v1()
        db.migrate(self.conn)
        plan = " ".join(
            row[3]
            for row in self.conn.execute(
                "EXPLAIN QUERY PLAN SELECT * FROM tasks WHERE tenant_id = 1 AND status = 'open'"
            )
        )
        self.assertIn("idx_tasks_tenant_status", plan)

    def test_v2_rejects_a_task_for_an_unknown_tenant(self):
        user_id = self.seed_v1()
        db.migrate(self.conn)
        with self.assertRaises(sqlite3.IntegrityError):
            self.conn.execute(
                "INSERT INTO tasks (tenant_id, title, status, created_by, created_at, updated_at) "
                "VALUES (9999, 'x', 'open', ?, 'now', 'now')",
                (user_id,),
            )

    def test_failed_migration_rolls_back(self):
        self.seed_v1()
        tasks = self.conn.execute("SELECT count(*) FROM tasks").fetchone()[0]
        # Conflict on a late statement (tasks_v2 is created after the tenant and
        # membership backfill). A per-statement-commit migration would leave the
        # backfill behind; a real transaction rolls it all back.
        self.conn.execute("CREATE TABLE tasks_v2 (id INTEGER)")
        with self.assertRaises(sqlite3.OperationalError):
            db.migrate(self.conn)
        self.assertEqual(1, self.conn.execute("PRAGMA user_version").fetchone()[0])
        self.assertEqual(tasks, self.conn.execute("SELECT count(*) FROM tasks").fetchone()[0])
        tables = {row[0] for row in self.conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")}
        self.assertNotIn("tenants", tables)
        self.assertNotIn("memberships", tables)
        columns = [row[1] for row in self.conn.execute("PRAGMA table_info(tasks)")]
        self.assertNotIn("tenant_id", columns)
        self.assertEqual("ok", self.conn.execute("PRAGMA integrity_check").fetchone()[0])


if __name__ == "__main__":
    unittest.main()
