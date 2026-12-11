"""HTTP-level tests for authentication, tenancy, task CRUD and persistence."""

import json
import shutil
import sqlite3
import threading
import time
import unittest
import uuid

if sqlite3.sqlite_version_info < (3, 37, 0):
    raise RuntimeError("SQLite 3.37+ is required; a skip would look like a pass")

from app import db, security
from app.server import TaskApiServer

from support import (
    DB_DIR,
    DB_PATH,
    PASSWORD,
    Client,
    login,
    register,
    register_and_login,
    unique_email,
)

SERVER = None
CLIENT = None


def setUpModule():
    global SERVER, CLIENT
    shutil.rmtree(DB_DIR, ignore_errors=True)
    DB_DIR.mkdir(parents=True, exist_ok=True)
    SERVER = TaskApiServer(DB_PATH).start()
    CLIENT = Client(SERVER)


def tearDownModule():
    global SERVER, CLIENT
    if SERVER is not None:
        SERVER.stop()
    SERVER = None
    CLIENT = None


class AuthTests(unittest.TestCase):
    def test_register_creates_user_and_tenant(self):
        email = unique_email()
        response = CLIENT.post(
            "/auth/register", {"email": email, "password": PASSWORD, "tenant_name": "Acme"}
        )
        self.assertEqual(201, response.status, response.text())
        body = response.json()
        self.assertEqual(email, body["user"]["email"])
        self.assertIsInstance(body["user"]["id"], int)
        self.assertEqual("Acme", body["tenant"]["name"])
        self.assertEqual("acme", body["tenant"]["slug"])

    def test_register_normalizes_email(self):
        email = unique_email()
        response = CLIENT.post(
            "/auth/register",
            {"email": f"  {email.upper()}  ", "password": PASSWORD, "tenant_name": "Normalized"},
        )
        self.assertEqual(201, response.status, response.text())
        self.assertEqual(email, response.json()["user"]["email"])

    def test_register_duplicate_email_is_409(self):
        account = register(CLIENT)
        response = CLIENT.post(
            "/auth/register",
            {"email": account["email"], "password": PASSWORD, "tenant_name": "Another"},
        )
        self.assertEqual(409, response.status)
        self.assertEqual("conflict", response.json()["error"]["code"])

    def test_login_returns_expiring_bearer_token(self):
        account = register(CLIENT)
        session = login(CLIENT, account)
        self.assertEqual("Bearer", session["token_type"])
        self.assertGreater(session["expires_in"], 0)
        claims = security.verify_token(SERVER.secret, session["token"])
        self.assertEqual(account["body"]["user"]["id"], claims["user_id"])
        self.assertEqual(account["body"]["tenant"]["id"], claims["tenant_id"])
        self.assertGreater(claims["expires_at"], int(time.time()))

    def test_login_wrong_password_is_uniform_401(self):
        account = register(CLIENT)
        wrong = CLIENT.post(
            "/auth/login", {"email": account["email"], "password": "wrong-password"}
        )
        unknown = CLIENT.post(
            "/auth/login", {"email": unique_email(), "password": "wrong-password"}
        )
        self.assertEqual(401, wrong.status)
        self.assertEqual(401, unknown.status)
        self.assertEqual(wrong.json()["error"], unknown.json()["error"])
        self.assertEqual("invalid email or password", wrong.json()["error"]["message"])

    def test_missing_token_is_401(self):
        response = CLIENT.get("/tasks")
        self.assertEqual(401, response.status)
        self.assertEqual("Bearer", response.headers.get("WWW-Authenticate"))

    def test_malformed_token_is_401(self):
        for token in ("", "not-a-token", "a.b.c", "...."):
            with self.subTest(token=token):
                self.assertEqual(401, CLIENT.get("/tasks", token=token).status)

    def test_expired_token_is_401(self):
        account = register_and_login(CLIENT)
        expired = security.issue_token(
            SERVER.secret,
            account["user"]["id"],
            account["tenant"]["id"],
            ttl_seconds=-5,
        )
        self.assertEqual(401, CLIENT.get("/tasks", token=expired).status)

    def test_tampered_token_is_401(self):
        account = register_and_login(CLIENT)
        body, signature = account["token"].split(".")

        def flip(value):
            return value[:-1] + ("A" if value[-1] != "A" else "B")

        for token in (f"{flip(body)}.{signature}", f"{body}.{flip(signature)}"):
            with self.subTest(token=token):
                self.assertEqual(401, CLIENT.get("/tasks", token=token).status)

    def test_token_from_another_secret_is_401(self):
        account = register_and_login(CLIENT)
        foreign = security.issue_token(
            b"x" * 32, account["user"]["id"], account["tenant"]["id"]
        )
        self.assertEqual(401, CLIENT.get("/tasks", token=foreign).status)

    def test_revoked_membership_is_403(self):
        account = register_and_login(CLIENT)
        with db.connection(DB_PATH) as conn:
            conn.execute(
                "DELETE FROM memberships WHERE user_id = ? AND tenant_id = ?",
                (account["user"]["id"], account["tenant"]["id"]),
            )
        response = CLIENT.get("/tasks", token=account["token"])
        self.assertEqual(403, response.status)


