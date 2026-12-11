"""Password hashing and bearer-token primitives using only the standard library."""

import base64
import hashlib
import hmac
import json
import os
import time

PBKDF2_ALGORITHM = "sha256"
PBKDF2_ITERATIONS = 120_000
SALT_BYTES = 16


def hash_password(password, *, salt=None, iterations=PBKDF2_ITERATIONS):
    """Return a self-describing PBKDF2 hash; the salt and cost travel with it."""
    salt = os.urandom(SALT_BYTES) if salt is None else salt
    digest = hashlib.pbkdf2_hmac(PBKDF2_ALGORITHM, password.encode("utf-8"), salt, iterations)
    return f"pbkdf2_{PBKDF2_ALGORITHM}${iterations}${salt.hex()}${digest.hex()}"


def verify_password(password, encoded):
    """Constant-time check of a password against a stored hash."""
    try:
        scheme, iterations, salt_hex, digest_hex = encoded.split("$", 3)
        if scheme != f"pbkdf2_{PBKDF2_ALGORITHM}":
            return False
        candidate = hashlib.pbkdf2_hmac(
            PBKDF2_ALGORITHM, password.encode("utf-8"), bytes.fromhex(salt_hex), int(iterations)
        )
        return hmac.compare_digest(candidate, bytes.fromhex(digest_hex))
    except (AttributeError, TypeError, ValueError):
        return False


# A real hash with a random salt, so a missing account costs about the same as a
# wrong password and the response time does not enumerate users.
DUMMY_PASSWORD_HASH = hash_password("not-a-real-password")


class TokenError(ValueError):
    """The bearer token is malformed, tampered with or expired."""


def _b64encode(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64decode(value):
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def issue_token(secret, user_id, tenant_id, *, ttl_seconds=3600, now=None):
    """Mint an expiring token bound to one user and one tenant membership."""
    issued_at = int(time.time() if now is None else now)
    claims = {
        "exp": issued_at + int(ttl_seconds),
        "iat": issued_at,
        "sub": int(user_id),
        "tid": int(tenant_id),
    }
    body = _b64encode(json.dumps(claims, separators=(",", ":"), sort_keys=True).encode("utf-8"))
    signature = _b64encode(hmac.new(secret, body.encode("ascii"), hashlib.sha256).digest())
    return f"{body}.{signature}"


def verify_token(secret, token, *, now=None):
    """Validate signature, shape and expiry; return the trusted claims."""
    if not isinstance(token, str) or token.count(".") != 1:
        raise TokenError("malformed token")
    body, signature = token.split(".")
    if not body or not signature:
        raise TokenError("malformed token")
    expected = _b64encode(hmac.new(secret, body.encode("ascii"), hashlib.sha256).digest())
    if not hmac.compare_digest(expected, signature):
        raise TokenError("bad signature")
    try:
        claims = json.loads(_b64decode(body))
    except ValueError:
        raise TokenError("malformed payload") from None
    if not isinstance(claims, dict):
        raise TokenError("malformed payload")
    values = (claims.get("sub"), claims.get("tid"), claims.get("exp"))
    if not all(isinstance(value, int) and not isinstance(value, bool) for value in values):
        raise TokenError("malformed claims")
    subject, tenant, expires = values
    current = int(time.time() if now is None else now)
    if expires <= current:
        raise TokenError("expired token")
    return {"user_id": subject, "tenant_id": tenant, "expires_at": expires}
