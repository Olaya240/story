"""
utils/security.py — JWT Authentication & Role-Based Authorization for FastAPI.

Compatible with Node.js Express backend JWT tokens (HS256).
Enforces:
  - Token signature verification (HMAC-SHA256)
  - Expiration check (exp claim)
  - Identity extraction (sub claim = employee/user ID)
  - Revocation and current role from the Node-owned User record
"""

from typing import Annotated, Callable
import jwt
from fastapi import Depends, Header, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional
from app.db.database import get_db

from app.config import get_settings
from app.utils.logger import setup_logger

logger = setup_logger(__name__)
settings = get_settings()


class AuthUser(BaseModel):
    user_id: str
    role: str


async def get_current_user(
    authorization: Annotated[str | None, Header()] = None,
    db: Annotated[Optional[AsyncSession], Depends(get_db)] = None,
) -> AuthUser:
    """
    Extract and verify JWT bearer token from the Authorization header.
    Rejects missing, expired, tampered, or invalid tokens with HTTP 401.
    """
    if not authorization:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token is required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    parts = authorization.strip().split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authorization header format. Expected 'Bearer <token>'",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = parts[1]

    try:
        payload = jwt.decode(
            token,
            settings.jwt_secret,
            algorithms=[settings.jwt_algorithm],
            options={"require": ["sub", "exp", "ver"]},
        )
    except jwt.ExpiredSignatureError:
        logger.warning("Rejected expired JWT token")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.InvalidSignatureError:
        logger.warning("Rejected JWT with invalid/tampered signature")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token signature",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.DecodeError:
        logger.warning("Rejected malformed JWT token")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except jwt.InvalidTokenError as exc:
        logger.warning(f"Rejected invalid JWT token: {exc}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or unauthorized authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    token_version = payload.get("ver")

    if not user_id or not isinstance(user_id, str):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token: missing subject claim",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if isinstance(token_version, bool) or not isinstance(token_version, int) or token_version < 0:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if db is None:
        # Node's user record is authoritative for both token revocation and role.
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is unavailable",
        )

    try:
        result = await db.execute(
            text('SELECT "tokenVersion", role FROM "User" WHERE "employeeId" = :employee_id'),
            {"employee_id": user_id},
        )
        account = result.first()
    except Exception as exc:
        # Do not expose SQL text, database topology, or provider diagnostics.
        logger.error("AI authentication could not verify the authoritative account")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service is unavailable",
        ) from exc

    if not account or account[0] != token_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or revoked authentication token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return AuthUser(user_id=user_id, role=str(account[1]).upper())


def require_roles(*allowed_roles: str) -> Callable:
    """
    Dependency factory that verifies the authenticated user possesses
    one of the allowed roles.
    Raises HTTP 403 Forbidden if the user's role is not authorized.
    """
    allowed_set = {r.upper() for r in allowed_roles}

    async def role_checker(
        current_user: Annotated[AuthUser, Depends(get_current_user)],
    ) -> AuthUser:
        if current_user.role not in allowed_set:
            logger.warning(
                f"Forbidden access: user {current_user.user_id} with role '{current_user.role}' "
                f"attempted to access resource requiring {allowed_set}"
            )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Forbidden: role '{current_user.role}' is not authorized to perform this operation",
            )
        return current_user

    return role_checker


async def tenant_scope(user: AuthUser, db: Optional[AsyncSession]) -> list[str] | None:
    """Derive retrieval scope from the signed identity and trusted database row.

    Administrators and HR managers can search organization-wide knowledge. Other
    users are limited to public legacy content, their own documents, and their
    department's documents. No request-body tenant value participates.
    """
    scopes = {"default", "global", user.user_id}
    if db is not None:
        result = await db.execute(
            text('SELECT u.role, e."departmentId" FROM "User" u JOIN "Employee" e ON e.id = u."employeeId" WHERE e.id = :employee_id'),
            {"employee_id": user.user_id},
        )
        identity = result.first()
        if identity and str(identity[0]).upper() in {"ADMINISTRATOR", "HR_MANAGER"}:
            return None
        department_id = identity[1] if identity else None
        if department_id:
            scopes.add(str(department_id))
    return sorted(scopes)