class TaskCrudTests(unittest.TestCase):
    def setUp(self):
        self.token = register_and_login(CLIENT)["token"]

    def _create(self, **fields):
        response = CLIENT.post("/tasks", {"title": "Write the plan", **fields}, token=self.token)
        self.assertEqual(201, response.status, response.text())
        return response

    def test_create_get_update_delete(self):
        response = self._create(description="draft", status="open")
        task = response.json()
        self.assertEqual(f"/tasks/{task['id']}", response.headers.get("Location"))
        self.assertEqual(task, CLIENT.get(f"/tasks/{task['id']}", token=self.token).json())

        patched = CLIENT.patch(
            f"/tasks/{task['id']}",
            {"title": "Write the final plan", "status": "in_progress"},
            token=self.token,
        )
        self.assertEqual(200, patched.status, patched.text())
        self.assertEqual("Write the final plan", patched.json()["title"])
        self.assertEqual("in_progress", patched.json()["status"])

        deleted = CLIENT.delete(f"/tasks/{task['id']}", token=self.token)
        self.assertEqual(204, deleted.status)
        self.assertEqual(b"", deleted.body)
        self.assertEqual(404, CLIENT.get(f"/tasks/{task['id']}", token=self.token).status)

    def test_list_is_scoped_and_filterable(self):
        open_task = self._create(title="open task").json()
        done_task = self._create(title="done task", status="done").json()

        listing = CLIENT.get("/tasks", token=self.token).json()
        self.assertEqual({open_task["id"], done_task["id"]}, {item["id"] for item in listing["items"]})
        self.assertEqual(2, listing["count"])

        filtered = CLIENT.get("/tasks?status=done", token=self.token).json()
        self.assertEqual([done_task["id"]], [item["id"] for item in filtered["items"]])

    def test_create_rejects_client_supplied_tenant(self):
        response = CLIENT.post("/tasks", {"title": "x", "tenant_id": 12345}, token=self.token)
        self.assertEqual(400, response.status)
        self.assertEqual("tenant_id", response.json()["error"]["field"])


class TenantIsolationTests(unittest.TestCase):
    def setUp(self):
        self.alice = register_and_login(CLIENT, tenant_name="Alice Corp")
        self.bob = register_and_login(CLIENT, tenant_name="Bob Corp")
        response = CLIENT.post("/tasks", {"title": "alice secret"}, token=self.alice["token"])
        self.assertEqual(201, response.status, response.text())
        self.task = response.json()

    def test_cross_tenant_get_is_404(self):
        response = CLIENT.get(f"/tasks/{self.task['id']}", token=self.bob["token"])
        self.assertEqual(404, response.status)
        self.assertNotIn("alice secret", response.text())

    def test_cross_tenant_patch_is_404_and_changes_nothing(self):
        response = CLIENT.patch(
            f"/tasks/{self.task['id']}", {"title": "hijacked"}, token=self.bob["token"]
        )
        self.assertEqual(404, response.status)
        owner_view = CLIENT.get(f"/tasks/{self.task['id']}", token=self.alice["token"])
        self.assertEqual(200, owner_view.status)
        self.assertEqual("alice secret", owner_view.json()["title"])

    def test_cross_tenant_delete_is_404_and_changes_nothing(self):
        response = CLIENT.delete(f"/tasks/{self.task['id']}", token=self.bob["token"])
        self.assertEqual(404, response.status)
        self.assertEqual(
            200, CLIENT.get(f"/tasks/{self.task['id']}", token=self.alice["token"]).status
        )

    def test_lists_do_not_mix_tenants(self):
        bob_items = CLIENT.get("/tasks", token=self.bob["token"]).json()["items"]
        self.assertNotIn(self.task["id"], [item["id"] for item in bob_items])
        alice_items = CLIENT.get("/tasks", token=self.alice["token"]).json()["items"]
        self.assertIn(self.task["id"], [item["id"] for item in alice_items])

    def test_same_user_sees_only_the_tenant_named_in_the_token(self):
        account = register_and_login(CLIENT)
        task = CLIENT.post("/tasks", {"title": "first tenant"}, token=account["token"]).json()
        with db.connection(DB_PATH) as conn:
            with db.write_transaction(conn):
                other_id = conn.execute(
                    "INSERT INTO tenants (name, slug, created_at) VALUES ('Other', ?, '2026-01-01T00:00:00Z')",
                    (f"other-{uuid.uuid4().hex[:8]}",),
                ).lastrowid
                conn.execute(
                    "INSERT INTO memberships (user_id, tenant_id, role) VALUES (?, ?, 'member')",
                    (account["user"]["id"], other_id),
                )
        other_token = security.issue_token(SERVER.secret, account["user"]["id"], other_id)
        response = CLIENT.get("/tasks", token=other_token)
        self.assertEqual(200, response.status, response.text())
        self.assertNotIn(task["id"], [item["id"] for item in response.json()["items"]])


