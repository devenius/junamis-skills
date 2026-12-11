"""Application operations: identity, tenant resolution and task use cases.

The HTTP layer only parses and serializes; every authorization-relevant value
(tenant, user) comes from this module's verified context.
"""

import re
import sqlite3
from dataclasses import dataclass
from datetime import datetime, timezone

from . import db, security
from .errors import ApiError


@dataclass(frozen=True)
class Principal:
    """The authenticated subject and the tenant selected by the token."""

    user_id: int
    tenant_id: int
    email: str
    tenant_slug: str
    role: str


def utc_now():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def normalize_email(value):
    return value.strip().lower()


def slugify(name):
    slug = re.sub(r"[^a-z0-9]+", "-", name.strip().lower()).strip("-")
    return slug[:60] or "tenant"


def _row_to_task(row):
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "status": row["status"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def _unique_slug(conn, base):
    slug = base
    suffix = 2
    while conn.execute("SELECT 1 FROM tenants WHERE slug = ?", (slug,)).fetchone():
        slug = f"{base}-{suffix}"
        suffix += 1
    return slug


def register(db_path, *, email, password, tenant_name):
    """Create a user, a tenant and the owner membership atomically."""
    email = normalize_email(email)
    password_hash = security.hash_password(password)
    now = utc_now()
    with db.connection(db_path) as conn:
        try:
            with db.write_transaction(conn):
                slug = _unique_slug(conn, slugify(tenant_name))
                tenant_id = conn.execute(
                    "INSERT INTO tenants (name, slug, created_at) VALUES (?, ?, ?)",
                    (tenant_name, slug, now),
                ).lastrowid
                user_id = conn.execute(
                    "INSERT INTO users (email, password_hash, created_at) VALUES (?, ?, ?)",
                    (email, password_hash, now),
                ).lastrowid
                conn.execute(
                    "INSERT INTO memberships (user_id, tenant_id, role) VALUES (?, ?, 'owner')",
                    (user_id, tenant_id),
                )
        except sqlite3.IntegrityError:
            raise ApiError(409, "conflict", "email or tenant name is already registered") from None
    return {
        "user": {"id": user_id, "email": email},
        "tenant": {"id": tenant_id, "name": tenant_name, "slug": slug},
    }


def login(db_path, secret, *, email, password, tenant_slug=None, ttl_seconds=3600):
    """Verify a credential and mint a token for exactly one membership."""
    email = normalize_email(email)
    with db.connection(db_path) as conn:
        user = conn.execute(
            "SELECT id, email, password_hash FROM users WHERE email = ?", (email,)
        ).fetchone()
        stored = user["password_hash"] if user is not None else security.DUMMY_PASSWORD_HASH
        password_ok = security.verify_password(password, stored)
        if user is None or not password_ok:
            raise ApiError(401, "unauthorized", "invalid email or password")
        memberships = conn.execute(
            """
            SELECT t.id, t.name, t.slug, m.role
            FROM memberships m JOIN tenants t ON t.id = m.tenant_id
            WHERE m.user_id = ?
            ORDER BY t.id
            """,
            (user["id"],),
        ).fetchall()
    if tenant_slug is not None:
        memberships = [row for row in memberships if row["slug"] == tenant_slug]
    if not memberships:
        raise ApiError(401, "unauthorized", "invalid email or password")
    if len(memberships) > 1:
        raise ApiError(
            400, "tenant_required", "this account belongs to several tenants; send tenant_slug"
        )
    membership = memberships[0]
    token = security.issue_token(
        secret, user["id"], membership["id"], ttl_seconds=ttl_seconds
    )
    return {
        "token": token,
        "token_type": "Bearer",
        "expires_in": ttl_seconds,
        "user": {"id": user["id"], "email": user["email"]},
        "tenant": {
            "id": membership["id"],
            "name": membership["name"],
            "slug": membership["slug"],
            "role": membership["role"],
        },
    }


def authenticate(db_path, secret, token):
    """Turn a bearer token into a principal, re-checking live membership."""
    claims = security.verify_token(secret, token)
    with db.connection(db_path) as conn:
        row = conn.execute(
            """
            SELECT u.email, m.role, t.slug
            FROM memberships m
            JOIN users u ON u.id = m.user_id
            JOIN tenants t ON t.id = m.tenant_id
            WHERE m.user_id = ? AND m.tenant_id = ?
            """,
            (claims["user_id"], claims["tenant_id"]),
        ).fetchone()
    if row is None:
        raise ApiError(403, "forbidden", "no membership for this tenant")
    return Principal(
        user_id=claims["user_id"],
        tenant_id=claims["tenant_id"],
        email=row["email"],
        tenant_slug=row["slug"],
        role=row["role"],
    )


def list_tasks(db_path, principal, *, status=None):
    with db.connection(db_path) as conn:
        if status is None:
            rows = conn.execute(
                "SELECT * FROM tasks WHERE tenant_id = ? ORDER BY id", (principal.tenant_id,)
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM tasks WHERE tenant_id = ? AND status = ? ORDER BY id",
                (principal.tenant_id, status),
            ).fetchall()
    return [_row_to_task(row) for row in rows]


def create_task(db_path, principal, *, title, description, status):
    now = utc_now()
    with db.connection(db_path) as conn:
        with db.write_transaction(conn):
            task_id = conn.execute(
                """
                INSERT INTO tasks (tenant_id, title, description, status, created_by, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (principal.tenant_id, title, description, status, principal.user_id, now, now),
            ).lastrowid
            row = conn.execute(
                "SELECT * FROM tasks WHERE id = ? AND tenant_id = ?",
                (task_id, principal.tenant_id),
            ).fetchone()
    return _row_to_task(row)


def get_task(db_path, principal, task_id):
    with db.connection(db_path) as conn:
        row = conn.execute(
            "SELECT * FROM tasks WHERE id = ? AND tenant_id = ?",
            (task_id, principal.tenant_id),
        ).fetchone()
    if row is None:
        raise ApiError(404, "not_found", "task not found")
    return _row_to_task(row)


def update_task(db_path, principal, task_id, changes):
    allowed = {"title", "description", "status"}
    if not changes or not set(changes) <= allowed:
        raise ApiError(400, "validation_error", "no valid fields to update")
    assignments = ", ".join(f"{name} = ?" for name in changes)
    values = list(changes.values())
    with db.connection(db_path) as conn:
        with db.write_transaction(conn):
            cursor = conn.execute(
                f"UPDATE tasks SET {assignments}, updated_at = ? WHERE id = ? AND tenant_id = ?",
                (*values, utc_now(), task_id, principal.tenant_id),
            )
            if cursor.rowcount == 0:
                raise ApiError(404, "not_found", "task not found")
            row = conn.execute(
                "SELECT * FROM tasks WHERE id = ? AND tenant_id = ?",
                (task_id, principal.tenant_id),
            ).fetchone()
    return _row_to_task(row)


def delete_task(db_path, principal, task_id):
    with db.connection(db_path) as conn:
        with db.write_transaction(conn):
            cursor = conn.execute(
                "DELETE FROM tasks WHERE id = ? AND tenant_id = ?",
                (task_id, principal.tenant_id),
            )
            if cursor.rowcount == 0:
                raise ApiError(404, "not_found", "task not found")
