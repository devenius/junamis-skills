"""Strict request-shape validation with a stable, non-leaky error contract.

This module decides what a request may contain, never who may send it.
"""

from urllib.parse import parse_qs

from .errors import ApiError

TASK_STATUSES = ("open", "in_progress", "done")
MAX_TITLE = 200
MAX_DESCRIPTION = 2000
MAX_EMAIL = 254
MAX_PASSWORD = 1024
MIN_PASSWORD = 8
MAX_TENANT_NAME = 80
MAX_SLUG = 60


def _object(payload):
    if not isinstance(payload, dict):
        raise ApiError(400, "validation_error", "request body must be a JSON object")


def _unknown_fields(payload, allowed):
    unknown = sorted(set(payload) - set(allowed))
    if unknown:
        field = unknown[0]
        raise ApiError(400, "validation_error", f"unknown field: {field}", field=field)


def _text(payload, field, *, required, max_length, strip=True):
    value = payload.get(field)
    if value is None:
        if required:
            raise ApiError(400, "validation_error", f"{field} is required", field=field)
        return None
    if not isinstance(value, str):
        raise ApiError(400, "validation_error", f"{field} must be a string", field=field)
    if strip:
        value = value.strip()
    if len(value) > max_length:
        raise ApiError(
            400,
            "validation_error",
            f"{field} must be at most {max_length} characters",
            field=field,
        )
    return value


def _email(payload):
    email = _text(payload, "email", required=True, max_length=MAX_EMAIL)
    local, _, domain = email.partition("@")
    if not local or not domain or "." not in domain or " " in email:
        raise ApiError(400, "validation_error", "email must be a valid address", field="email")
    return email


def _password(payload):
    password = _text(payload, "password", required=True, max_length=MAX_PASSWORD, strip=False)
    if len(password) < MIN_PASSWORD:
        raise ApiError(
            400,
            "validation_error",
            f"password must be at least {MIN_PASSWORD} characters",
            field="password",
        )
    return password


def _status(value):
    if value not in TASK_STATUSES:
        raise ApiError(
            400,
            "validation_error",
            f"status must be one of {', '.join(TASK_STATUSES)}",
            field="status",
        )
    return value


def register_payload(payload):
    _object(payload)
    _unknown_fields(payload, {"email", "password", "tenant_name"})
    email = _email(payload)
    password = _password(payload)
    tenant_name = _text(payload, "tenant_name", required=True, max_length=MAX_TENANT_NAME)
    if not tenant_name:
        raise ApiError(400, "validation_error", "tenant_name must not be blank", field="tenant_name")
    return {"email": email, "password": password, "tenant_name": tenant_name}


def login_payload(payload):
    _object(payload)
    _unknown_fields(payload, {"email", "password", "tenant_slug"})
    return {
        "email": _email(payload),
        "password": _password(payload),
        "tenant_slug": _text(payload, "tenant_slug", required=False, max_length=MAX_SLUG),
    }


def task_create_payload(payload):
    _object(payload)
    _unknown_fields(payload, {"title", "description", "status"})
    title = _text(payload, "title", required=True, max_length=MAX_TITLE)
    if not title:
        raise ApiError(400, "validation_error", "title must not be blank", field="title")
    description = _text(
        payload, "description", required=False, max_length=MAX_DESCRIPTION, strip=False
    )
    status = _status(payload["status"]) if "status" in payload else "open"
    return {"title": title, "description": description or "", "status": status}


def task_patch_payload(payload):
    _object(payload)
    _unknown_fields(payload, {"title", "description", "status"})
    changes = {}
    if "title" in payload:
        title = _text(payload, "title", required=True, max_length=MAX_TITLE)
        if not title:
            raise ApiError(400, "validation_error", "title must not be blank", field="title")
        changes["title"] = title
    if "description" in payload:
        changes["description"] = (
            _text(payload, "description", required=True, max_length=MAX_DESCRIPTION, strip=False)
            or ""
        )
    if "status" in payload:
        changes["status"] = _status(payload["status"])
    if not changes:
        raise ApiError(
            400,
            "validation_error",
            "at least one of title, description, status is required",
        )
    return changes


def list_query(query):
    """Parse the collection query string: only an exact status filter is allowed."""
    params = parse_qs(query, keep_blank_values=True)
    unknown = sorted(set(params) - {"status"})
    if unknown:
        raise ApiError(400, "validation_error", f"unknown query parameter: {unknown[0]}", field=unknown[0])
    values = params.get("status")
    if values is None:
        return None
    if len(values) != 1:
        raise ApiError(400, "validation_error", "status must be given once", field="status")
    return _status(values[0])