class ValidationTests(unittest.TestCase):
    def setUp(self):
        self.token = register_and_login(CLIENT)["token"]

    def _post(self, body, **kwargs):
        return CLIENT.post("/tasks", body, token=self.token, **kwargs)

    def _task(self):
        response = self._post({"title": "valid"})
        self.assertEqual(201, response.status, response.text())
        return response.json()

    def test_create_requires_title(self):
        response = self._post({"description": "no title"})
        self.assertEqual(400, response.status)
        self.assertEqual("title", response.json()["error"]["field"])

    def test_create_rejects_blank_title(self):
        response = self._post({"title": "   "})
        self.assertEqual(400, response.status)
        self.assertEqual("title", response.json()["error"]["field"])

    def test_create_rejects_overlong_title(self):
        response = self._post({"title": "x" * 201})
        self.assertEqual(400, response.status)
        self.assertEqual("title", response.json()["error"]["field"])

    def test_create_rejects_unknown_status(self):
        response = self._post({"title": "x", "status": "archived"})
        self.assertEqual(400, response.status)
        self.assertEqual("status", response.json()["error"]["field"])

    def test_create_rejects_unknown_field(self):
        response = self._post({"title": "x", "owner_id": 3})
        self.assertEqual(400, response.status)
        self.assertEqual("owner_id", response.json()["error"]["field"])

    def test_malformed_json_is_400(self):
        response = self._post(None, raw_body=b"{not json")
        self.assertEqual(400, response.status)
        self.assertEqual("invalid_json", response.json()["error"]["code"])

    def test_non_object_json_is_400(self):
        response = self._post(None, raw_body=b"[]")
        self.assertEqual(400, response.status)

    def test_wrong_content_type_is_415(self):
        response = self._post({"title": "x"}, content_type="text/plain")
        self.assertEqual(415, response.status)

    def test_patch_requires_a_field(self):
        task = self._task()
        response = CLIENT.patch(f"/tasks/{task['id']}", {}, token=self.token)
        self.assertEqual(400, response.status)

    def test_patch_rejects_unknown_field(self):
        task = self._task()
        response = CLIENT.patch(f"/tasks/{task['id']}", {"tenant_id": 2}, token=self.token)
        self.assertEqual(400, response.status)
        self.assertEqual("tenant_id", response.json()["error"]["field"])

    def test_non_numeric_task_id_is_404(self):
        for task_id in ("not-a-number", "0", "-1"):
            with self.subTest(task_id=task_id):
                self.assertEqual(404, CLIENT.get(f"/tasks/{task_id}", token=self.token).status)

    def test_list_rejects_unknown_query_parameter(self):
        response = CLIENT.get("/tasks?tenant_id=2", token=self.token)
        self.assertEqual(400, response.status)

    def test_register_requires_a_long_enough_password(self):
        response = CLIENT.post(
            "/auth/register",
            {"email": unique_email(), "password": "short", "tenant_name": "Tiny"},
        )
        self.assertEqual(400, response.status)
        self.assertEqual("password", response.json()["error"]["field"])


class InjectionTests(unittest.TestCase):
    def test_sql_injection_payload_is_stored_literally(self):
        account = register_and_login(CLIENT)
        payload = "Robert'); DROP TABLE tasks; --"
        created = CLIENT.post("/tasks", {"title": payload}, token=account["token"])
        self.assertEqual(201, created.status, created.text())
        task = created.json()
        fetched = CLIENT.get(f"/tasks/{task['id']}", token=account["token"])
        self.assertEqual(payload, fetched.json()["title"])
        listing = CLIENT.get("/tasks", token=account["token"]).json()
        self.assertIn(payload, [item["title"] for item in listing["items"]])
        # The table survived and still enforces tenant scope.
        self.assertEqual(
            201, CLIENT.post("/tasks", {"title": "after payload"}, token=account["token"]).status
        )
        other = register_and_login(CLIENT)
        self.assertEqual([], CLIENT.get("/tasks", token=other["token"]).json()["items"])

    def test_injection_in_status_filter_is_rejected_not_executed(self):
        account = register_and_login(CLIENT)
        response = CLIENT.get(
            "/tasks?status=open%27%20OR%20%271%27%3D%271", token=account["token"]
        )
        self.assertEqual(400, response.status)
        self.assertEqual("status", response.json()["error"]["field"])

    def test_injection_in_email_is_rejected(self):
        response = CLIENT.post(
            "/auth/register",
            {
                "email": "victim@example.test'); DROP TABLE users; --",
                "password": PASSWORD,
                "tenant_name": "Injected",
            },
        )
        self.assertEqual(400, response.status)


