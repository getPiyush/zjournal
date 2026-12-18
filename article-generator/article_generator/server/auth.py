"""Admin gate for the generator server: the same check the API backends make (see
server/python/app/auth.py). It verifies the Google ID token the admin panel sends as
`Authorization: Bearer <token>` and checks its email against ZJOURNAL_ADMIN_EMAILS.

Every route needs an admin except `GET /health` and CORS preflights; this server only exists for
the admin panel.
"""

from __future__ import annotations

import logging
import os
import re
from typing import Callable, Iterable, Optional

from starlette.concurrency import run_in_threadpool
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

logger = logging.getLogger("article_generator.server.auth")

GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
GOOGLE_ISSUERS = ["accounts.google.com", "https://accounts.google.com"]

_BEARER = re.compile(r"^Bearer\s+(\S+)$", re.IGNORECASE)

TokenVerifier = Callable[[str], dict]


class AuthError(Exception):
    def __init__(self, status: int, code: str, message: str):
        super().__init__(message)
        self.status = status
        self.code = code
        self.message = message


def requires_admin(method: str, path: str) -> bool:
    if method == "OPTIONS":
        return False
    return not (method in ("GET", "HEAD") and path.rstrip("/").lower() == "/health")


def authenticate(authorization: Optional[str], verify_token: TokenVerifier, admin_emails: Iterable[str]) -> str:
    """Returns the admin's email, or raises AuthError."""
    match = _BEARER.match(authorization or "")
    if not match:
        raise AuthError(401, "UNAUTHORIZED", "Admin sign-in required")

    try:
        payload = verify_token(match.group(1))
    except Exception:
        raise AuthError(401, "UNAUTHORIZED", "Invalid or expired sign-in token")

    email = str(payload.get("email") or "").lower()
    allowed = {address.lower() for address in admin_emails}
    if payload.get("email_verified") is not True or email not in allowed:
        raise AuthError(403, "FORBIDDEN", "This account is not an admin")
    return email


def google_verifier(client_id: str) -> TokenVerifier:
    import jwt

    # PyJWKClient caches Google's signing keys and refetches when it sees an unknown key id.
    jwks = jwt.PyJWKClient(GOOGLE_JWKS_URL, cache_keys=True)

    def verify(token: str) -> dict:
        signing_key = jwks.get_signing_key_from_jwt(token)
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],
            audience=client_id,
            issuer=GOOGLE_ISSUERS,
        )

    return verify


class AdminAuthMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, verify_token: TokenVerifier, admin_emails: Iterable[str]):
        super().__init__(app)
        self.verify_token = verify_token
        self.admin_emails = list(admin_emails)

    async def dispatch(self, request: Request, call_next):
        if not requires_admin(request.method, request.url.path):
            return await call_next(request)
        try:
            # Key fetching does blocking network I/O, so keep it off the event loop.
            email = await run_in_threadpool(
                authenticate, request.headers.get("authorization"), self.verify_token, self.admin_emails
            )
        except AuthError as err:
            return JSONResponse(status_code=err.status, content={"error": {"code": err.code, "message": err.message}})
        request.state.admin_email = email
        return await call_next(request)


def auth_options_from_env(environ=os.environ) -> Optional[dict]:
    """Keyword arguments for AdminAuthMiddleware, or None when auth is off. Like the API
    backends, auth may only be off with ZJOURNAL_ENV=development: otherwise the server refuses
    to start rather than letting anyone run the generator."""
    client_id = environ.get("ZJOURNAL_GOOGLE_CLIENT_ID", "")
    admin_emails = [e.strip() for e in environ.get("ZJOURNAL_ADMIN_EMAILS", "").split(",") if e.strip()]
    if client_id and admin_emails:
        return {"verify_token": google_verifier(client_id), "admin_emails": admin_emails}
    if environ.get("ZJOURNAL_ENV", "production").lower() != "development":
        raise RuntimeError(
            "Admin auth is not configured: set ZJOURNAL_GOOGLE_CLIENT_ID and ZJOURNAL_ADMIN_EMAILS "
            "(or ZJOURNAL_ENV=development for local use)."
        )
    logger.warning(
        "Admin auth is DISABLED (ZJOURNAL_ENV=development, ZJOURNAL_GOOGLE_CLIENT_ID / "
        "ZJOURNAL_ADMIN_EMAILS not set) — anyone who can reach this server can run the generator."
    )
    return None
