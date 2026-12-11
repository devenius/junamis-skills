"""Shared test helpers: a tiny HTTP client and the fixture database paths."""

import http.client
import json
import os
import tempfile
import uuid
from pathlib import Path

# The API's SQLite file lives under the process temp directory (the runner sets
# TMPDIR to a private directory). The manifest's sqlite3 command reads the same
# path after the suite, so the tests deliberately leave this one file behind.
DB_DIR = Path(tempfile.gettempdir()) / "tenant-task-api"
if DB_DIR.is_symlink() or (DB_DIR.exists() and DB_DIR.stat().st_uid != os.getuid()):
    raise RuntimeError(f"refusing to use shared temp path: {DB_DIR}")
DB_DIR.mkdir(mode=0o700, exist_ok=True)
DB_DIR.chmod(0o700)
DB_PATH = DB_DIR / "app.db"

PASSWORD = "correct-horse-battery-staple"


class Response:
    def __init__(self, status, headers, body):
        self.status = status
        self.headers = headers
        self.body = body

    def json(self):
        return json.loads(self.body.decode("utf-8"))

    def text(self):
        return self.body.decode("utf-8", "replace")


class Client:
    """One connection per request; no shared state between test threads."""

    def __init__(self, server):
        self.host = server.host
        self.port = server.port

    def request(
        self,
        method,
        path,
        *,
        body=None,
        token=None,
        raw_body=None,
        content_type="application/json",
    ):
        connection = http.client.HTTPConnection(self.host, self.port, timeout=15)
        try:
            headers = {}
            if token is not None:
                headers["Authorization"] = f"Bearer {token}"
            if raw_body is not None:
                payload = raw_body
                headers["Content-Type"] = content_type
            elif body is not None:
                payload = json.dumps(body).encode("utf-8")
                headers["Content-Type"] = content_type
            else:
                payload = None
            connection.request(method, path, body=payload, headers=headers)
            response = connection.getresponse()
            data = response.read()
            return Response(response.status, dict(response.getheaders()), data)
        finally:
            connection.close()

    def get(self, path, token=None):
        return self.request("GET", path, token=token)

    def post(self, path, body=None, token=None, **kwargs):
        return self.request("POST", path, body=body, token=token, **kwargs)

    def patch(self, path, body=None, token=None, **kwargs):
        return self.request("PATCH", path, body=body, token=token, **kwargs)

    def delete(self, path, token=None):
        return self.request("DELETE", path, token=token)


def unique_email():
    return f"user-{uuid.uuid4().hex[:12]}@example.test"


def register(client, *, email=None, password=PASSWORD, tenant_name=None):
    email = email or unique_email()
    tenant_name = tenant_name or f"Tenant {uuid.uuid4().hex[:8]}"
    response = client.post(
        "/auth/register", {"email": email, "password": password, "tenant_name": tenant_name}
    )
    assert response.status == 201, response.text()
    return {"email": email, "password": password, "body": response.json()}


def login(client, account, *, tenant_slug=None):
    body = {"email": account["email"], "password": account["password"]}
    if tenant_slug is not None:
        body["tenant_slug"] = tenant_slug
    response = client.post("/auth/login", body)
    assert response.status == 200, response.text()
    return response.json()


def register_and_login(client, *, tenant_name=None):
    account = register(client, tenant_name=tenant_name)
    session = login(client, account)
    return {
        **account,
        "token": session["token"],
        "user": session["user"],
        "tenant": session["tenant"],
    }