class ResponseHygieneTests(unittest.TestCase):
    def test_password_material_never_appears_in_a_response(self):
        account = register(CLIENT)
        session = login(CLIENT, account)
        with db.connection(DB_PATH) as conn:
            stored = conn.execute(
                "SELECT password_hash FROM users WHERE email = ?", (account["email"],)
            ).fetchone()["password_hash"]
        self.assertTrue(stored.startswith("pbkdf2_sha256$"))
        self.assertNotEqual(account["password"], stored)
        salt, digest = stored.split("$")[2], stored.split("$")[3]
        bodies = [
            account["body"],
            session,
            CLIENT.post(
                "/auth/login", {"email": account["email"], "password": "wrong-password"}
            ).json(),
            CLIENT.get("/tasks", token=session["token"]).json(),
        ]
        serialized = json.dumps(bodies)
        for secret in (account["password"], stored, salt, digest):
            self.assertNotIn(secret, serialized)
        self.assertNotIn("pbkdf2", serialized.lower())
        self.assertNotIn("password_hash", serialized)

    def test_error_bodies_do_not_leak_internals(self):
        token = register_and_login(CLIENT)["token"]
        responses = [
            CLIENT.post("/tasks", {"title": "x", "tenant_id": 1}, token=token),
            CLIENT.get("/tasks", token="tampered.token"),
            CLIENT.get("/tasks/999999", token=token),
            CLIENT.post("/auth/register", {"email": "bad", "password": "x", "tenant_name": ""}),
        ]
        expected = [400, 401, 404, 400]
        for response, status in zip(responses, expected):
            with self.subTest(status=response.status):
                self.assertEqual(status, response.status)
                text = response.text().lower()
                for leak in ("traceback", "sqlite", "select ", "insert ", "app/service.py"):
                    self.assertNotIn(leak, text)


class ConcurrencyTests(unittest.TestCase):
    def test_concurrent_creates_do_not_corrupt_the_database(self):
        account = register_and_login(CLIENT)
        workers = 24
        barrier = threading.Barrier(workers)
        results = [None] * workers
        failures = [None] * workers

        def create(index):
            try:
                barrier.wait(timeout=15)
                results[index] = CLIENT.post(
                    "/tasks", {"title": f"concurrent-{index}"}, token=account["token"]
                )
            except BaseException as exc:  # recorded so the assertion shows the cause
                failures[index] = exc

        threads = [threading.Thread(target=create, args=(index,)) for index in range(workers)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(timeout=60)
        self.assertFalse(any(thread.is_alive() for thread in threads))
        self.assertEqual([None] * workers, failures)
        self.assertEqual([201] * workers, [response.status for response in results])

        titles = [
            item["title"] for item in CLIENT.get("/tasks", token=account["token"]).json()["items"]
        ]
        self.assertEqual(
            {f"concurrent-{index}" for index in range(workers)},
            {title for title in titles if title.startswith("concurrent-")},
        )
        with db.connection(DB_PATH) as conn:
            self.assertEqual("ok", conn.execute("PRAGMA integrity_check").fetchone()[0])


class ServerLifecycleTests(unittest.TestCase):
    def test_start_and_stop_release_socket_and_threads(self):
        import tempfile
        from pathlib import Path

        with tempfile.TemporaryDirectory(prefix="tenant-task-api-lifecycle-") as directory:
            database = Path(directory) / "app.db"
            baseline = threading.active_count()
            server = TaskApiServer(database).start()
            port = server.port
            self.assertEqual("127.0.0.1", server.host)
            self.assertGreater(port, 0)
            client = Client(server)
            self.assertEqual(
                201,
                client.post(
                    "/auth/register",
                    {
                        "email": unique_email(),
                        "password": PASSWORD,
                        "tenant_name": "Lifecycle",
                    },
                ).status,
            )
            server.stop()
            with self.assertRaises(ConnectionRefusedError):
                client.get("/tasks")
            deadline = time.monotonic() + 5
            while threading.active_count() > baseline and time.monotonic() < deadline:
                time.sleep(0.02)
            self.assertLessEqual(threading.active_count(), baseline)
            self.assertTrue(database.exists())


if __name__ == "__main__":
    unittest.main()
